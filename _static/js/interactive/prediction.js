// The true prediction interval and the naive one, and the three terms of the variance that the text writes out. The
// reader moves the x value of the prediction. Two terms stay as they are, and the third grows with the distance from
// the mean of x. The naive interval, ± 2 S_E, has the first term only: its width is the same at every x. By itself
// the tool moves away from the mean of x.

import { arrows, glide, result, t } from "./parts.js";
import { tour } from "./play.js";
import { clamp, drag, fit, frame, redrawOn, t95 } from "./plot.js";

export const X = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
export const Y = [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68];
const LINE = fit(X, Y), T = t95(LINE.n - 2);

// At x: the prediction, the half-width of each interval, and the three terms of the variance in units of S_E².
export function calculate(x) {
  const own = 1, level = 1 / LINE.n, tilt = (x - LINE.mx) ** 2 / LINE.sxx;
  return { predicted: LINE.at(x), naive: 2 * LINE.se, proper: T * LINE.se * Math.sqrt(own + level + tilt), own, level, tilt };
}
// The same from the rounded numbers that the tool prints, so that a reader who repeats the calculation gets its result.
const rounded = (v, digits) => Number(v.toFixed(digits));
export function shown(at) {
  const x = rounded(at, 1), times = rounded(T, 2), se = rounded(LINE.se, 3), m = calculate(x), level = rounded(m.level, 3), tilt = rounded(m.tilt, 3);
  return { x, t: times, se, level, tilt, naive: 2 * se, proper: times * Math.sqrt(se * se * (1 + level + tilt)) };
}

const RANGE = { x: [0, 20], y: [-2, 20] }, TALL = 6.5;  // rem, for a term of 1
const fraction = (over, under) => `<span class="fraction"><span>${over}</span><span>${under}</span></span>`;
const TERMS = [["own", "1", t("constant"), t("the new point’s own error")], ["level", fraction("1", "n"), t("constant"), t("the level of the line")],
  ["tilt", fraction("(x<sub>*</sub> − x̄)²", "Σ(x<sub>j</sub> − x̄)²"), t("varies with x"), t("the slope of the line")]];

export default function (stage) {
  stage.className = "pid-tool__grid";
  stage.innerHTML = `<div>
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
      <canvas tabindex="0" role="application" aria-label="${t("Scatter plot of 11 points with the fitted line, the true prediction interval, which gets wider away from the mean of x, and the naive interval, which has the same width everywhere. The left and right arrow keys move the x value of the prediction.")}"></canvas></div>
      <p class="pid-tool__key"><span class="solid" style="--fg: var(--accent)">${t("true prediction interval")}</span> <span class="dashed" style="--fg: var(--ochre)">${t("naive interval, ± 2 S<sub>E</sub>: the same width at every x")}</span></p>
      <button type="button" class="pid-tool__play"></button>
    </div>
    <div class="pid-tool__below">
      <p class="pid-tool__terms-title">${t("Variance of the prediction error = S<sub>E</sub>² × the sum of three terms")}</p>
      <div class="pid-tool__terms">${TERMS.map(([key, term, kind, name]) => `<div class="${key}"><div class="bar"><output></output><i></i></div><b>${term}</b><small class="sum"></small><small><b>${kind}</b></small><small>${name}</small></div>`).join("")}</div>
    </div>
    <div class="pid-tool__side">
      <p class="pid-tool__note one where" style="min-height: 1.5em" aria-live="polite"></p>
      ${result("proper", t("True prediction interval"), '<span class="proper-sum"></span>')}
      ${result("naive", t("Naive interval"), '<span class="naive-sum"></span>')}
      <p class="pid-tool__hint">${t("Drag the vertical line. The naive interval has the first term only.")}</p>
    </div>`;
  const canvas = stage.querySelector("canvas"), find = (s) => stage.querySelector(s);
  let at = LINE.mx, stop = () => {}, plot;

  function draw() {
    const m = calculate(at), s = shown(at), steps = Array.from({ length: 41 }, (_, i) => i / 2);
    plot = frame(canvas, { ...RANGE, xTicks: [0, 5, 10, 15, 20], yTicks: [0, 5, 10, 15, 20], xLabel: "x", yLabel: "y" });
    const { c, ctx, px, py } = plot, bound = (sign, of) => steps.map((v) => [v, LINE.at(v) + sign * calculate(v)[of]]);
    ctx.globalAlpha = 0.12;
    plot.area([...bound(1, "proper"), ...bound(-1, "proper").reverse()], c.accent);
    ctx.globalAlpha = 1;
    plot.line([[LINE.mx, RANGE.y[0]], [LINE.mx, LINE.my]], c.muted, 1.25, [2, 4]);
    plot.text(LINE.mx, RANGE.y[0], t("mean of x"), c.muted, "right", [-5, -7]);
    for (const sign of [1, -1]) { plot.line(bound(sign, "proper"), c.accent, 2.5); plot.line(bound(sign, "naive"), c.ochre, 2, [7, 5]); }
    plot.line(RANGE.x.map((v) => [v, LINE.at(v)]), c.fg, 2);
    // Both intervals at x, side by side, each with its half-width.
    for (const [half, colour, aside] of [[m.proper, c.accent, -5], [m.naive, c.ochre, 5]]) {
      const x = px(at) + aside, [top, foot] = [py(m.predicted + half), py(m.predicted - half)];
      ctx.strokeStyle = colour; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, foot); ctx.stroke();
    }
    X.forEach((v, i) => plot.dot(v, Y[i], c.fg, 4));
    // The half-widths, to the left of the top, where the band is lower.
    const side = at < 3.5 ? ["left", [-8, -40]] : ["right", [0, -24]], above = m.predicted + m.proper;
    for (const [k, [half, colour]] of [[s.proper, c.accent], [s.naive, c.ochre]].entries()) plot.text(at, above, `± ${half.toFixed(2)}`, colour, side[0], [side[1][0], side[1][1] + 15 * k]);
    plot.ring(at, m.predicted, c.fg, 9);

    const away = s.x - LINE.mx;
    find(".where").textContent = Math.abs(away) < 0.05 ? t("At x = {0}, the mean of x", s.x.toFixed(1)) : t("At x = {0}, {1} from the mean of x", s.x.toFixed(1), Math.abs(away).toFixed(1));
    const sums = { own: "\u00a0", level: `1 / ${LINE.n}`, tilt: `${Math.abs(away).toFixed(1)}² / ${LINE.sxx.toFixed(0)}` }, values = { own: "1", level: s.level.toFixed(3), tilt: s.tilt.toFixed(3) };
    for (const [key] of TERMS) {
      find(`.${key} output`).textContent = values[key];
      find(`.${key} .sum`).textContent = sums[key];
      find(`.${key} i`).style.height = `${TALL * m[key]}rem`;
    }
    for (const key of ["proper", "naive"]) find(`output.${key}`).textContent = `± ${s[key].toFixed(2)}`;
    find(".proper-sum").textContent = `${s.t} × √(${s.se}² × (1 + ${s.level.toFixed(3)} + ${s.tilt.toFixed(3)}))`;
    find(".naive-sum").textContent = t("2 × {0}, constant", s.se);
  }
  function put([v]) { at = clamp(v, 0.5, 19.5); draw(); }
  drag(canvas, {
    grab: (x) => (Math.abs(x - plot.px(at)) < 24 ? "x" : null),
    move: (_, x) => { play.stop(); stop(); put([plot.ix(x)]); },
    tap: (x) => { stop(); stop = glide([at], [clamp(plot.ix(x), 0.5, 19.5)], put); },
  });
  arrows(canvas, (dx, dy) => { stop(); put([at + 0.5 * (dx + dy)]); });
  const play = tour(stage, [[9], [14], [19]], {
    now: () => (stop(), [at]), put, move: 2400,
    where: () => ({ x: plot.px(at), y: plot.py(LINE.at(at) - calculate(at).proper), above: false }),  // below its interval
  });
  draw();
  redrawOn(canvas, draw);
}
