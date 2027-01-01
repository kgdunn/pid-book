// What the uncertainty of a prediction is made of, and what the naive interval leaves out. The reader moves
// the x value at which the next point is predicted. The fractions are counted in 20 000 simulated experiments:
// 11 new y values, a new line, and one new point at that x. By itself the tool moves away from the mean of x.

import { arrows, glide, measure, meter } from "./parts.js";
import { tour } from "./play.js";
import { clamp, drag, fit, frame, normal, redrawOn, seeded, t95 } from "./plot.js";

export const X = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
export const Y = [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68];
const LINE = fit(X, Y);

// At x: the prediction, both half-widths, and the three parts of the variance in units of S_E².
export function calculate(x) {
  const level = 1 / LINE.n, tilt = (x - LINE.mx) ** 2 / LINE.sxx;
  return { predicted: LINE.at(x), naive: 2 * LINE.se, proper: LINE.prediction(x), own: 1, level, tilt };
}

// Experiments with the truth y = 3 + 0.5 x: for each, its line at the mean and its slope (as errors), S_E, and the
// error of one new point.
export function simulate(times, seed = 5) {
  const uniform = seeded(seed), error = 1.237;
  return Array.from({ length: times }, () => {
    const e = X.map(() => error * normal(uniform)), m = fit(X, e);
    return [m.my, m.slope, m.se, error * normal(uniform)];
  });
}
// The fraction of the new points at x that each interval holds.
export function held(experiments, x) {
  const t = t95(LINE.n - 2), { level, tilt } = calculate(x), wide = t * Math.sqrt(1 + level + tilt);
  let naive = 0, proper = 0;
  for (const [mean, slope, se, own] of experiments) {
    const miss = Math.abs(own - mean - slope * (x - LINE.mx));
    naive += miss < 2 * se;
    proper += miss < wide * se;
  }
  return { naive: naive / experiments.length, proper: proper / experiments.length };
}

const RANGE = { x: [0, 20], y: [-2, 18] }, MOST = 2.1;
const PARTS = [["own", "accent", "the new point’s own error"], ["level", "third", "the level of the line, 1/n"], ["tilt", "ochre", "the slope of the line, which grows away from the mean of x"]];

export default function (stage) {
  const experiments = simulate(20000);
  stage.className = "pid-tool__grid";
  stage.style = "--naive: var(--ochre); --proper: var(--accent)";
  stage.innerHTML = `<div>
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">Touch or click to take over</p>
      <canvas tabindex="0" role="application" aria-label="Scatter plot of 11 points with the fitted line, the naive bounds and the prediction bounds. The left and right arrow keys move the x value of the next point."></canvas></div>
      <p class="pid-tool__key"><span class="solid" style="--fg: var(--accent)">prediction interval</span> <span class="dashed" style="--fg: var(--ochre)">naive: ± 2 S<sub>E</sub></span></p>
      <button type="button" class="pid-tool__play"></button>
    </div>
    <div class="pid-tool__side">
      <p class="pid-tool__note where" aria-live="polite" style="min-height: 3em"></p>
      ${meter("proper", "New points inside the prediction interval")}
      ${meter("naive", "New points inside the naive interval", "the mark is 95%")}
      <div class="meter"><b>Variance of the prediction error</b><output class="total"></output>
        <span class="track">${PARTS.map(([key, colour]) => `<i class="${key}" style="background: var(--${colour})"></i>`).join("")}</span>
        <small>${PARTS.map(([key, colour, name]) => `<span style="color: var(--${colour})">■</span> <b class="${key}-text"></b> ${name}`).join("<br>")}</small></div>
      <p class="pid-tool__hint">In units of S<sub>E</sub>². Drag the vertical line. Counted in 20 000 simulated experiments.</p>
    </div>`;
  const canvas = stage.querySelector("canvas"), find = (s) => stage.querySelector(s);
  let at = 9, stop = () => {}, plot;

  function draw() {
    const m = calculate(at), h = held(experiments, at), steps = Array.from({ length: 41 }, (_, i) => i / 2);
    plot = frame(canvas, { ...RANGE, xTicks: [0, 5, 10, 15, 20], yTicks: [0, 5, 10, 15], xLabel: "x", yLabel: "y" });
    const { c, ctx } = plot, bound = (sign, of) => steps.map((v) => [v, LINE.at(v) + sign * calculate(v)[of]]);
    ctx.globalAlpha = 0.12;
    plot.area([...bound(1, "proper"), ...bound(-1, "proper").reverse()], c.accent);
    ctx.globalAlpha = 1;
    for (const sign of [1, -1]) { plot.line(bound(sign, "proper"), c.accent, 2); plot.line(bound(sign, "naive"), c.ochre, 2, [7, 5]); }
    plot.line(RANGE.x.map((v) => [v, LINE.at(v)]), c.fg, 2);
    X.forEach((v, i) => plot.dot(v, Y[i], c.fg, 4));
    plot.line([[at, RANGE.y[0]], [at, RANGE.y[1]]], c.muted, 1.25, [2, 4]);
    plot.line([[at, m.predicted - m.proper], [at, m.predicted + m.proper]], c.accent, 7);
    plot.line([[at, m.predicted - m.naive], [at, m.predicted + m.naive]], c.ochre, 3);
    plot.ring(at, m.predicted, c.accent, 9);

    find(".where").textContent = `At x = ${at.toFixed(1)}: ${m.predicted.toFixed(2)} ± ${m.proper.toFixed(2)}, from ${(m.predicted - m.proper).toFixed(2)} to ${(m.predicted + m.proper).toFixed(2)}`.replace(/-/g, "−");
    for (const key of ["proper", "naive"]) measure(stage, key, `${(100 * h[key]).toFixed(0)}%`, h[key], 0.95);
    let from = 0;
    for (const [key] of PARTS) {
      Object.assign(find(`i.${key}`).style, { left: `${(100 * from) / MOST}%`, width: `${(100 * m[key]) / MOST}%` });
      find(`.${key}-text`).textContent = m[key].toFixed(2);
      from += m[key];
    }
    find(".total").textContent = from.toFixed(2);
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
