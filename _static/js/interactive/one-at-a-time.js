// Changing one variable at a time: eight runs on the reactor of the text. The reader moves the base case, chooses which
// variable changes first, and sees the runs as the experimenter does: two curves that each pass through a top. The true
// surface, which an experimenter never sees, is revealed on request. There are two processes. In the simple one T and S do
// not interact, and the method finds the top. The other is the one of the text, a narrow, curved ridge, and there it never
// comes close. From the base case of the text the experimenter makes the same eight runs in both.

import { arrows, notches, result, t } from "./parts.js";
import { atThumb, autoplay } from "./play.js";
import { clamp, drag, frame, redrawOn } from "./plot.js";
import { contours, drawContours } from "./surface.js";

const X = [317, 375], Y = [0, 2], STEP = { T: 8, S: 0.25 }, MOST = 8, EACH = 4;  // K, g/L; runs in all, and for one variable in a row
const BASE = { T: 346, S: 1.5 }, TODAY = { T: [322, 350], S: [1, 1.9] };

/** The true conversion [%] of the process of the text at a temperature [K] and a substrate concentration [g/L]: a hill, with a
 *  ridge that rises along the line `ridge` to its top near 364 K, and falls off below it. At the runs of the text it is the
 *  hill alone. */
export function curved(T, S) {
  const t = (T - 320) / 20, ridge = 0.95 - 0.15 * t * t, hill = 60 + 18 * t + 10 * S - 7 * t * t - 4 * S * S - 7.5 * t * S;
  return hill + 30 * Math.exp(-(((S - ridge) / 0.15) ** 2) - ((t - 2.3) / 0.6) ** 2) - 40 * Math.max(0, ridge - 0.15 - S) ** 2;
}
/** The simple process: the sum of a part that depends on T alone and one that depends on S alone. At the base case of the text,
 *  and at the top, it has the same conversion as the other. */
export const simple = (T, S) => 93.4 - 90 * (1 - Math.exp(-(((T - 330) / 36) ** 2))) - 90 * (1 - Math.exp(-(((S - 1) / 1.198) ** 2)));

/** The highest value of a process, found on ever finer grids. */
function highest(conversion) {
  let best = { T: 346, S: 1, y: 0 };
  for (let size = 1; size > 1e-4; size /= 4) {
    const { T, S } = best;
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const at = [T + 4 * size * i, clamp(S + 0.13 * size * j, ...Y)], y = conversion(...at); if (y > best.y) best = { T: at[0], S: at[1], y }; }
  }
  return best;
}
export const PROCESSES = {
  simple: { conversion: simple, best: highest(simple), levels: [30, 40, 50, 60, 70, 80, 90], place: ([T, S]) => Math.abs(S - 1 + 0.025 * (T - 330)) + (T < 330 ? 9 : 0) },
  // Its values stand at the left end of each line around the top, and for the lower ones at 356 K.
  curved: { conversion: curved, best: highest(curved), levels: [30, 40, 50, 60, 65, 70, 75, 80, 85, 90], place: ([T], level) => (level < 75 ? Math.abs(T - (level < 70 ? 356 : 346)) : T) },
};

/** The runs of the text's experimenter, from any base case: go up with one variable; if that is worse, go down, and on for as
 *  long as it helps, for four runs at most. Keep the best, and do the same with the other variable, until eight runs are done. */
export function experiments(base, first, conversion = curved) {
  const runs = [], series = [], order = first === "T" ? ["T", "S"] : ["S", "T"], at = (p) => ({ ...p, y: conversion(p.T, p.S) });
  let best = at(base);
  for (let turn = 0, idle = 0; runs.length < MOST && idle < 2; turn++) {
    const name = order[turn % 2], own = { name, held: best, points: [best] }, most = Math.min(EACH, MOST - runs.length);
    let gained = false;
    for (const way of [1, -1]) {
      if (gained) break;  // it is better upwards: no need to look below
      while (own.points.length <= most) {
        const next = { ...best, [name]: Math.round(100 * (best[name] + way * STEP[name])) / 100 }, [low, high] = name === "T" ? X : Y;
        if (next[name] < low || next[name] > high) break;
        const run = at(next), better = run.y > best.y;
        runs.push(run); own.points.push(run);
        if (!better) break;
        [best, gained] = [run, true];
      }
    }
    idle = gained ? 0 : idle + 1;
    if (own.points.length > 1) series.push(own);
  }
  return { runs, series };
}

/** Where the search ends from every base case in the region where the process runs today, in both orders. */
export function everywhere(conversion = curved) {
  const ends = [];
  for (let T = TODAY.T[0]; T <= TODAY.T[1]; T++) for (let k = Math.round(20 * TODAY.S[0]); k <= 20 * TODAY.S[1]; k++) for (const first of ["T", "S"]) {
    const base = { T, S: k / 20 };
    ends.push(Math.max(conversion(base.T, base.S), ...experiments(base, first, conversion).runs.map((r) => r.y)));
  }
  return ends;
}

export default function (stage) {
  const choice = (kind, key, name) => `<button type="button" class="choice" data-${kind}="${key}">${name}</button>`;
  stage.innerHTML = `<div class="pid-tool__buttons">${choice("process", "simple", t("Simple process"))}${choice("process", "curved", t("Severe curvature"))}</div>
    <div class="pid-tool__grid">
      <div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas class="map" data-main tabindex="0" role="application" style="aspect-ratio: 1.15" aria-label="${t("The runs on a map of temperature and substrate concentration. The arrow keys move the base case.")}"></canvas>
        <p class="pid-tool__axis">${t("Temperature [K]")}</p>
        ${notches("ofat-runs", t("Runs done"), [...Array(MOST + 1).keys()], 0)}</div>
      <div class="pid-tool__side">
        <div><canvas data-sees="T" role="img" style="aspect-ratio: 1.75" aria-label="${t("Conversion against temperature, for the runs that changed the temperature")}"></canvas>
          <p class="pid-tool__axis">${t("Temperature [K]")}</p></div>
        <div><canvas data-sees="S" role="img" style="aspect-ratio: 1.75" aria-label="${t("Conversion against substrate concentration, for the runs that changed it")}"></canvas>
          <p class="pid-tool__axis">${t("Substrate [g/L]")}</p></div>
      </div>
    </div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        <div class="pid-tool__buttons">${choice("first", "T", t("Temperature first"))}${choice("first", "S", t("Substrate first"))}</div>
        <div class="pid-tool__buttons"><button type="button" class="reveal" aria-pressed="false">${t("Reveal true surface")}</button><button type="button" class="pid-tool__play"></button></div>
      </div>
      <div class="pid-tool__side">
        ${result("found", t("Best run so far"), '<span class="found-at"></span>')}
        ${result("top", t("Highest possible"), '<span class="top-at"></span>')}
        ${result("any", '<span class="any-name"></span>', '<span class="any-at"></span>')}
      </div>
    </div>
    <p class="pid-tool__hint">${t("Drag the base case inside the shaded region, where the process runs today.")}</p>`;
  const find = (s) => stage.querySelector(s), map = find(".map"), sliding = find("#ofat-runs"), sees = Object.fromEntries(["T", "S"].map((k) => [k, find(`[data-sees=${k}]`)]));
  const known = Object.fromEntries(Object.entries(PROCESSES).map(([key, { conversion, levels }]) => {
    const ends = everywhere(conversion).sort((a, b) => a - b);
    return [key, { truth: contours(conversion, levels, X, Y, 90), least: ends[0], half: ends[ends.length >> 1], most: ends[ends.length - 1], starts: ends.length / 2 }];
  }));
  let name = "simple", base = { ...BASE }, first = "T", done = 0, open = false, plan = experiments(base, first, PROCESSES[name].conversion), time = 0, plot;

  function draw() {
    const { conversion, best: BEST, place } = PROCESSES[name], own = known[name], { runs, series } = plan, shown = [{ ...base, y: conversion(base.T, base.S) }, ...runs.slice(0, done)], best = shown.reduce((a, b) => (b.y > a.y ? b : a));
    plot = frame(map, { x: X, y: Y, xTicks: [320, 330, 340, 350, 360, 370], yTicks: [0, 0.5, 1, 1.5, 2] });
    const { c, px, py } = plot, pink = getComputedStyle(map).getPropertyValue("--mean").trim();
    const [[left, right], [low, high]] = [TODAY.T, TODAY.S];
    plot.ctx.globalAlpha = 0.1; plot.area([[left, low], [right, low], [right, high], [left, high]], c.ochre); plot.ctx.globalAlpha = 1;
    if (open) {
      drawContours(plot, own.truth, c.muted, { dash: [2, 3], where: (line, level) => line.reduce((a, b) => (place(b, level) < place(a, level) ? b : a)) });
    }
    let count = 0;
    for (const { points } of series) {
      const seen = points.slice(0, 1 + Math.max(0, done - count));
      const along = [...seen].sort((a, b) => a.T - b.T || a.S - b.S);
      plot.line(along.map((p) => [p.T, p.S]), c.accent, 2.5);
      seen.slice(1).forEach((p, i) => {
        plot.dot(p.T, p.S, c.accent, 6);
        const flat = points[1].S === points[0].S;
        plot.text(p.T, p.S, String(count + i + 1), c.fg, "right", flat ? [-4, -10] : [-11, 4]);
      });
      count += points.length - 1;
    }
    plot.ring(base.T, base.S, c.ochre, 10); plot.dot(base.T, base.S, c.ochre, 5);
    const beside = first === "S";  // the first runs then go up and down from it
    plot.text(base.T, base.S, t("Base case"), c.ochre, beside ? "left" : "center", beside ? [16, 5] : [0, py(base.S) < 40 ? 26 : -17]);
    if (done) { plot.ctx.beginPath(); plot.ctx.arc(px(best.T), py(best.S), 11, 0, 2 * Math.PI); plot.ctx.strokeStyle = pink; plot.ctx.lineWidth = 2.5; plot.ctx.stroke(); }
    if (open) plot.dot(BEST.T, BEST.S, pink, name === "simple" ? 4 : 6);  // in the simple process a run may lie on it
    plot.text(X[0], Y[1], t("Substrate concentration [g/L]"), c.fg, "left", [8, 14]);

    const values = [base, ...runs].map((p) => conversion(p.T, p.S)), lowest = Math.min(55, ...values.map((y) => Math.floor(y / 5) * 5)), top = Math.max(74, ...values.map((y) => y + 5)), grid = top - lowest > 40 ? 20 : top - lowest > 20 ? 10 : 5;
    for (const [axis, [low, high], ticks] of [["T", X, [320, 340, 360]], ["S", Y, [0, 0.5, 1, 1.5, 2]]]) {
      const chart = frame(sees[axis], { x: [low, high], y: [lowest - 1, top], xTicks: ticks, yTicks: Array.from({ length: 20 }, (_, i) => i * grid).filter((v) => v >= lowest && v < top - 2) });
      let before = 0;
      for (const { name: changed, points, held } of series) {
        const seen = points.slice(0, 1 + Math.max(0, done - before));
        before += points.length - 1;
        if (changed !== axis || (seen.length < 2 && !(before - points.length + 1 === 0 && done === 0))) continue;
        chart.line([...seen].sort((a, b) => a[axis] - b[axis]).map((p) => [p[axis], p.y]), c.accent, 2);
        for (const p of seen) chart.dot(p[axis], p.y, p === points[0] ? c.ochre : c.accent, 4.5);
        const peak = seen.reduce((a, b) => (b.y > a.y ? b : a));
        if (seen.length > 1) { chart.ctx.beginPath(); chart.ctx.arc(chart.px(peak[axis]), chart.py(peak.y), 9, 0, 2 * Math.PI); chart.ctx.strokeStyle = pink; chart.ctx.lineWidth = 2; chart.ctx.stroke(); }
      }
      chart.text(low, top, t("Conversion [%]"), c.fg, "left", [6, 12]);
    }

    sliding.value = done;
    find('[for="ofat-runs"]').textContent = t("{0} of {1}", done, runs.length);
    find("output.found").textContent = `${best.y.toFixed(1)}%`;
    find(".found-at").textContent = t("at {0} K and {1} g/L", best.T.toFixed(0), best.S.toFixed(2));
    find("output.top").textContent = open ? `${BEST.y.toFixed(1)}%` : "?";
    find(".top-at").textContent = open ? t("at {0} K and {1} g/L: the pink dot", BEST.T.toFixed(0), BEST.S.toFixed(2)) : t("an experimenter does not know it");
    // For the simple process the worst end counts, and for the other the best one.
    const works = name === "simple";
    find(".any-name").textContent = works ? t("Unluckiest start") : t("Luckiest start");
    find("output.any").textContent = open ? `${(works ? own.least : own.most).toFixed(1)}%` : "?";
    find(".any-at").textContent = works ? t("of {0} in the shaded region; half end above {1}%", own.starts, own.half.toFixed(1)) : t("of {0} in the shaded region; half end below {1}%", own.starts, own.half.toFixed(1));
    find(".reveal").setAttribute("aria-pressed", open);
    for (const [kind, now] of [["first", first], ["process", name]]) for (const b of stage.querySelectorAll(`[data-${kind}]`)) b.setAttribute("aria-pressed", b.dataset[kind] === now);
  }
  const start = (from, which, all = true) => { [base, first] = [from, which]; plan = experiments(base, first, PROCESSES[name].conversion); done = all ? plan.runs.length : 0; draw(); };
  const put = (T, S) => start({ T: clamp(Math.round(T), ...TODAY.T), S: clamp(Math.round(S * 20) / 20, ...TODAY.S) }, first);
  sliding.addEventListener("input", () => { done = Math.min(Number(sliding.value), plan.runs.length); draw(); });
  for (const b of stage.querySelectorAll("[data-first]")) b.addEventListener("click", () => start(base, b.dataset.first));
  for (const b of stage.querySelectorAll("[data-process]")) b.addEventListener("click", () => { name = b.dataset.process; start(base, first); });
  find(".reveal").addEventListener("click", () => { open = !open; draw(); });
  drag(map, { grab: (x, y) => (Math.hypot(x - plot.px(base.T), y - plot.py(base.S)) < 32 ? "base" : null), move: (_, x, y) => put(plot.ix(x), plot.iy(y)) });
  arrows(map, (dx, dy) => put(base.T + 2 * dx, base.S + 0.1 * dy));
  const turns = [["simple", "T"], ["curved", "T"], ["curved", "S"]];
  autoplay(stage, {
    begin: () => (time = 1e9),
    step(ms) {
      const last = done >= plan.runs.length;
      if ((time += ms) > (last ? (open ? 2600 : 900) : 650)) {
        time = 0;
        if (!last) done += 1;
        else if (!open) open = true;  // at the end of each path: how close did it come?
        else { open = false; [name, first] = turns[(turns.findIndex(([n, f]) => n === name && f === first) + 1) % turns.length]; start(base, first, false); }
        draw();
      }
      return atThumb(sliding);
    },
  });
  draw();
  for (const canvas of [map, ...Object.values(sees)]) redrawOn(canvas, draw);
}
