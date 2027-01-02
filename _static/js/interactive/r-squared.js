// Two ways to the same R²: how widely x was sampled, and how large the error is. The points are the first of
// the book's four panels. One slider brings the same 40 points closer together in x, the other makes the
// same 40 errors larger. Only the second changes S_E. By itself the tool moves one of the two at a time.

import { arrows, measure, meter, slider, t } from "./parts.js";
import { tour } from "./play.js";
import { clamp, fit, frame, redrawOn } from "./plot.js";

// From r2_versus_se_figure() in r-squared-figures.py in kgdunn/figures, its first panel; a test compares them.
export const X = [12.051, 8.653, 19.97, 4.6, 13.134, 18.118, 7.984, 14.604, 7.013, 18.495, 11.22, 1.149, 5.234, 9.871, 11.455, 6.051,
  18.187, 17.082, 18.111, 18.675, 17.476, 0.531, 19.715, 4.144, 13.006, 1.493, 10.836, 12.686, 1.481, 7.735, 15.16, 17.284,
  16.93, 6.99, 10.919, 17.374, 10.069, 14.896, 8.0, 16.491];
export const Y = [16.902, 12.778, 24.44, 10.328, 19.656, 21.619, 12.258, 19.302, 12.496, 21.068, 15.96, 5.883, 10.615, 14.877, 15.665, 10.136,
  24.248, 21.287, 21.962, 25.24, 23.204, 6.507, 25.279, 8.814, 18.606, 5.427, 15.1, 17.42, 7.644, 14.265, 20.486, 23.267,
  20.016, 13.309, 15.272, 22.32, 14.196, 18.0, 13.804, 21.207];
const LINE = fit(X, Y), ERRORS = Y.map((v, i) => (v - LINE.at(X[i])) / LINE.se);

// x sampled over 10 - half to 10 + half, and errors with a standard error of exactly `error`.
export function calculate(half, error) {
  const x = X.map((v) => 10 + ((v - 10) * half) / 10), y = x.map((v, i) => LINE.at(v) + error * ERRORS[i]);
  return { x, y, ...fit(x, y) };
}

const RANGE = { x: [-1, 21], y: [-3, 33] }, HALF = [2.5, 10], ERROR = [0.5, 3];

export default function (stage) {
  stage.className = "pid-tool__grid";
  stage.style = "--r2: var(--accent); --se: var(--ochre)";
  stage.innerHTML = `<div>
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
      <canvas tabindex="0" role="application" aria-label="${t("Scatter plot of 40 points with the fitted line. The left and right arrow keys change the spread of x, up and down the size of the error.")}"></canvas></div>
      <button type="button" class="pid-tool__play"></button>
    </div>
    <div class="pid-tool__side">
      ${slider("r2-range", t("Range of x"), { min: 2 * HALF[0], max: 2 * HALF[1], step: 0.2, value: 20 })}
      ${slider("r2-error", t("Size of the error"), { min: ERROR[0], max: ERROR[1], step: 0.05, value: 1 })}
      ${meter("r2", "R²")}
      ${meter("se", "S<sub>E</sub>", t("typical size of a prediction error"))}
      <p class="pid-tool__hint">${t("The band is two standard errors on each side of the line: most new points would fall in it.")}</p>
    </div>`;
  const canvas = stage.querySelector("canvas"), [range, error] = ["#r2-range", "#r2-error"].map((s) => stage.querySelector(s));
  let now = [10, 1], plot, shown;

  function draw() {
    const m = (shown = calculate(...now)), ends = RANGE.x;
    plot = frame(canvas, { ...RANGE, xTicks: [0, 5, 10, 15, 20], yTicks: [0, 10, 20, 30], xLabel: "x", yLabel: "y [kg]" });
    const { c, ctx } = plot, side = (by) => ends.map((v) => [v, m.at(v) + by * m.se]);
    ctx.globalAlpha = 0.16;
    plot.area([...side(2), ...side(-2).reverse()], c.ochre);
    ctx.globalAlpha = 1;
    plot.line(side(0), c.accent, 2.5);
    m.x.forEach((v, i) => plot.dot(v, m.y[i], c.fg, 3.2));
    range.value = 2 * now[0];
    error.value = now[1];
    stage.querySelector('[for="r2-range"]').textContent = (2 * now[0]).toFixed(1);
    stage.querySelector('[for="r2-error"]').textContent = `${now[1].toFixed(2)} kg`;
    measure(stage, "r2", m.r2.toFixed(2), m.r2);
    measure(stage, "se", `${m.se.toFixed(2)} kg`, m.se / ERROR[1]);
  }
  function put(v) { now = [clamp(v[0], ...HALF), clamp(v[1], ...ERROR)]; draw(); }
  for (const s of [range, error]) s.addEventListener("input", () => put([Number(range.value) / 2, Number(error.value)]));
  arrows(canvas, (dx, dy) => put([now[0] + 0.5 * dx, now[1] + 0.1 * dy]));
  tour(stage, [[10, 1], [3, 1], [10, 1], [10, 2.8]], {
    now: () => [...now], put,
    where() {  // under the band, where there are no points
      const x = 10 + 0.5 * now[0];
      return { x: plot.px(x), y: plot.py(shown.at(x) - 2.6 * now[1]), above: false };
    },
  });
  draw();
  redrawOn(canvas, draw);
}
