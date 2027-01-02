// Two x-variables and one y. A line through the center turns, and the scores t are the places of the observations along it.
// PCA takes the line on which the scores vary most, and least squares the one on which they follow y best. PLS takes the
// largest covariance: the product of the two, which gives up a little of each. Below, the curves of the three appear as
// the reader turns the line.

import { arrows, clampAngle, measure, meter, t, written } from "./parts.js";
import { autoplay } from "./play.js";
import { clamp, drag, frame, redrawOn } from "./plot.js";
import { autoscale, dot, size, spread } from "./matrix.js";

/** Thirty observations of x1, x2 and y: the correlations are 0.6 (x1 and x2), 0.8 (x1 and y) and 0.2 (x2 and y). */
const RAW = [[-1.66,-2.68,-0.55],[0.31,-0.27,0.3],[1.4,0.29,0.88],[-2.63,-0.7,-2.62],[0.09,-0.52,-0.28],[0.17,0.46,-0.1],[-0.84,-0.45,-0.69],[-1.29,0.01,-1.58],[0.02,0.45,0.9],[0.08,-0.17,0.68],[0.55,-0.05,1.06],[-0.56,-0.11,-0.17],[2.02,1.53,1.03],[1.14,0.62,1.33],[0.22,-0.82,0.52],[-0.08,1.14,-0.07],[-0.27,0.83,-0.66],[0.58,0.68,0.68],[0.04,-0.63,0.39],[1.76,1.17,1.67],[1.12,0.43,0.49],[-0.69,-1.92,-0.53],[-0.66,0.73,-2.06],[0.26,0.36,-0.18],[-1.32,-1.43,-0.66],[0.67,1.39,0.21],[0.16,-1.37,1.53],[-0.69,0.39,-0.22],[-0.38,-0.66,-0.58],[0.48,1.3,-0.72]];
export const DATA = autoscale(RAW).x;
const Y = DATA.map((r) => r[2]);
/** The scores on the line at this angle [degrees from the x1-axis], their spread, their correlation with y, and the product. */
export function at(angle) {
  const a = (angle * Math.PI) / 180, w = [Math.cos(a), Math.sin(a)], scores = DATA.map((r) => r[0] * w[0] + r[1] * w[1]);
  const sd = spread(scores), r = dot(scores, Y) / (29 * sd);  // y has a standard deviation of 1
  return { w, scores, sd, r, covariance: sd * Math.abs(r) };
}
const CURVES = ["sd", "r", "covariance"].map((key) => Array.from({ length: 181 }, (_, i) => Math.abs(at(i - 90)[key])));
/** The angle where each of the three is largest. */
export const PEAKS = CURVES.map((c) => c.indexOf(Math.max(...c)) - 90);
const MOST = CURVES.map((c) => Math.max(...c)), LONG = 2.75, KEYS = ["accent", "third", "fourth"];

export default function (stage) {
  const choice = (i, name) => `<button type="button" class="choice" data-peak="${i}"${i ? ` style="--accent: var(--${KEYS[i]})"` : ""}>${name}</button>`;
  stage.innerHTML = `<div class="pid-tool__buttons">${choice(0, t("PCA: most spread"))}${choice(2, t("PLS: most covariance"))}${choice(1, t("Least squares: most correlation"))}</div>
    <div class="pid-tool__grid">
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas class="space" data-main tabindex="0" role="application" style="aspect-ratio: 1" aria-label="${t("Thirty observations of two x-variables, colored by y, with a line through the center. The arrow keys turn the line.")}"></canvas>
        <p class="pid-tool__axis">x₁</p></div>
      <div class="pid-tool__side">
        <canvas class="inner" role="img" style="aspect-ratio: 1.45" aria-label="${t("y against the scores t₁")}"></canvas>
        <p class="pid-tool__axis">${t("Scores t₁ on this line")}</p>
        ${meter("accent", t("Spread of the scores"), t("their standard deviation"))}
        ${meter("third", t("Correlation with y"), t("how closely y follows the scores"))}
        ${meter("fourth", t("Covariance with y"), '<span class="product"></span>')}
        <button type="button" class="pid-tool__play"></button>
      </div>
      <div class="pid-tool__below"><p>${t("{0}, {1} and {2}, each as a fraction of its largest value", ...[t("Spread"), t("correlation"), t("covariance")].map((n, i) => `<b style="color: var(--${KEYS[i]})">${n}</b>`))}</p>
        <canvas class="curves" role="img" aria-label="${t("The spread, the correlation and the covariance against the angle of the line")}"></canvas>
        <p class="pid-tool__axis">${t("Angle of the line with the x₁-axis [degrees]")}</p></div>
    </div>
    <p class="pid-tool__hint">${t("Drag the line to turn it. The stronger the color of a point, the higher its y. The curves appear where the line has been.")}</p>`;
  const find = (s) => stage.querySelector(s), space = find(".space"), inner = find(".inner"), curves = find(".curves"), seen = new Set();
  let angle = -88, plot, moving = 0;

  function draw() {
    const { w, scores, sd, r, covariance } = at(angle), ticks = [-2, 0, 2].map((v) => [v, written(v, 0)]), low = Math.min(...Y), high = Math.max(...Y);
    plot = frame(space, { x: [-3, 3], y: [-3, 3], xTicks: ticks, yTicks: ticks });
    const { c, ctx } = plot, [blue, green, violet, pink] = ["accent", "third", "fourth", "mean"].map((k) => getComputedStyle(space).getPropertyValue(`--${k}`).trim());
    const ink = (y) => `color-mix(in srgb, ${pink} ${Math.round(12 + (88 * (y - low)) / (high - low))}%, ${c.card})`;
    const dots = (p, points) => points.forEach(([a, b], i) => { p.dot(a, b, pink, 6); p.dot(a, b, ink(Y[i]), 5); });
    DATA.forEach((row, i) => plot.line([[row[0], row[1]], [scores[i] * w[0], scores[i] * w[1]]], c.line, 1.25));
    plot.line([[-LONG * w[0], -LONG * w[1]], [LONG * w[0], LONG * w[1]]], c.fg, 3);
    for (const s of scores) plot.dot(s * w[0], s * w[1], c.fg, 2.5);
    dots(plot, DATA);
    for (const s of [-1, 1]) plot.ring(s * LONG * w[0], s * LONG * w[1], c.fg, 8);
    plot.text(-3, 3, "x₂", c.fg, "left", [8, 14]);

    const chart = frame(inner, { x: [-3, 3], y: [-2.9, 2.9], xTicks: ticks, yTicks: ticks });
    chart.area([[-sd, -2.9], [sd, -2.9], [sd, 2.9], [-sd, 2.9]], c.soft);
    chart.line([[-3, -3 * (r / sd)], [3, 3 * (r / sd)]].map(([a, b]) => [a, b]), green, 2);
    dots(chart, scores.map((s, i) => [s, Y[i]]));
    chart.text(-3, 2.9, "y", c.fg, "left", [8, 14]);

    seen.add(Math.round(angle));
    const flat = frame(curves, { x: [-90, 90], y: [0, 1.12], xTicks: [-90, -45, 0, 45, 90].map((v) => [v, written(v, 0)]), yTicks: [0, 0.5, 1] });
    CURVES.forEach((curve, i) => {
      const color = [blue, green, violet][i];
      let run = [];
      for (let k = -90; k <= 91; k++) {
        if (k <= 90 && seen.has(k)) { run.push([k, curve[k + 90] / MOST[i]]); continue; }
        if (run.length > 1) flat.line(run, color, 2.5);
        run = [];
      }
      if (seen.has(PEAKS[i])) flat.dot(PEAKS[i], 1, color, 5);
    });
    flat.line([[angle, 0], [angle, 1.12]], c.fg, 1.5, [4, 4]);

    measure(stage, "accent", sd.toFixed(3), sd / MOST[0]);
    measure(stage, "third", written(r, 3), Math.abs(r) / MOST[1]);
    measure(stage, "fourth", written(Math.sign(r) * covariance, 2), covariance / MOST[2]);
    find(".product").textContent = t("their product: {0} × {1}", sd.toFixed(3), written(r, 3));
    for (const b of stage.querySelectorAll("[data-peak]")) b.setAttribute("aria-pressed", Math.round(angle) === PEAKS[b.dataset.peak]);
  }
  /** Turn to an angle; all angles on the way count as seen. */
  function put(to) {
    const from = Math.round(angle), step = Math.sign(Math.round(to) - from);
    if (Math.abs(to - angle) < 60) for (let k = from; step && k !== Math.round(to); k += step) seen.add(k);
    angle = to;
    draw();
  }
  function turn(to, ms = 900) {
    cancelAnimationFrame(moving);
    const from = angle, began = performance.now();
    (function go(now) { const f = clamp((now - began) / ms, 0, 1), s = f * f * (3 - 2 * f); put(f < 1 ? from + s * (to - from) : to); if (f < 1) moving = requestAnimationFrame(go); })(began);
  }
  for (const b of stage.querySelectorAll("[data-peak]")) b.addEventListener("click", () => turn(PEAKS[b.dataset.peak]));
  const spot = (px, py) => [plot.ix(px), plot.iy(py)];
  drag(space, {  // the line anywhere but near its center, where a drag would throw it around
    grab(px, py) { const [x, y] = spot(px, py), w = at(angle).w, off = Math.abs(x * w[1] - y * w[0]); return off < 0.45 && size([x, y]) > 0.8 && size([x, y]) < 3.3 ? "line" : null; },
    move: (_, px, py) => { const [x, y] = spot(px, py); cancelAnimationFrame(moving); if (size([x, y]) > 0.3) put(clampAngle((Math.atan2(y, x) * 180) / Math.PI)); },
  });
  arrows(space, (dx, dy) => { cancelAnimationFrame(moving); put(clampAngle(Math.round(angle) + 2 * (dy || -dx))); });

  // By itself: a slow turn over all angles, and then to the three places.
  const SCRIPT = [[3400, () => turn(-90, 700)], [800, () => turn(90, 5200)], [5600, () => turn(PEAKS[0])], [3600, () => turn(PEAKS[1], 1200)], [3900, () => turn(PEAKS[2])]];
  let time = 0, stop = 1;
  autoplay(stage, {
    begin() { time = 0; stop = 1; turn(90, 5200); },
    step(ms) {
      time += ms;
      const next = (stop + 1) % SCRIPT.length, wait = [800, 5600, 3600, 3900, 3800][stop];
      if (time > wait) { time = 0; stop = next; SCRIPT[stop][1](); }
      const { w } = at(angle);
      return { x: plot.px(LONG * w[0]), y: plot.py(LONG * w[1]), above: w[1] < 0.35 };
    },
    end: () => cancelAnimationFrame(moving),
  });
  draw();
  redrawOn(space, draw); redrawOn(inner, draw); redrawOn(curves, draw);
}
