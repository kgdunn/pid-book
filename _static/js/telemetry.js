/*
 * pid-book telemetry: privacy-first, cookieless, opt-out-friendly.
 *
 * Loaded only when conf.py sees PID_BOOK_TELEMETRY=1 (production deploys
 * from GitHub Actions). Honours Do-Not-Track. Skips localhost / file://
 * so that CC BY-SA reusers self-hosting the source never phone home.
 *
 * Four responsibilities:
 *   1. Pageview pixel via GoatCounter (loaded async).
 *   2. Search-query event capture from BOTH Sphinx and Pagefind boxes.
 *   3. Pageview sparkline in the sidebar, with the per-page total written
 *      into #pid-sparkline-total.
 *   4. The /pid/stats page: a daily-totals chart with a two-handle window
 *      slider, and a summary and page tables that follow the window, all
 *      sourced from the same /_stats/sparklines.json.
 *
 * The charts are inline SVG drawn here; there is no charting library.
 *
 * What is collected and what is not is described at /pid/privacy.
 */
(function () {
  // 0. Bail-outs (run before any network)
  if (
    navigator.doNotTrack === "1" ||
    window.doNotTrack === "1" ||
    navigator.msDoNotTrack === "1"
  )
    return;

  var host = location.hostname;
  if (
    location.protocol === "file:" ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "" ||
    /\.local$/.test(host)
  )
    return;

  var cfg = window.__PID_TELEMETRY || {};
  if (!cfg.gc) return;

  // In an edition in another language the page brings its texts (locale/interface.csv).
  function t(text) {
    var values = arguments;
    return ((window.PID_TEXT && window.PID_TEXT[text]) || text).replace(/\{(\d)\}/g, function (_, i) {
      return values[+i + 1];
    });
  }

  // -------------------------------------------------------------------
  // Front-end display window.
  //
  // The backend (build-sparklines.py + /etc/pid-book/sparklines.conf)
  // keeps a rolling 365-day window in /_stats/sparklines.json. That is
  // the ceiling, not the current contents: the access-log history only
  // starts in May 2026 (see stats.rst), so the file holds however many
  // days have accumulated since then and grows by one per night.
  //
  // The in-book UI is intentionally narrower than the backend window:
  // showing 365-day totals while the history is still filling in makes
  // pages look unread when they are actually being read every day.
  //
  // Change DISPLAY_DAYS in lockstep with the labels that mention "N
  // days" in:
  //   - _templates/pid-sidebar-extra.html   ("Page views (N days)")
  //   - stats.rst                            (the body text)
  // and the backend (365) stays the same.
  // -------------------------------------------------------------------
  var DISPLAY_DAYS = 180;

  // The newest day that can possibly be complete, in UTC: the day before
  // the data file was built. The nightly builder already stops there
  // (lag_days), but a server still running the older script publishes a
  // bucket for its running day holding only a few hours of traffic, which
  // plots as a near-zero cliff at the right-hand edge. Bounding the window
  // here keeps the charts correct whichever build of the script is
  // deployed. fetchStats() sets `builtAt` from the file's Last-Modified;
  // "now" stands in for a server that does not send one.
  var builtAt = Date.now();
  function lastCompleteDate() {
    var d = new Date(builtAt);
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  }

  // Find the most recent *complete* date present anywhere in the JSON.
  // Used as the anchor for the rolling display window. Series are sorted
  // ascending in the producer, so we walk back from the end and take the
  // first point that is not the running day. Returns "" when the file
  // holds nothing but a partial day (or nothing at all).
  function globalAnchorDate(data) {
    var limit = lastCompleteDate();
    var max = "";
    for (var page in data) {
      var s = data[page];
      if (!s) continue;
      for (var i = s.length - 1; i >= 0; i--) {
        var d = s[i][0];
        if (d > limit) continue;
        if (d > max) max = d;
        break;
      }
    }
    return max;
  }

  // "YYYY-MM-DD" arithmetic: return the date `days-1` days before
  // anchor, so a window of `days` includes the anchor day itself.
  function cutoffDateString(anchor, days) {
    if (!anchor) return "";
    var d = new Date(anchor + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - days + 1);
    return d.toISOString().slice(0, 10);
  }

  // The days the UI shows, oldest first: the DISPLAY_DAYS complete days
  // that end at the anchor, or fewer while the logs hold less history
  // than that. Empty when the file holds no complete day.
  function displayDays(data) {
    var anchor = globalAnchorDate(data);
    if (!anchor) return [];
    var first = anchor;
    for (var page in data) {
      var s = data[page];
      if (s && s.length && s[0][0] < first) first = s[0][0];
    }
    var cutoff = cutoffDateString(anchor, DISPLAY_DAYS);
    if (first < cutoff) first = cutoff;
    var days = [];
    var d = new Date(first + "T00:00:00Z");
    while (days.length < DISPLAY_DAYS) {
      var iso = d.toISOString().slice(0, 10);
      days.push(iso);
      if (iso >= anchor) break;
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return days;
  }

  // One page's reads on each of `days`. The JSON omits days without a
  // read; filling them with 0 keeps the x-axis of every chart in time.
  function dense(series, days) {
    var at = {};
    (series || []).forEach(function (p) {
      at[p[0]] = (at[p[0]] || 0) + (p[1] | 0);
    });
    return days.map(function (d) {
      return at[d] || 0;
    });
  }

  // A page has one key per language: stats, es/stats, pt-br/stats. Readers are
  // shown the reads of all its languages together, here and in the sidebar.
  // folderOf() is the part that names the language ("" for English), pageOf()
  // the page. An edition's start address, /pid/es/, shows its contents page.
  function folderOf(key) {
    return (/^[a-z]{2}(-[a-z]{2})?\//.exec(key) || [""])[0];
  }
  function pageOf(key) {
    var folder = folderOf(key);
    var page = key.slice(folder.length);
    return folder && page === "index" ? "contents" : page;
  }

  // The indexes of the days in `totals` with under 30% of the usual reads,
  // where "usual" is the median of the 28 normal days before. A drop that
  // large means log data was not read, not that readers stayed away. A
  // flagged day is left out of later baselines, so a long outage stays
  // flagged. scripts/server/check-stats-health.py applies the same rule in
  // the daily check that emails the maintainer: keep the two in step.
  function lowDays(totals) {
    var normal = [];
    var low = [];
    totals.forEach(function (reads, i) {
      var usual = normal.length >= 7 ? median(normal.slice(-28)) : 0;
      if (reads < 0.3 * usual) low.push(i);
      else normal.push(reads);
    });
    return low;
  }
  function median(values) {
    var s = values.slice().sort(function (a, b) {
      return a - b;
    });
    var m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  // "14 Nov" from "2026-11-14", in the reader's locale, or in the language of
  // an edition. No year: the days shown span less than one.
  var locale = window.PID_TEXT ? document.documentElement.lang : undefined;
  function formatDay(iso, weekday) {
    return new Date(iso + "T00:00:00Z").toLocaleDateString(locale, {
      weekday: weekday ? "short" : undefined,
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  }

  // The data file, fetched once per page however many widgets read it.
  // `cache: "default"` honours the server's max-age=3600.
  var statsPromise;
  function fetchStats() {
    statsPromise =
      statsPromise ||
      fetch("/_stats/sparklines.json", { cache: "default" })
        .then(function (r) {
          if (!r.ok) throw new Error("sparklines.json " + r.status);
          builtAt = Date.parse(r.headers.get("Last-Modified")) || builtAt;
          return r.json();
        })
        .then(function (data) {
          data = data || {};
          // The file has a key for every address the server answered. On
          // the stats page conf.py supplies the names of the book's pages,
          // and only those keys are kept: the others are addresses that
          // are not pages (a redirect stub, a mistyped link) or pages that
          // have since been removed.
          if (!cfg.pages) return data;
          var book = {};
          Object.keys(data).forEach(function (key) {
            if (cfg.pages.indexOf(folderOf(key) + pageOf(key)) >= 0) book[key] = data[key];
          });
          return book;
        });
    return statsPromise;
  }

  // The line and the filled area of a sparkline, as SVG paths. x is the
  // day index and y the reads as a fraction of `top`. sparkSvg() lets CSS
  // stretch both to the container, so a chart is the right size at every
  // width and needs no resize handler.
  // A day above `top` is off the scale: its line is cut at the top edge
  // and a dot marks the cut, so one burst of traffic cannot flatten the
  // rest of the chart. The dot is a zero-length path with a round cap,
  // which stays round however far the SVG is stretched.
  function sparkPaths(values, top) {
    top = top || 1;
    var dots = "";
    var line = values
      .map(function (v, i) {
        if (v > top) dots += "M" + i + ",0h0";
        return (i ? "L" : "M") + i + "," + (1 - Math.min(v, top) / top).toFixed(3);
      })
      .join("");
    return (
      '<path class="pid-spark-area" d="' + line + "L" + (values.length - 1) + ',1L0,1Z"/>' +
      '<path class="pid-spark-line" d="' + line + '"/>' +
      (dots ? '<path class="pid-spark-off" d="' + dots + '"/>' : "")
    );
  }

  // The top of the scale. Normally the peak; but days far above the rest
  // are drawn off the scale, and the top is the highest of the other days.
  // Far above is over Tukey's outer fence (Q3 + 3 IQR) when that is a few
  // days (at most 2% of them, and at least one). More days than that may be
  // a real change in traffic, so then only the days over 10 times the fence
  // count: a burst of bots that lasts several days. A trend that rises
  // steadily has no outliers by either test, so its peak stays on the chart.
  function scaleTop(values) {
    var sorted = values.slice().sort(function (a, b) {
      return a - b;
    });
    var n = sorted.length;
    var peak = sorted[n - 1] || 0;
    var q1 = sorted[Math.floor(n / 4)];
    var q3 = sorted[Math.floor((3 * n) / 4)];
    var fence = q3 + 3 * (q3 - q1);
    function upTo(limit) {
      return sorted.filter(function (v) {
        return v <= limit;
      });
    }
    var few = n - upTo(fence).length <= Math.max(1, Math.floor(n * 0.02));
    var normalTop = upTo(few ? fence : 10 * fence).pop() || 0;
    return normalTop && peak >= 2 * normalTop ? normalTop : peak;
  }
  function sparkSvg(nDays, inner) {
    return (
      '<svg class="pid-spark" viewBox="0 0 ' + Math.max(nDays - 1, 1) + ' 1" ' +
      'preserveAspectRatio="none" aria-hidden="true">' + inner + "</svg>"
    );
  }

  // Tell `report` which day is under the pointer: its index while the
  // pointer is over `el`, and -1 once it has left.
  function onHover(el, nDays, report) {
    function move(e) {
      // Dragging a slider thumb inside `el` is not pointing at a day.
      if (e.target.tagName === "INPUT") return report(-1);
      var box = el.getBoundingClientRect();
      var i = Math.round(((e.clientX - box.left) / box.width) * (nDays - 1));
      report(Math.max(0, Math.min(nDays - 1, i)));
    }
    function leave() {
      report(-1);
    }
    el.addEventListener("pointerdown", move);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
  }

  // 1. Path normalisation: extensionless URLs, fold trailing slash and /index.
  //    The book's root URL (/pid/) serves the contents page itself, so a URL
  //    ending in a slash counts under its canonical page (/pid/contents).
  function normPath() {
    var p = location.pathname;
    var canon = document.querySelector('link[rel="canonical"]');
    if (/\/$/.test(p) && canon) p = new URL(canon.href, location.href).pathname;
    p = p.replace(/\/+$/, "") || "/";
    p = p.replace(/\.html?$/i, "").replace(/\/index$/, "");
    return p + location.search;
  }

  // 2. GoatCounter pixel.
  window.goatcounter = { no_onload: true, path: normPath };
  var gcScript = document.createElement("script");
  gcScript.async = true;
  gcScript.setAttribute(
    "data-goatcounter",
    "https://" + cfg.gc + ".goatcounter.com/count"
  );
  gcScript.src = "//gc.zgo.at/count.js";
  gcScript.onload = function () {
    try {
      window.goatcounter.count();
    } catch (e) {
      /* ignore */
    }
  };
  document.head.appendChild(gcScript);

  // 3. Search instrumentation. Debounced; never sends PII or empties.
  var DEBOUNCE_MS = 800;
  var lastSent = "";
  function sendQuery(q) {
    q = (q || "").trim();
    if (!q || q === lastSent || q.length > 80) return;
    if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(q)) return; // crude email guard
    lastSent = q;
    try {
      window.goatcounter.count({
        path: "/search?q=" + encodeURIComponent(q),
        event: true,
      });
    } catch (e) {
      /* ignore */
    }
  }
  function debounce(fn) {
    var t;
    return function (e) {
      clearTimeout(t);
      var v = e.target.value;
      t = setTimeout(function () {
        fn(v);
      }, DEBOUNCE_MS);
    };
  }

  function hookSphinxSearch() {
    var el = document.querySelector('input[name="q"]');
    if (el && !el.__pidHooked) {
      el.__pidHooked = true;
      el.addEventListener("input", debounce(sendQuery));
    }
  }
  function hookPagefindSearch() {
    var el = document.querySelector(".pagefind-ui__search-input");
    if (el && !el.__pidHooked) {
      el.__pidHooked = true;
      el.addEventListener("input", debounce(sendQuery));
      return true;
    }
    return false;
  }

  // 4. Sidebar sparkline. The template ships the whole block (heading +
  // chart) hidden via `<div id="pid-sparkline-block" style="display:none">`.
  // It is revealed only once the chart is drawn, so a blocked fetch, DNT
  // or a page without reads never leaves an orphan heading visible.
  function renderSparkline() {
    var mount = document.getElementById("pid-sparkline");
    if (!mount) return;
    var block = document.getElementById("pid-sparkline-block");
    var totalEl = document.getElementById("pid-sparkline-total");
    var pageKey = mount.getAttribute("data-page") || "";
    if (!pageKey) {
      // Fallback: derive from the URL when the template didn't supply one.
      pageKey = location.pathname
        .replace(/^\/pid\//, "")
        .replace(/\/+$/, "")
        .replace(/\.html?$/i, "");
      if (!pageKey) pageKey = "contents";
    }

    fetchStats()
      .then(function (data) {
        // Every page is drawn over the same days, so that two pages
        // compare against the same date range.
        var days = displayDays(data);
        var reads = [];
        Object.keys(data).forEach(function (key) {
          if (pageOf(key) === pageOf(pageKey)) reads = reads.concat(data[key] || []);
        });
        var values = dense(reads, days);
        var total = values.reduce(function (a, v) {
          return a + v;
        }, 0);
        // No reads for this page on those days: the block stays hidden.
        if (!total) return;
        mount.innerHTML = sparkSvg(days.length, sparkPaths(values, scaleTop(values)));
        if (totalEl) {
          var totalText = t("{0} reads", total.toLocaleString());
          totalEl.textContent = totalText;
          // While the pointer is on the chart, the heading reads that day.
          onHover(mount, days.length, function (i) {
            totalEl.textContent = i < 0 ? totalText : formatDay(days[i]) + ": " + values[i].toLocaleString();
          });
        }
        if (block) block.style.display = "";
      })
      .catch(function () {
        /* network/JSON error or content blocker: the block stays hidden. */
      });
  }

  // A round axis step (1, 2 or 5 times a power of ten) that puts two to
  // five gridlines under `peak`.
  function axisStep(peak) {
    var rough = Math.max(peak, 1) / 5;
    var pow = Math.pow(10, Math.floor(Math.log(rough) / Math.LN10));
    var lead = rough / pow;
    return Math.max(1, (lead > 5 ? 10 : lead > 2 ? 5 : lead > 1 ? 2 : 1) * pow);
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // "+1,234" or "-56": a whole number that always carries its sign.
  function signed(x) {
    var r = Math.round(x);
    return (r > 0 ? "+" : "") + r.toLocaleString();
  }

  // 4b. Stats page. Runs only where stats.rst put #pid-stats-daily. That
  // mount gets the daily-totals chart with its two-handle window slider.
  // Five more mounts describe the window the slider selects:
  //   #pid-stats-summary  big-number cards
  //   #pid-stats-languages  the reads in each language, on the English page only
  //   #pid-stats-movers   the pages whose reads changed most
  //   #pid-stats-top      the most-read pages
  //   #pid-stats-bottom   the least-read pages
  function renderStatsPage() {
    var daily = document.getElementById("pid-stats-daily");
    if (!daily) return;
    var mounts = {};
    ["summary", "languages", "movers", "top", "bottom"].forEach(function (k) {
      mounts[k] = document.getElementById("pid-stats-" + k);
    });

    function note(text) {
      return '<p style="color:#777"><em>' + text + "</em></p>";
    }
    // stats.rst ships those mounts hidden, so a page whose data never
    // arrives shows its headings and the note in #pid-stats-daily, not
    // empty boxes. A mount is revealed when it is first filled.
    function fill(el, html) {
      if (!el) return;
      el.innerHTML = html;
      el.style.display = "";
    }
    function showEmpty() {
      daily.innerHTML = note(
        t("Statistics aren't available yet. The nightly aggregator may not have run, or this is a local build.")
      );
    }

    fetchStats()
      .then(function (data) {
        var days = displayDays(data);
        var n = days.length;

        // The book's daily totals, and the same for each page (its languages
        // added together) and for each language, that had a read on those days.
        var site = days.map(function () {
          return 0;
        });
        var here = folderOf((document.getElementById("pid-sparkline") || { dataset: {} }).dataset.page || "");
        var byPage = {};
        var byLanguage = {};
        function add(group, name, label, href, values) {
          var one = (group[name] = group[name] || { name: label, href: href, values: [], total: 0 });
          values.forEach(function (v, i) {
            one.values[i] = (one.values[i] || 0) + v;
            one.total += v;
          });
        }
        Object.keys(data).forEach(function (key) {
          var values = dense(data[key], days);
          var folder = folderOf(key);
          var name = pageOf(key);
          // The row leads to the page in the language of this page, if there is one.
          var url = ((cfg.pages || []).indexOf(here + name) < 0 ? "" : here) + name;
          add(byPage, name, name, "/pid/" + url.replace(/\/index$/, "/"), values);
          add(byLanguage, folder, (cfg.languages || {})[folder] || folder, "/pid/" + folder, values);
          values.forEach(function (v, i) {
            site[i] += v;
          });
        });
        function listOf(group) {
          return Object.keys(group)
            .map(function (name) {
              group[name].spark = sparkPaths(group[name].values, scaleTop(group[name].values));
              return group[name];
            })
            .filter(function (one) {
              return one.total;
            });
        }
        var pages = listOf(byPage);
        var languages = listOf(byLanguage);
        if (!pages.length) {
          showEmpty();
          return;
        }

        // The chart. Gridlines, month labels and the slider are HTML laid
        // over the stretched SVG, so text keeps its shape at any width.
        var peak = scaleTop(site);
        var step = axisStep(peak);
        var top = Math.ceil(peak / step) * step;
        // Name each day drawn off the scale, with its reads, under the chart.
        var offDays = days
          .map(function (iso, i) {
            return site[i] > top ? formatDay(iso) + " (" + t("{0} reads", site[i].toLocaleString()) + ")" : "";
          })
          .filter(Boolean);
        var offNote = offDays.length
          ? '<p class="pid-stats-offnote"><span class="pid-stats-offdot"></span> ' +
            t("Off the scale: {0}.", offDays.join(", ")) + "</p>"
          : "";

        // Warnings above the chart: days that are probably missing from the
        // data (lowDays), and a data file the nightly build has stopped
        // updating. The newest complete day is yesterday, or the day before
        // in the hours until the nightly build runs, so up to 2 days behind
        // is normal.
        function warning(title, body) {
          return (
            '<div class="admonition warning"><p class="admonition-title">' + title +
            "</p><p>" + body + "</p></div>"
          );
        }
        var runs = [];
        lowDays(site).forEach(function (i) {
          var last = runs[runs.length - 1];
          if (last && last[1] === i - 1) last[1] = i;
          else runs.push([i, i]);
        });
        var when = runs.map(function (r) {
          return r[1] > r[0] ? t("{0} to {1}", formatDay(days[r[0]]), formatDay(days[r[1]])) : formatDay(days[r[0]]);
        });
        var warnings = when.length
          ? warning(
              t("Days probably missing from the data"),
              t("{0}: under 30% of the usual daily reads (the median of the 28 normal days before). A drop that large means the server logs for those days were probably not read, so the chart and the figures below undercount them.", when.join("; "))
            )
          : "";
        var behind = Math.floor((Date.now() - Date.parse(days[n - 1] + "T00:00:00Z")) / 864e5);
        if (behind > 2) {
          warnings += warning(
            t("These figures are out of date"),
            t("The newest day shown is {0}, {1} days ago. The nightly update of the data has stopped.", formatDay(days[n - 1]), behind)
          );
        }

        var ticks = "";
        for (var mark = 0; mark <= top; mark += step) {
          ticks +=
            '<div class="pid-stats-tick" style="bottom:' + (mark / top) * 100 + '%"><span>' +
            mark.toLocaleString() + "</span></div>";
        }
        var months = "";
        days.forEach(function (iso, i) {
          if (iso.slice(8) !== "01") return;
          var label = new Date(iso + "T00:00:00Z").toLocaleDateString(locale, {
            month: "short",
            year: iso.slice(5, 7) === "01" ? "numeric" : undefined,
            timeZone: "UTC",
          });
          months += '<span style="left:' + (i / (n - 1 || 1)) * 100 + '%">' + label + "</span>";
        });
        var presets = [7, 30, 90]
          .filter(function (d) {
            return d < n;
          })
          .concat(n)
          .map(function (d) {
            return (
              '<button type="button" class="btn btn-sm btn-outline-secondary" data-days="' + d + '">' +
              (d < n ? t("{0} days", d) : t("All")) + "</button>"
            );
          })
          .join("");
        var edge = '<input type="range" min="0" max="' + (n - 1) + '" aria-label="' + escapeHtml(t("Edge of the window of days")) + '">';
        daily.innerHTML =
          warnings +
          '<div class="pid-stats-bar"><span class="pid-stats-presets">' + presets + "</span>" +
          '<span class="pid-stats-readout"></span></div>' +
          '<div class="pid-stats-plot">' + ticks +
          sparkSvg(n, '<rect class="pid-spark-band" y="0" height="1"/>' + sparkPaths(site, top)) +
          '<div class="pid-stats-cursor" style="display:none"></div>' + edge + edge + "</div>" +
          '<div class="pid-stats-months">' + months + "</div>" + offNote;
        daily.style.display = "";

        var band = daily.querySelector(".pid-spark-band");
        var cursor = daily.querySelector(".pid-stats-cursor");
        var readout = daily.querySelector(".pid-stats-readout");
        var edges = daily.querySelectorAll("input");
        var buttons = daily.querySelectorAll("button");
        var windowText = "";

        // Describe the days a..b (indexes into `days`, inclusive) in the
        // chart, the summary and the tables.
        function select(a, b) {
          var inside = b - a + 1; // days in the window
          var outside = n - inside; // the other days: what the window is compared with

          // A day owns the half step on either side of its point.
          var x0 = Math.max(a - 0.5, 0);
          var x1 = Math.min(b + 0.5, n - 1);
          band.setAttribute("x", x0);
          band.setAttribute("width", outside ? x1 - x0 : 0);
          var rowBand = outside
            ? '<rect class="pid-spark-band" x="' + x0 + '" width="' + (x1 - x0) + '" y="0" height="1"/>'
            : "";

          windowText =
            (a === b ? formatDay(days[a]) : t("{0} to {1}", formatDay(days[a]), formatDay(days[b]))) +
            " (" + (inside === 1 ? t("{0} day", 1) : t("{0} days", inside)) + ")";
          readout.textContent = windowText;
          [].forEach.call(buttons, function (btn) {
            var active = b === n - 1 && inside === +btn.getAttribute("data-days");
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-pressed", active);
          });

          // `expected` is the reads a page would have had in the window at
          // the daily rate it had on the other days, and `change` is how
          // far the window is from that. The changes of all the pages add
          // up to the change of the book.
          var reads = 0;
          var expected = 0;
          function measure(p) {
            var r = { page: p, reads: 0 };
            for (var i = a; i <= b; i++) r.reads += p.values[i];
            r.expected = outside ? ((p.total - r.reads) * inside) / outside : 0;
            r.change = r.reads - r.expected;
            return r;
          }
          var rows = pages.map(measure);
          rows.forEach(function (r) {
            reads += r.reads;
            expected += r.expected;
          });
          function percent(got, usual) {
            return usual ? signed((got / usual - 1) * 100) + "%" : t("from 0");
          }

          function card(number, label) {
            return (
              '<div class="pid-stats-card"><div class="pid-stats-num">' + number +
              '</div><div class="pid-stats-label">' + label + "</div></div>"
            );
          }
          fill(
            mounts.summary,
            card(reads.toLocaleString(), t("reads")) +
              card(rows.filter(function (r) { return r.reads; }).length, t("pages read")) +
              card(inside, inside === 1 ? t("day") : t("days")) +
              (outside
                ? card(percent(reads, expected), t("reads per day, against the other {0} days", outside))
                : card("&ndash;", t("no other days to compare with")))
          );

          function table(list, heading) {
            return (
              '<table class="pid-stats-table"><thead><tr><th class="pid-stats-rank">#</th>' +
              "<th>" + heading + '</th><th class="pid-stats-trend">' + t("Daily reads") + "</th>" +
              '<th class="pid-stats-count">' + t("Reads") + "</th>" +
              (outside ? '<th class="pid-stats-count pid-stats-change">' + t("Change") + "</th>" : "") +
              "</tr></thead><tbody>" +
              list
                .map(function (r, i) {
                  return (
                    '<tr><td class="pid-stats-rank">' + (i + 1) + "</td>" +
                    // <wbr>: a long name wraps after a slash before it wraps inside a word.
                    '<td><a href="' + escapeHtml(r.page.href) + '">' +
                    escapeHtml(r.page.name).replace(/\//g, "/<wbr>") + "</a></td>" +
                    '<td class="pid-stats-trend">' + sparkSvg(n, rowBand + r.page.spark) + "</td>" +
                    '<td class="pid-stats-count">' + r.reads.toLocaleString() + "</td>" +
                    (outside
                      ? '<td class="pid-stats-count pid-stats-change">' + signed(r.change) +
                        " <small>" + percent(r.reads, r.expected) + "</small></td>"
                      : "") +
                    "</tr>"
                  );
                })
                .join("") +
              "</tbody></table>"
            );
          }

          function mostRead(x, y) {
            return y.reads - x.reads;
          }
          if (!here) fill(mounts.languages, table(languages.map(measure).sort(mostRead), "Language"));
          var movers = rows
            .filter(function (r) { return Math.round(r.change); })
            .sort(function (x, y) { return Math.abs(y.change) - Math.abs(x.change); });
          fill(
            mounts.movers,
            !outside
              ? note(t("Narrow the window to see which pages changed against the other days."))
              : movers.length
                ? table(movers.slice(0, 10), t("Page"))
                : note(t("No page is more than half a read from what its other days predict."))
          );
          fill(mounts.top, table(rows.slice().sort(mostRead).slice(0, 20), t("Page")));
          // Pages level on reads in the window are ordered by their reads
          // on all the days, so a short window still lists the pages that
          // are read least in general.
          fill(
            mounts.bottom,
            table(
              rows
                .slice()
                .sort(function (x, y) { return x.reads - y.reads || x.page.total - y.page.total; })
                .slice(0, 10),
              t("Page")
            )
          );
        }

        // The two thumbs may cross: the window is whatever lies between
        // them, so neither can block the other. Their values are written
        // only by a button, never during a drag.
        function selectBetweenEdges() {
          var x = +edges[0].value;
          var y = +edges[1].value;
          edges[0].setAttribute("aria-valuetext", formatDay(days[x]));
          edges[1].setAttribute("aria-valuetext", formatDay(days[y]));
          select(Math.min(x, y), Math.max(x, y));
        }
        function setEdges(a, b) {
          edges[0].value = a;
          edges[1].value = b;
          selectBetweenEdges();
        }
        edges[0].addEventListener("input", selectBetweenEdges);
        edges[1].addEventListener("input", selectBetweenEdges);
        [].forEach.call(buttons, function (btn) {
          btn.addEventListener("click", function () {
            setEdges(n - btn.getAttribute("data-days"), n - 1);
          });
        });
        onHover(daily.querySelector(".pid-stats-plot"), n, function (i) {
          cursor.style.display = i < 0 ? "none" : "";
          cursor.style.left = (i / (n - 1 || 1)) * 100 + "%";
          readout.textContent =
            i < 0 ? windowText : formatDay(days[i], true) + ": " + t("{0} reads", site[i].toLocaleString());
        });
        setEdges(0, n - 1);
      })
      .catch(showEmpty);
  }

  // 5. Boot once the DOM is ready.
  function boot() {
    hookSphinxSearch();
    if (!hookPagefindSearch()) {
      var mo = new MutationObserver(function () {
        if (hookPagefindSearch()) mo.disconnect();
      });
      mo.observe(document.body, { childList: true, subtree: true });
      // Safety: stop observing after 15 s no matter what.
      setTimeout(function () {
        mo.disconnect();
      }, 15000);
    }
    renderSparkline();
    renderStatsPage();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
