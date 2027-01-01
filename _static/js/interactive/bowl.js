// Every line is one point on the bowl of the least squares objective function. On the left the line with its
// errors as squares, whose total area is the sum of squares; on the right the bowl from above, as contours
// over the intercept and the slope. The bowl is a long tilted valley, which is why b0 and b1 are correlated;
// measured from the mean of x, it stands upright. By itself the tool halves the slope (up the side of the
// valley), then raises the intercept as well (down to its floor), and does the same with a steeper line. It
// goes round the lowest point, which it leaves to the reader.

import { arrows, between, glide, measure, meter } from "./parts.js";
import { tour } from "./play.js";
import { clamp, drag, frame, mean, redrawOn, sum } from "./plot.js";

export const X = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
export const Y = [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68];

// The sum of squares of y = a + b (x - centre), and the bowl around its lowest point:
// SS = lowest + n da² + 2 cross da db + square db².
export function calculate(a, b, centre = 0) {
  const x = X.map((v) => v - centre), n = x.length, cross = sum(x), square = sum(x.map((v) => v * v));
  const det = n * square - cross ** 2, sy = sum(Y), sxy = sum(x.map((v, i) => v * Y[i]));
  const best = [(square * sy - cross * sxy) / det, (n * sxy - cross * sy) / det];
  const of = (p, q) => sum(x.map((v, i) => (Y[i] - p - q * v) ** 2)), lowest = of(...best);
  return { n, cross, det, best, lowest, ss: of(a, b), r: -cross / Math.sqrt(n * square) };  // r: between the two estimates
}

const LEFT = { x: [2, 16], y: [2, 14] }, ENDS = [4, 14], MEAN = mean(X), RIGHT = { y: [-0.35, 1.35] };
const LEVELS = [15, 18, 25, 40, 60, 90, 130, 180, 250, 340];
const span = (centre) => between([-5.5, 11.5], [2.5, 12.5], centre / MEAN);  // the range of the intercept

export default function (stage) {
  stage.style = "--ss: var(--ochre)";
  stage.innerHTML = `<div class="pid-tool__pair">
      <div><div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">Touch or click to take over</p>
        <canvas class="line" tabindex="0" role="application" aria-label="Scatter plot of 11 points with a line and its errors drawn as squares. The arrow keys up and down raise and lower the line, left and right turn it."></canvas></div>
        <p class="pid-tool__key"><span class="plain">A line, with each error as a square</span></p></div>
      <div><canvas class="bowl" role="img" aria-label="Contours of the sum of squares over the intercept and the slope, with the present line as a point."></canvas>
        <p class="pid-tool__key"><span class="plain">The same line on the bowl, seen from above</span></p></div>
    </div>
    <div class="pid-tool__under">
      ${meter("ss", "Sum of squares", "total area of the squares; the mark is the lowest possible")}
      <div><div class="pid-tool__buttons"><button type="button" class="best">Least squares line</button>
        <button type="button" class="centre" aria-pressed="false">Measure x from its mean</button><button type="button" class="pid-tool__play"></button></div>
      <p class="pid-tool__hint">Drag either round handle of the line, or the point on the bowl. Darker contours are lower.</p></div>
    </div>`;
  const [left, right] = ["canvas.line", "canvas.bowl"].map((s) => stage.querySelector(s)), centreButton = stage.querySelector(".centre");
  let ends = [4, 6.5], centre = 0, stop = () => {}, turning = () => {}, trail = [], a, b;  // ends: the line's y at x = 4 and 14
  const slope = () => (ends[1] - ends[0]) / (ENDS[1] - ENDS[0]), intercept = () => ends[0] + slope() * (centre - ENDS[0]);

  function drawLine() {
    a = frame(left, { ...LEFT, xTicks: [4, 6, 8, 10, 12, 14].map((v) => [v, Math.round(v - centre)]), yTicks: [4, 6, 8, 10, 12], xLabel: centre ? "x − mean" : "x", yLabel: "y" });
    const { c, ctx, px, py } = a, at = (v) => ends[0] + slope() * (v - ENDS[0]);
    ctx.save();
    ctx.beginPath(); ctx.rect(px(LEFT.x[0]), 0, px(LEFT.x[1]) - px(LEFT.x[0]), py(LEFT.y[0])); ctx.clip();
    X.forEach((v, i) => {  // a true square on the screen, on the side away from the line
      const side = py(at(v)) - py(Y[i]), size = Math.abs(side), toRight = side < 0 === slope() > 0;
      ctx.globalAlpha = 0.25; ctx.fillStyle = c.ochre;
      ctx.fillRect(px(v) - (toRight ? 0 : size), Math.min(py(Y[i]), py(at(v))), size, size);
      ctx.globalAlpha = 0.8; ctx.strokeStyle = c.ochre; ctx.lineWidth = 1;
      ctx.strokeRect(px(v) - (toRight ? 0 : size), Math.min(py(Y[i]), py(at(v))), size, size);
    });
    ctx.restore();
    a.line(LEFT.x.map((v) => [v, at(v)]), c.accent, 2.5);
    X.forEach((v, i) => a.dot(v, Y[i], c.fg, 4));
    ENDS.forEach((v, k) => a.ring(v, ends[k], c.accent, 8));
  }

  function drawBowl(m) {
    const x = span(centre);
    b = frame(right, { x, y: RIGHT.y, xTicks: [-4, -2, 0, 2, 4, 6, 8, 10, 12].filter((v) => v > x[0] + 0.5 && v < x[1] - 0.5), yTicks: [0, 0.5, 1] });
    const { c, ctx, px, py } = b;
    ctx.save();
    ctx.beginPath(); ctx.rect(px(x[0]), py(RIGHT.y[1]), px(x[1]) - px(x[0]), py(RIGHT.y[0]) - py(RIGHT.y[1])); ctx.clip();
    const ring = (level) => {  // the ellipse SS = level, from the circle that the square root of the bowl stretches
      const r = Math.sqrt(level - m.lowest), p = [];
      for (let t = 0; t <= 2 * Math.PI + 0.01; t += Math.PI / 60) {
        const db = r * Math.sin(t) * Math.sqrt(m.n / m.det), da = (r * Math.cos(t)) / Math.sqrt(m.n) - (m.cross / m.n) * db;
        p.push([m.best[0] + da, m.best[1] + db]);
      }
      return p;
    };
    for (const level of [...LEVELS].reverse()) { ctx.globalAlpha = 0.13; b.area(ring(level), c.accent); ctx.globalAlpha = 0.55; b.line(ring(level), c.accent, 1); }
    ctx.globalAlpha = 1;
    b.dot(...m.best, c.accent, 3);
    if (trail.length > 1) { ctx.globalAlpha = 0.6; b.line(trail, c.ochre, 1.5); ctx.globalAlpha = 1; }
    ctx.restore();
    b.text(x[1], RIGHT.y[0], centre ? "y at the mean of x" : "intercept, b₀", c.fg, "right", [-4, -6]);
    b.text(x[0], RIGHT.y[1], "slope, b₁", c.fg, "left", [6, 12]);
    const at = [clamp(intercept(), ...x), clamp(slope(), ...RIGHT.y)];
    b.ring(...at, c.ochre, 8);
    ctx.beginPath(); ctx.arc(px(at[0]), py(at[1]), 3, 0, 2 * Math.PI); ctx.fillStyle = c.ochre; ctx.fill();
  }

  function draw() {
    const m = calculate(intercept(), slope(), centre);
    drawLine();
    drawBowl(m);
    measure(stage, "ss", m.ss.toFixed(2), Math.sqrt(m.ss / 200), Math.sqrt(m.lowest / 200));
  }
  function put(v) {
    ends = v.map((e) => clamp(e, LEFT.y[0] + 0.3, LEFT.y[1] - 0.3));
    trail = [...trail.slice(-150), [intercept(), slope()]];
    draw();
  }
  function shift([v]) { centre = v; trail = []; draw(); }

  centreButton.addEventListener("click", () => {
    const on = centreButton.getAttribute("aria-pressed") !== "true";
    centreButton.setAttribute("aria-pressed", on);
    turning();
    turning = glide([centre], [on ? MEAN : 0], shift);
  });
  stage.querySelector(".best").addEventListener("click", () => {
    const { best } = calculate(0, 0);
    stop();
    stop = glide([...ends], ENDS.map((v) => best[0] + best[1] * v), put);
  });
  const taken = () => { play.stop(); stop(); };
  drag(left, {
    grab: (x, y) => { const k = ENDS.findIndex((v, i) => Math.hypot(x - a.px(v), y - a.py(ends[i])) < 26); return k < 0 ? null : k; },
    move: (k, x, y) => { taken(); put(ends.map((e, i) => (i === k ? a.iy(y) : e))); },
  });
  drag(right, {
    grab: (x, y) => (Math.hypot(x - b.px(intercept()), y - b.py(slope())) < 26 ? "line" : null),
    move: (_, x, y) => { taken(); const p = b.ix(x), q = b.iy(y); put(ENDS.map((v) => p + q * (v - centre))); },
  });
  arrows(left, (dx, dy) => { stop(); put([ends[0] + 0.1 * (dy - dx), ends[1] + 0.1 * (dy + dx)]); });
  const play = tour(stage, [[4, 6.5], [6.25, 8.75], [6, 13.5], [3.75, 11.25]], {  // slopes of 0.25 and 0.75, intercepts of 3, 5.25 and 0.75
    now: () => (stop(), (trail = []), [...ends]), put, move: 2600,
    where: () => ({ x: a.px(ENDS[1]), y: a.py(Math.min(ends[1], 7.2)), above: false }),  // below the points
  });
  draw();
  redrawOn(left, draw);
  redrawOn(right, draw);
}
