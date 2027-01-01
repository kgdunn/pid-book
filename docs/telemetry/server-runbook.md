# Server-side runbook

Everything that runs on the production server (`178.104.167.195`,
Hetzner, since 2026-11-22; before that the site ran on Apache at
`139.162.148.246`, Linode) to make the telemetry layer work end to end. Read this if
you are setting up a new server, troubleshooting why
`/_stats/sparklines.json` is stale, or porting the pipeline to a
different host.

The reference scripts live in
[`scripts/server/`](../../scripts/server/) — pull them straight from
git rather than copy-pasting from this doc, so any future fix lands in
one place.

## Layout on the server

The production webserver is **Caddy**. Paths assume the standard Debian
package layout (`/etc/caddy/Caddyfile`, `/var/log/caddy/`); adjust if
your install differs.

```
/etc/pid-book/
  goaccessrc                  # GoAccess config; see goaccessrc.example
  sparklines.conf             # build-sparklines.py config; see .example
  bots.txt                    # shared UA blocklist; see bots.txt.example

/etc/caddy/
  Caddyfile                   # webserver config (snippet shown below)

/usr/local/bin/
  run-goaccess.sh             # symlink → /opt/pid-book/scripts/server/run-goaccess.sh
  build-sparklines.py         # symlink → /opt/pid-book/scripts/server/build-sparklines.py
  caddy-json-to-combined.py   # symlink → /opt/pid-book/scripts/server/caddy-json-to-combined.py

/opt/pid-book/                # git checkout of kgdunn/pid-book main
  scripts/server/             # owns the canonical scripts

/var/log/caddy/
  learnche.org.access.log     # current — JSON, one object per line
  learnche.org.access.log.*   # rotated by Caddy itself, possibly .gz

/var/log/learnche-archive/
  access.log*                 # archived pre-Hetzner Apache logs (combined)

/var/www/learnche.org/
  pid/                        # rsync'd from CI on main push
  _stats/                     # public dashboards
    index.html                # GoAccess output
    sparklines.json           # sparkline series

/etc/cron.d/pid-book-stats    # nightly cron entry
```

On the Hetzner host the site root is `/home/deploy/learnche/site`, owned by
the `deploy` user. `/var/www/learnche.org` is a symlink to it, so every path
in this runbook and every default in `scripts/server/` works unchanged.

CI deploys with its own SSH key, limited on the server to rsync into the site
root. Its line in `/home/deploy/.ssh/authorized_keys` is:

```
restrict,command="/usr/bin/rrsync -wo /home/deploy/learnche/site" ssh-ed25519 AAAA... pid-book-deploy
```

`rrsync` reads the remote path `/pid/` in `build-deploy.yml` as relative to
that root. The repository secrets are `LEARNCHE_SSH_KEY` (the private key),
`LEARNCHE_SSH_USER` (`deploy`) and `LEARNCHE_KNOWN_HOSTS` (the host's
`ssh-keyscan` line); the repository variable `LEARNCHE_DEPLOY_HOST`
overrides the host address.

The git checkout at `/opt/pid-book` exists so the server uses the
**same** scripts that ship in the repo. To update the scripts:

```sh
cd /opt/pid-book && git pull --ff-only
```

No further deploy step needed — the symlinks pick up the new files
immediately.

## One-time setup

Run as root or via sudo. Everything assumes Debian/Ubuntu paths.

### 1. Install dependencies

```sh
apt-get update
apt-get install -y goaccess python3 git
# python3 stdlib only — build-sparklines.py has no third-party deps.
# Caddy is presumed already installed (it serves the book itself);
# if not: see https://caddyserver.com/docs/install.
```

`goaccess` ≥ 1.5 supports the flags we use; the Debian stable package
is fine.

### 2. Lay out config files

```sh
mkdir -p /etc/pid-book
git clone https://github.com/kgdunn/pid-book.git /opt/pid-book
cd /opt/pid-book

cp scripts/server/goaccessrc.example         /etc/pid-book/goaccessrc
cp scripts/server/sparklines.conf.example    /etc/pid-book/sparklines.conf
cp scripts/server/bots.txt.example           /etc/pid-book/bots.txt

# Edit if needed — defaults match this runbook.
```

### 3. Symlink the scripts onto PATH

```sh
ln -s /opt/pid-book/scripts/server/run-goaccess.sh           /usr/local/bin/run-goaccess.sh
ln -s /opt/pid-book/scripts/server/build-sparklines.py       /usr/local/bin/build-sparklines.py
ln -s /opt/pid-book/scripts/server/caddy-json-to-combined.py /usr/local/bin/caddy-json-to-combined.py
ln -s /opt/pid-book/scripts/server/check-stats-fresh.sh      /usr/local/bin/check-stats-fresh.sh
chmod +x /opt/pid-book/scripts/server/*.sh
chmod +x /opt/pid-book/scripts/server/*.py
```

`run-goaccess.sh` resolves `caddy-json-to-combined.py` relative to its
own directory, so the symlink on PATH is convenience for manual use,
not a load-bearing dependency.

### 4. Pull pre-Hetzner Apache logs (one-shot)

The owner has the old Apache logs from before the Hetzner migration.
Pull them once and never touch again — they are immutable history.
These are **Apache combined format**; the JSON filter in
`run-goaccess.sh` passes combined-format lines through unchanged, so a
single pipeline handles both archive (combined) and current (Caddy
JSON) sources.

```sh
mkdir -p /var/log/learnche-archive
chown root:adm /var/log/learnche-archive
chmod 750     /var/log/learnche-archive

# From a workstation with SSH access to both hosts:
ssh oldhost 'tar czf - /var/log/apache2/access.log*' \
  | ssh root@learnche.org 'tar xzf - -C /var/log/learnche-archive --strip-components=3'
```

After import:

```sh
ls -lh /var/log/learnche-archive/
# Should list access.log, access.log.1.gz, access.log.2.gz, ...
```

### 5. Caddy config for access logs and `/_stats/`

Caddy's default access log encoder is JSON, which is exactly what
`build-sparklines.py` and `caddy-json-to-combined.py` expect. The
relevant `learnche.org` site block in `/etc/caddy/Caddyfile`:

```caddyfile
learnche.org {
    # Site root — book lives under /pid/, dashboards under /_stats/.
    root * /var/www/learnche.org
    encode zstd gzip
    file_server

    # Public stats: GoAccess HTML report + sparklines.json.
    handle /_stats/* {
        header Cache-Control "public, max-age=3600"
        file_server
    }

    # Per-host access log. JSON encoder is the default; we keep it.
    # Retention must be ≥ the sparkline window (default 365 days; see
    # sparklines.conf.example). 1825 days matches the 5 years the Apache
    # server kept.
    log {
        output file /var/log/caddy/learnche.org.access.log {
            roll_size 50MiB
            roll_keep 2000
            roll_keep_for 1825d
        }
        format json
    }
}
```

Key points:

* **`format json`** — the default; explicit here for clarity. The
  pipeline depends on this; if you ever switch to a `transform` /
  `console` formatter, update `caddy-json-to-combined.py` or set the
  Caddyfile back to `json`.
* **`roll_size` / `roll_keep` / `roll_keep_for`**: Caddy rotates the
  log itself. 1825 days matches the 5 years (`rotate 1825`) the Apache
  server kept, and is longer than the 365-day sparkline window. Logs
  dropped at rotation cannot be recovered.
* **Real client IPs behind Cloudflare.** learnche.org is proxied by
  Cloudflare, so the peer Caddy sees is a Cloudflare edge address. Caddy
  records the visitor in the log's `client_ip` field only when it trusts
  the Cloudflare ranges, set once in the global options block at the top
  of the Caddyfile:

  ```caddyfile
  {
      servers {
          trusted_proxies static <ranges from https://www.cloudflare.com/ips-v4 and ips-v6>
          client_ip_headers Cf-Connecting-Ip
      }
  }
  ```

  `build-sparklines.py` and `caddy-json-to-combined.py` read `client_ip`
  first and fall back to `remote_ip`. Without the block every visitor
  looks like one of a few Cloudflare addresses and the sparkline dedup
  undercounts, as it did on Apache before 2026-05-24. Refresh the ranges
  when Cloudflare updates its list.
* **`/_stats/*` handle** — same-origin under `learnche.org` so the
  sidebar `fetch("/_stats/sparklines.json")` does not need CORS
  headers. The 1-hour cache is the staleness budget for browser
  caches; the cron runs nightly so worst-case staleness is ~25 hours.

Reload:

```sh
caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy
mkdir -p /var/www/learnche.org/_stats
chown caddy:caddy /var/www/learnche.org/_stats
```

(The Caddy package on Debian/Ubuntu creates a `caddy` system user that
owns the served paths; substitute whatever user your install uses.)

### 5b. Apache alternative

If you're on Apache rather than Caddy (the original learnche.org host
ran Apache 2.4 on Debian 11 through mid-2026; the docs target Caddy
because that's the post-migration setup), three things differ.

**Vhost.** The `learnche.org` `<VirtualHost *:443>` block needs
`DocumentRoot /var/www/learnche.org` (so `/_stats/` and `/pid/` are
both served from the same tree), and a `CustomLog` pointing at the
per-vhost access log:

```apache
<VirtualHost *:443>
    ServerName  learnche.org
    DocumentRoot /var/www/learnche.org

    <Directory "/var/www/learnche.org">
        Options All Includes Indexes
        AllowOverride All
    </Directory>

    # Cloudflare reverse-proxy: log the real client IP, not the CF
    # edge IP. Without this, every visitor looks like one of ~5–10
    # Cloudflare IPs per region per day and the sparkline dedup
    # silently undercounts by ~10–50×.
    RemoteIPHeader CF-Connecting-IP
    RemoteIPTrustedProxyList /etc/apache2/cloudflare-ips-v4.txt
    RemoteIPTrustedProxyList /etc/apache2/cloudflare-ips-v6.txt

    ErrorLog  /var/www/logs/learnche.org/error.log
    CustomLog /var/www/logs/learnche.org/access.log combined

    # ... TLS directives ...
</VirtualHost>
```

The `cloudflare-ips-v4.txt` / `-v6.txt` files come from
<https://www.cloudflare.com/ips-v4> / `ips-v6`. Refresh them
occasionally — Cloudflare updates the list every few months.

**Log rotation.** Debian's default `/etc/logrotate.d/apache2` ships
with `rotate 4`, which keeps only **4 days** of history for busy
vhosts. With a 365-day sparkline window, the script then reads 4 days of
recent data and silently shows almost nothing. This is not hypothetical:
it is what ran on learnche.org until 2026-05-26, and it is why the
readership archive now starts in late May 2026 with nothing usable from
Feb 2022 onward. Deleted logs cannot be recovered, so fix this **before**
you start relying on the window. For 5 years of history bump it to
**`rotate 1825`**:

```sh
sudo sed -i 's/^\s*rotate 4$/    rotate 1825/' /etc/logrotate.d/apache2
grep rotate /etc/logrotate.d/apache2    # expect: rotate 1825

# Dry-run; should print "1825 rotations" in the pattern header
sudo logrotate -d /etc/logrotate.d/apache2 2>&1 | head -10

# Force one rotation to test the postrotate apache2 reload hook
sudo logrotate -f /etc/logrotate.d/apache2
sudo systemctl status apache2 --no-pager | head -3
curl -sI 'https://learnche.org/pid/contents' | head -3
```

Note the warning `'size' overrides previously specified 'daily'` —
that's expected: Debian's default has both `size 10M` and `daily`,
and when `size` is set, the time-based directive is ignored. In
practice cron fires logrotate daily, and busy access logs always
exceed 10 MB, so it's "one rotation per day" anyway. Low-traffic
vhosts may go weeks or months between rotations (their files just
grow until they cross 10 MB) — not a problem for sparklines, just a
quirk to know.

Two consequences of this size-based behaviour are worth spelling out,
because "how many days do I keep?" is the question that usually prompts
a `rotate` change:

* **`rotate N` counts files, not days.** With size-based rotation,
  `rotate 1825` keeps the last 1825 rotated files. For the busy
  `access.log` that crosses 10 MB about once a day, that is roughly
  1825 days; for a quieter log it spans much longer. To guarantee at
  least N days of `access.log` history, any `rotate` value comfortably
  above N suffices (the live server uses `rotate 1825`, so 40+ days is
  met for any realistic traffic level). Newly raised counts fill in one
  file at a time: a recent bump shows only as many days as have elapsed
  since the bump, plus whatever older files survived the previous
  setting.
* **Day-granularity survives multi-day files.** When a low-traffic day
  does not push the log past 10 MB, one rotated file can span two or
  more calendar days. That does not blur the sparklines:
  `build-sparklines.py` buckets every hit by its own timestamp,
  independent of file boundaries, so per-day counts are still exact.
  This is why there is no need to force `daily` rotation (which would
  drop `size 10M` and rotate every apache and vhost log, producing many
  near-empty files) just to get clean daily numbers.

**`_stats/` directory.** Apache serves it automatically since
`DocumentRoot` covers it; you only need to create the directory and
make sure `www-data` can write to it:

```sh
mkdir -p /var/www/learnche.org/_stats
chown www-data:www-data /var/www/learnche.org/_stats
chmod 755 /var/www/learnche.org/_stats
```

No `<Location>` or `Alias` block needed.

### 6. Cron

```sh
cat >/etc/cron.d/pid-book-stats <<'EOF'
# Nightly readership pipeline for learnche.org/pid.
#
# The two builders are decoupled with ';' (not '&&') on purpose: the
# GoAccess HTML report and the sparklines JSON are independent outputs,
# so a GoAccess failure must NOT stop build-sparklines.py from refreshing
# the dashboard. (An '&&' here once let a GoAccess "no log files matched"
# error silently freeze sparklines.json for ~10 days.)
#
# check-stats-fresh.sh runs last. Its stdout (the OK line) goes to the
# log; its stderr (MISSING / STALE) is deliberately NOT redirected, so
# cron would mail it if the server could send mail.
17 4 * * *  root  { /usr/local/bin/run-goaccess.sh; /usr/local/bin/build-sparklines.py; } >> /var/log/pid-book-stats.log 2>&1; /usr/local/bin/check-stats-fresh.sh >> /var/log/pid-book-stats.log
EOF
chmod 644 /etc/cron.d/pid-book-stats
```

`04:17 UTC` was chosen to avoid the top-of-the-hour cron jam and to
fall during low-traffic hours (Hetzner is in Germany, so this is the
European pre-dawn).

There is no `MAILTO` line, because no mail server is set up on the
server: a mail from cron would not arrive. Stale or missing data is
reported by GitHub instead, which emails a failed run of the daily
`stats-health` workflow (see [`operations.md`](operations.md)).

**Log path is configured once.** Both `build-sparklines.py` and
`run-goaccess.sh` read the `logs =` line from
`/etc/pid-book/sparklines.conf`; `run-goaccess.sh` falls back to it when
`LOG_GLOBS` is unset in the environment. Do **not** hard-code a
`LOG_GLOBS=` override in the cron line for a permanent path change: edit
`sparklines.conf` instead, so the two halves cannot drift apart. The
pre-migration Apache server logs the learnche.org vhost to
`/var/www/logs/learnche.org/access.log*`; the post-migration Caddy box
will use `/var/log/caddy/learnche.org.access*`. The shipped
`sparklines.conf.example` lists both, so the same config works across the
move.

The Caddy pattern deliberately does not end in `.log*`. Caddy rolls the
log at `roll_size` (50 MiB, about one day of traffic) to
`learnche.org.access-<timestamp>-size.log.gz`, which
`learnche.org.access.log*` does not match. With that narrower pattern the
pipeline reads only the live file, and every day before the last roll
shows zero reads. This happened from 22 to 27 November 2026, and the
daily health check described in `operations.md` exists to catch it.

To run once immediately and verify:

```sh
/usr/local/bin/run-goaccess.sh
/usr/local/bin/build-sparklines.py --verbose
/usr/local/bin/check-stats-fresh.sh        # expect: OK ... is 0h old
ls -lh /var/www/learnche.org/_stats/
curl -sf https://learnche.org/_stats/sparklines.json | python3 -m json.tool | head
```

## How `run-goaccess.sh` works

[`scripts/server/run-goaccess.sh`](../../scripts/server/run-goaccess.sh):

1. Resolves log file paths from `LOG_GLOBS` (or its default), expanding
   shell globs to handle `.log` and `.log.gz` mixed.
2. Pipes them all through `zcat -f` into
   [`caddy-json-to-combined.py`](../../scripts/server/caddy-json-to-combined.py),
   which converts each Caddy JSON line to Apache combined format and
   passes already-combined lines (the archived Apache logs) through
   unchanged. The output stream is a uniform combined-format feed.
3. Pipes that into `goaccess -` so a single process sees the union.
4. Reads `/etc/pid-book/goaccessrc` (if present) for bot-filter and
   panel config — this file mirrors
   [`scripts/server/goaccessrc.example`](../../scripts/server/goaccessrc.example).
5. Writes to a `mktemp` file in the output directory and `mv`s into
   place, so the public file is never seen partial.
6. Logs the result line so the cron-mail tail is meaningful.

Common overrides via env (set in the cron line if you need them):

* `LOG_GLOBS` — space-separated globs.
* `OUTPUT_FILE` — full path of the HTML report (default
  `/var/www/learnche.org/_stats/index.html`).
* `GOACCESS_CONF` — alternative config path.
* `JSON_TO_COMBINED` — alternative path to the JSON filter (default is
  the sibling script in the same directory as `run-goaccess.sh`).

## How `caddy-json-to-combined.py` works

[`scripts/server/caddy-json-to-combined.py`](../../scripts/server/caddy-json-to-combined.py)
is a tiny stdlib-only stdin→stdout filter. For each input line:

* If the line starts with `{` and parses as a Caddy access-log JSON
  object (`msg == "handled request"` or absent, with a `request`
  field), emit one Apache combined-format line on stdout.
* If the line is JSON with a different `msg` (errors, startup, etc.),
  drop it silently.
* If the line is anything else (including non-JSON), pass it through
  unchanged.

The third behaviour is what lets us cat Caddy JSON and archived
Apache combined logs through the same pipe — the archived lines just
flow through and reach `goaccess` as-is.

IPv4 with port (`a.b.c.d:54321`) and bracketed IPv6
(`[2001:db8::1]:443`) are normalised to bare IPs. Bare IPv6 (no
brackets, no port) is left alone — Caddy always brackets IPv6
addresses, so this branch is never exercised in practice.

## How `build-sparklines.py` works

[`scripts/server/build-sparklines.py`](../../scripts/server/build-sparklines.py)
is stdlib-only Python. Algorithm:

1. Read config from `/etc/pid-book/sparklines.conf` (if present),
   override with CLI flags.
2. Expand log globs the same way `run-goaccess.sh` does.
3. Stream every line, dispatching through `parse_line()` which tries
   `parse_caddy_json()` first and falls back to `parse_combined()`.
   Lines that match neither (corrupt records, partial writes) are
   dropped silently. Drop also:
   * non-`200/304` responses,
   * non-`GET/HEAD` methods,
   * UAs matching the bot list (`/etc/pid-book/bots.txt` or fallback),
   * paths matching `STATIC_EXTS`,
   * paths outside `/pid/`,
   * timestamps outside the window, which runs 365 days back from the
     last complete day. The current day is excluded via `lag_days`
     (default 1) so no partial bucket is ever published.
4. For each surviving hit, normalise the URL to a Sphinx pagename
   via `normalise_pagename` (rules documented in
   [`sparklines-schema.md`](sparklines-schema.md)).
5. Bucket as `(pagename, date) -> set[ip]`.
6. Convert to `(pagename, date) -> count = len(ips)` and discard the
   IPs.
7. Build the per-page chronological array `[[date, count], ...]`.
8. `json.dump` to `<output>.tmp` then `os.replace()` into place
   atomically.

Key invariants:

* IPs are held in memory only long enough to deduplicate the daily
  bucket, then dropped. They never reach disk.
* The output file has 0644 permissions; the directory is writable
  only by root (and `www-data` for the rsync target — keep these
  separate).
* The script is idempotent — running it twice in a row produces
  byte-identical output (`json.dump(..., sort_keys=True,
  separators=(",", ":"))`).

## Bot filter maintenance

The bot list is the only piece of the pipeline that drifts over
time. Add a new entry whenever:

* GoAccess's "Visitors" panel shows a UA you don't recognise driving
  > 1 % of pageviews.
* A new AI-training bot is publicly announced (e.g. a new model
  vendor's crawler).
* A new search engine launches that you don't care about.

Edit `/etc/pid-book/bots.txt`. Both pipelines pick up the new entry
on the next run — no restart needed. Mirror entries you add into
[`scripts/server/bots.txt.example`](../../scripts/server/bots.txt.example)
in the repo so a future server reinstall starts from a current list.

## Log retention

* **Caddy access logs** rotate via Caddy's own `roll_size` /
  `roll_keep` / `roll_keep_for` directives in the Caddyfile (no
  `logrotate` involvement). Keep at least 95 days (90 for the window
  + 5 days slack); the example Caddyfile above sets exactly that.
* **`/var/log/learnche-archive/`** is the immutable pre-Hetzner
  history. **Do not** rotate or compress further; treat as
  append-only archival.
* **`/var/www/learnche.org/_stats/sparklines.json`** is regenerated
  nightly. No retention concern.
* **`/var/log/pid-book-stats.log`** is the cron output. Add to
  `logrotate` if it grows:

  ```
  /var/log/pid-book-stats.log {
      weekly
      rotate 4
      compress
      missingok
      notifempty
  }
  ```

The CLAUDE.md / Privacy promise is "raw logs rotate within 30 days".
We *exceed* that on purpose for the archived logs because they are
the data foundation for the multi-year sparkline view. The two are
not in conflict: the 30-day rule applies to **personally identifiable
data on the live system**; the archive contains historical IPs but is
behind a server-shell trust boundary, not a public endpoint.

If you ever decide you don't want even the archived IPs around, run:

```sh
zcat /var/log/learnche-archive/access.log* | \
    sed -E 's/^([0-9]{1,3}\.){3}[0-9]{1,3}/0.0.0.0/' | \
    gzip > /var/log/learnche-archive/anonymised.log.gz
rm /var/log/learnche-archive/access.log*
```

After that the sparkline counts will jump (every hit will look like
a different "unique IP" because they are all `0.0.0.0`) — accept
that one-time inflation or rebuild from the anonymised data with a
modified producer.

## Manual operations

### Dashboard frozen on an old date

The `/pid/stats` page and the sidebar sparklines anchor their display
window to the newest date in `sparklines.json`, so a dead pipeline does
not show an error: it freezes on the last good day. If the dashboard is
stuck:

```sh
ls -l /var/www/learnche.org/_stats/sparklines.json   # mtime stuck days back?
/usr/local/bin/check-stats-fresh.sh                  # STALE / MISSING => pipeline dead
tail -50 /var/log/pid-book-stats.log                 # what did the last run say?
/usr/local/bin/run-goaccess.sh; echo "exit=$?"       # "no log files matched" => path drift
```

The usual cause is a **log-path drift**: the configured glob points at a
path with no files (e.g. the Caddy path on a box still running Apache),
so `run-goaccess.sh` exits non-zero and `build-sparklines.py` never
refreshes the file. Confirm where the vhost actually logs and fix the
single source of truth:

```sh
grep -rn -E 'ServerName|CustomLog' /etc/apache2/sites-enabled/   # Apache
grep -rn 'output file' /etc/caddy/Caddyfile                      # Caddy
# Then set the real path once, in /etc/pid-book/sparklines.conf:
#   logs = /var/www/logs/learnche.org/access.log*
```

Both builders read that `logs =` line, so there is nothing else to
change. Re-run the two builders and the dashboard repopulates within the
hour (modulo the 1-hour browser cache).

### Smoke-test the JSON

```sh
sudo -u www-data /usr/local/bin/build-sparklines.py --verbose --output /tmp/sparklines.json
python3 -m json.tool /tmp/sparklines.json | head -40
```

If the output looks empty:

* Are the log globs matching? Add `--logs '/var/log/caddy/learnche.org.access*'`
  explicitly.
* Are all hits being dropped as bots? Try `--bot-list /dev/null` for
  a one-shot run that uses the fallback list — if that helps,
  `bots.txt` is over-broad.
* Are timestamps unparseable? Caddy JSON `ts` is a Unix epoch float
  parsed via `datetime.fromtimestamp(..., tz=UTC)`; the combined
  fallback's `[10/May/2026:04:17:23 +0000]` is parsed with `%z`. Both
  should work for any TZ. Check a sample line manually:
  `head -1 /var/log/caddy/learnche.org.access.log | python3 -c "import sys,json;print(json.loads(sys.stdin.read()))"`
  — the object should have `ts`, `request.method`, `request.uri`,
  `status`, and `request.headers["User-Agent"]`.

### Re-run GoAccess on demand

```sh
/usr/local/bin/run-goaccess.sh
ls -lh /var/www/learnche.org/_stats/index.html
```

### Inspect the last runs

Cron sends no mail on this server, so look in the log:

```sh
tail -200 /var/log/pid-book-stats.log
```

### Rebuild from a different log set

E.g. reprocess a historical range:

```sh
/usr/local/bin/build-sparklines.py \
    --logs '/var/log/learnche-archive/access.log*' \
    --days 365 \
    --output /tmp/sparklines-historical.json
```

## What runs where, summary

| Component | Where it runs | Cadence |
|---|---|---|
| `make html` (Sphinx) | GitHub Actions runner | every push/PR |
| rsync deploy | GitHub Actions runner | every non-PR push |
| GoatCounter pixel | reader's browser | every page load |
| Search-event hook | reader's browser | every keystroke (debounced) |
| Sparkline render | reader's browser | every page load with mount |
| `run-goaccess.sh` | webserver | nightly, 04:17 UTC |
| `build-sparklines.py` | webserver | nightly, 04:17 UTC, after GoAccess |
| `check-stats-fresh.sh` | webserver | nightly, after the builders |
| Log rotation | webserver | per logrotate config |

Three different trust zones (CI, browser, server) collaborate; the
glue is the four files in [`_static/js/`](../../_static/js/),
[`scripts/server/`](../../scripts/server/), and `/_stats/`.
