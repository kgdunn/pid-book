#!/usr/bin/env python3
"""Fail when the published readership data is stale or has days missing.

Reads sparklines.json (a URL or a local path), adds up the reads of every
page per day, and exits 1 with one line per problem on stderr when:

* **stale**: the newest day in the file is more than ``--max-lag`` days
  before today (UTC), so the nightly build has stopped;
* **low**: a day among the last ``--recent`` days has fewer than 30% of
  the usual reads. "Usual" is the median of the 28 normal days before it.
  A drop that large points to log data the pipeline did not read, not to
  fewer readers: the US Thanksgiving dip is about 30%, not 70%.

A flagged day is left out of later baselines, so a long outage keeps being
flagged instead of becoming the new normal. A day with no reads at all is
absent from the JSON and counts as 0.

The scheduled workflow ``.github/workflows/stats-health.yml`` runs this
daily against the public file, and a failed run is what emails the
maintainer. It also runs on the server against the local file:

    check-stats-health.py /var/www/learnche.org/_stats/sparklines.json

The same low-day rule draws the warning on /pid/stats (``lowDays`` in
``_static/js/telemetry.js``). Keep the two in step.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import statistics
import sys
import urllib.request
from collections import Counter
from typing import NamedTuple

URL = "https://learnche.org/_stats/sparklines.json"
RATIO = 0.3  # a day under 30% of the usual reads is flagged
WINDOW = 28  # "usual" is the median of this many previous normal days
MIN_HISTORY = 7  # no verdict until this many normal days precede a day


class LowDay(NamedTuple):
    day: dt.date
    reads: int
    usual: float


def load(source: str) -> dict:
    """The parsed sparklines.json from a URL or a local path."""
    if source.startswith(("http://", "https://")):
        req = urllib.request.Request(source, headers={"User-Agent": "pid-book-stats-health"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.load(resp)
    with open(source, encoding="utf-8") as fh:
        return json.load(fh)


def daily_totals(data: dict) -> dict[dt.date, int]:
    """Reads per day, summed over every page. Days without reads are absent."""
    totals: Counter[dt.date] = Counter()
    for series in data.values():
        for day, reads in series:
            totals[dt.date.fromisoformat(day)] += reads
    return dict(totals)


def low_days(totals: dict[dt.date, int]) -> list[LowDay]:
    """Days under RATIO times the median of the WINDOW normal days before them."""
    if not totals:
        return []
    day, last = min(totals), max(totals)
    normal: list[int] = []
    flagged: list[LowDay] = []
    while day <= last:
        reads = totals.get(day, 0)
        usual = statistics.median(normal[-WINDOW:]) if len(normal) >= MIN_HISTORY else 0
        if reads < RATIO * usual:
            flagged.append(LowDay(day, reads, usual))
        else:
            normal.append(reads)
        day += dt.timedelta(days=1)
    return flagged


def problems(totals: dict[dt.date, int], today: dt.date, recent: int, max_lag: int) -> list[str]:
    """One message per problem; empty when the data look complete."""
    if not totals:
        return ["empty: the file holds no reads at all"]
    found = []
    newest = max(totals)
    lag = (today - newest).days
    if lag > max_lag:
        found.append(
            f"stale: the newest day is {newest}, {lag} days before {today}; "
            "the nightly build has stopped writing the file"
        )
    since = today - dt.timedelta(days=recent)
    for low in low_days(totals):
        if low.day >= since:
            found.append(
                f"low: {low.day} has {low.reads} reads against a usual {low.usual:.0f}; "
                "the logs for that day were probably not read"
            )
    return found


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("source", nargs="?", default=URL, help=f"URL or path (default {URL})")
    p.add_argument("--recent", type=int, default=7, help="report low days among the last N days")
    p.add_argument(
        "--max-lag", type=int, default=1, help="allowed days between newest day and today"
    )
    p.add_argument("--today", type=dt.date.fromisoformat, help=argparse.SUPPRESS)  # for tests
    args = p.parse_args(argv)
    today = args.today or dt.datetime.now(dt.UTC).date()

    totals = daily_totals(load(args.source))
    found = problems(totals, today, args.recent, args.max_lag)
    # In GitHub Actions, "::error::" puts each problem on the run's summary page.
    prefix = "::error::" if os.environ.get("GITHUB_ACTIONS") == "true" else ""
    for msg in found:
        print(f"{prefix}stats-health: {msg}", file=sys.stderr)
    if found:
        return 1
    newest = max(totals)
    print(
        f"stats-health: OK, newest day {newest} has {totals[newest]} reads; "
        f"no low days in the last {args.recent} days"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
