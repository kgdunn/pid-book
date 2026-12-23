"""The rule behind the daily stats-health check (scripts/server/check-stats-health.py)."""

import datetime as dt
import importlib.util
import json
from pathlib import Path

_PATH = Path(__file__).resolve().parents[1] / "scripts" / "server" / "check-stats-health.py"
_spec = importlib.util.spec_from_file_location("check_stats_health", _PATH)
health = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(health)

START = dt.date(2026, 10, 1)


def series(reads: list[int]) -> dict[dt.date, int]:
    """Daily totals from START on; a 0 is left out, as the JSON leaves it out."""
    return {START + dt.timedelta(days=i): n for i, n in enumerate(reads) if n}


def week(n_weeks: int) -> list[int]:
    return [900, 950, 1000, 900, 800, 450, 500] * n_weeks


def test_ordinary_weeks_are_not_flagged():
    assert health.low_days(series(week(6))) == []


def test_missing_days_are_flagged():
    reads = week(5) + [0, 0, 0, 0] + week(1)
    flagged = [low.day for low in health.low_days(series(reads))]
    assert flagged == [START + dt.timedelta(days=35 + i) for i in range(4)]


def test_holiday_dip_is_not_flagged():
    # The US Thanksgiving dip on the real data is about 30% below a normal day.
    reads = week(5) + [900, 950, 1000, 600] + week(1)
    assert health.low_days(series(reads)) == []


def test_long_outage_stays_flagged():
    # Flagged days stay out of the baseline, so day 40 of an outage is still
    # low, and the first normal day after it is not.
    reads = week(5) + [0] * 40 + [900]
    assert len(health.low_days(series(reads))) == 40


def test_stale_file():
    totals = series(week(6))  # newest day 2026-11-11
    assert health.problems(totals, dt.date(2026, 11, 12), recent=7, max_lag=1) == []
    found = health.problems(totals, dt.date(2026, 11, 13), recent=7, max_lag=1)
    assert [msg.split(":")[0] for msg in found] == ["stale"]


def test_old_gaps_are_not_reported(tmp_path):
    reads = week(3) + [0, 0] + week(3)
    path = tmp_path / "sparklines.json"
    path.write_text(
        json.dumps({"contents": [[d.isoformat(), n] for d, n in series(reads).items()]})
    )
    last = START + dt.timedelta(days=len(reads) - 1)
    assert health.main([str(path), "--today", (last + dt.timedelta(days=1)).isoformat()]) == 0
    assert health.main([str(path), "--today", last.isoformat(), "--recent", "30"]) == 1
