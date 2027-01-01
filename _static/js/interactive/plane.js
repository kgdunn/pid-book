// Correlated predictors: the points lie almost on a line, so planes with very different slopes fit them nearly as
// well, and a plane can rock about that line. On the left the points and the plane; on the right the two slopes of
// the plane, on the contours of the sum of squares. The joint 95% region is one of those contours. The slider
// changes the correlation alone: the spread of each variable, the best slopes and the errors stay as they are, and
// at -0.97 the data are the book's six rows. By itself the tool rocks the plane along the long axis of the region.

import { arrows, glide, measure, meter, result, slider, written } from "./parts.js";
import { tour } from "./play.js";
import { clamp, drag, frame, redrawOn, sum, turnable } from "./plot.js";

const dot = (p, q) => sum(p.map((v, i) => v * q[i])), centred = (v) => v.map((a) => a - sum(v) / v.length);
const X1 = centred([1, 3, 4, 7, 9, 9]), X2 = centred([9, 9, 6, 3, 1, 2]), Y = centred([3, 5, 6, 8, 7, 10]);
const S1 = Math.sqrt(dot(X1, X1)), S2 = Math.sqrt(dot(X2, X2));
export const R = dot(X1, X2) / (S1 * S2);  // -0.972, in the book's data
const ALONG = X1.map((v) => v / S1), ACROSS = X2.map((v, i) => (v / S2 - R * ALONG[i]) / Math.sqrt(1 - R * R));  // at right angles, length 1
const T95 = 3.18245, F95 = 9.55209;  // of the t distribution with 3 degrees of freedom, and the F with 2 and 3

const solve = (x1, x2, y) => {
  const a = dot(x1, x1), b = dot(x1, x2), d = dot(x2, x2), det = a * d - b * b, p = dot(x1, y), q = dot(x2, y);
  return { a, b, d, det, best: [(d * p - b * q) / det, (a * q - b * p) / det] };
};
const BEST = solve(X1, X2, Y).best, ERRORS = Y.map((v, i) => v - BEST[0] * X1[i] - BEST[1] * X2[i]);

// The data at correlation r, the fit, both separate intervals (half-widths), and the edge of the joint region.
export function calculate(r = R) {
  const x1 = X1, x2 = ALONG.map((v, i) => S2 * (r * v + Math.sqrt(1 - r * r) * ACROSS[i]));
  const y = x1.map((v, i) => BEST[0] * v + BEST[1] * x2[i] + ERRORS[i]), m = solve(x1, x2, y);
  const ss = ([p, q]) => sum(y.map((v, i) => (v - p * x1[i] - q * x2[i]) ** 2)), lowest = ss(m.best), s2 = lowest / 3;
  const se = [Math.sqrt((s2 * m.d) / m.det), Math.sqrt((s2 * m.a) / m.det)];
  return { x1, x2, y, ...m, ss, lowest, se, half: se.map((v) => T95 * v), region: lowest + 2 * s2 * F95, inflation: 1 / (1 - r * r) };
}

export const PAIRS = { A: [0, 1], B: [4, 3] };
const SIDE = 6, TALL = 8, RANGE = { x: [-3.6, 5.4], y: [-4.2, 4.8] }, LEVELS = [12, 60, 110, 180, 280];

export default function (stage) {
  stage.style = "--ss: var(--ochre)";
  stage.innerHTML = `<div class="pid-tool__pair">
      <div><canvas class="space" tabindex="0" role="application" aria-label="Six points and a plane in three dimensions. The arrow keys turn the view." style="touch-action: pan-y pinch-zoom; cursor: grab"></canvas>
        <p class="pid-tool__key"><span class="plain">The plane, and the points’ shadow on the floor</span></p></div>
      <div><div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">Touch or click to take over</p>
        <canvas class="slopes" data-main tabindex="0" role="application" aria-label="The two slopes of the plane, on contours of the sum of squares, with the joint region and the separate intervals. The arrow keys change the slopes."></canvas></div>
        <p class="pid-tool__key"><span class="solid" style="--fg: var(--accent)">joint region</span> <span class="dashed" style="--fg: var(--ochre)">separate intervals</span></p></div>
    </div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${meter("ss", "Sum of squares of this plane", "√ scale; the mark is the edge of the joint region")}
        ${result("inflation", "Variance of each slope", "times what it is without correlation: 1 / (1 − r²)")}
      </div>
      <div class="pid-tool__side">
        ${slider("plane-r", "Correlation of x₁ and x₂", { min: -0.98, max: 0.98, step: 0.01, value: -0.97 })}
        <div class="pid-tool__buttons"><button type="button" data-pair="best">Best plane</button>${Object.keys(PAIRS).map((p) => `<button type="button" data-pair="${p}">Pair ${p}</button>`).join("")}
          <button type="button" class="pid-tool__play"></button></div>
        <p class="pid-tool__hint">Drag the left plot to turn it, and the round point on the right to tilt the plane. At −0.97 these are the six rows of the text.</p>
      </div>
    </div>`;
  const [space, slopes] = ["canvas.space", "canvas.slopes"].map((s) => stage.querySelector(s)), correlation = stage.querySelector("#plane-r");
  let r = R, pair = [...BEST], view = [-0.62, 0.42], stop = () => {}, right, m;

  function drawSpace() {
    const { c, ctx, w, h } = frame(space, { x: [0, 1], y: [0, 1] }), size = Math.min(w, h) * 0.5, [turn, tilt] = view;
    const at = (x1, y, x2) => {  // from the three variables to the screen
      const p = x1 / SIDE, q = x2 / SIDE, up = y / TALL, deep = p * Math.sin(turn) + q * Math.cos(turn);
      return [w / 2 + size * 0.64 * (p * Math.cos(turn) - q * Math.sin(turn)), h * 0.47 - size * (0.72 * up * Math.cos(tilt) - 0.64 * deep * Math.sin(tilt))];
    };
    const path = (points) => { ctx.beginPath(); points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); };
    const stroke = (points, colour, width) => { path(points); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); };
    const shade = (points, colour, alpha) => { path(points); ctx.closePath(); ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.fill(); ctx.globalAlpha = 1; };
    const disc = ([x, y], radius, fill, edge) => { ctx.beginPath(); ctx.arc(x, y, radius, 0, 2 * Math.PI); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke(); };
    const corners = [[-SIDE, -SIDE], [SIDE, -SIDE], [SIDE, SIDE], [-SIDE, SIDE]], height = (p, q) => pair[0] * p + pair[1] * q;
    ctx.clearRect(0, 0, w, h);

    const floor = corners.map(([p, q]) => at(p, -TALL, q));
    shade(floor, c.muted, 0.12);
    for (const k of [-SIDE, 0, SIDE]) { stroke([at(k, -TALL, -SIDE), at(k, -TALL, SIDE)], c.line, 1); stroke([at(-SIDE, -TALL, k), at(SIDE, -TALL, k)], c.line, 1); }
    stroke([at(-SIDE, -TALL, -SIDE), at(-SIDE, TALL, -SIDE)], c.line, 1.5);
    ctx.fillStyle = c.muted; ctx.textAlign = "center";
    ctx.fillText("x₁", ...at(0, -TALL, SIDE * 1.2)); ctx.fillText("x₂", ...at(SIDE * 1.2, -TALL, 0)); ctx.fillText("y", ...at(-SIDE, TALL * 1.1, -SIDE));
    m.x1.forEach((v, i) => { ctx.globalAlpha = 0.45; disc(at(v, -TALL, m.x2[i]), 3, c.muted, c.muted); ctx.globalAlpha = 1; });

    let sheet = corners;  // the plane, cut off where it leaves the box
    for (const sign of [1, -1]) sheet = sheet.flatMap((p, i) => {
      const next = sheet[(i + 1) % sheet.length], [a, b] = [p, next].map((s) => TALL - sign * height(...s)), cut = a / (a - b);
      return [...(a >= 0 ? [p] : []), ...(a >= 0 !== b >= 0 ? [[p[0] + cut * (next[0] - p[0]), p[1] + cut * (next[1] - p[1])]] : [])];
    });
    if (sheet.length > 2) { const edge = sheet.map(([p, q]) => at(p, height(p, q), q)); shade(edge, c.accent, 0.3); stroke([...edge, edge[0]], c.accent, 1.75); }
    m.x1.forEach((v, i) => {  // filled above the plane and open below it, as in the book's drawing
      const on = height(v, m.x2[i]), place = at(v, m.y[i], m.x2[i]);
      stroke([at(v, clamp(on, -TALL, TALL), m.x2[i]), place], c.ochre, 3);
      disc(place, 5, m.y[i] >= on ? c.fg : c.card, c.fg);
    });
  }

  function drawSlopes() {
    right = frame(slopes, { ...RANGE, xTicks: [-2, 0, 2, 4], yTicks: [-4, -2, 0, 2, 4] });
    const { c, ctx, px, py } = right, [p0, q0] = m.best;
    const ring = (level) => Array.from({ length: 121 }, (_, i) => {  // the ellipse SS = level
      const k = Math.sqrt(level - m.lowest), t = (i * Math.PI) / 60, q = k * Math.sin(t) * Math.sqrt(m.a / m.det);
      return [p0 + (k * Math.cos(t)) / Math.sqrt(m.a) - (m.b / m.a) * q, q0 + q];
    });
    ctx.save();
    ctx.beginPath(); ctx.rect(px(RANGE.x[0]), py(RANGE.y[1]), px(RANGE.x[1]) - px(RANGE.x[0]), py(RANGE.y[0]) - py(RANGE.y[1])); ctx.clip();
    for (const level of [...LEVELS].reverse()) { ctx.globalAlpha = 0.12; right.area(ring(level), c.accent); ctx.globalAlpha = 0.45; right.line(ring(level), c.accent, 1); }
    ctx.globalAlpha = 0.25; right.area(ring(m.region), c.accent);
    ctx.globalAlpha = 1; right.line(ring(m.region), c.accent, 3);
    const [a, b] = m.half;
    right.line([[p0 - a, q0 - b], [p0 + a, q0 - b], [p0 + a, q0 + b], [p0 - a, q0 + b], [p0 - a, q0 - b]], c.ochre, 2, [7, 5]);
    ctx.restore();
    right.text(RANGE.x[1], RANGE.y[0], "slope b₁", c.fg, "right", [-4, -6]);
    right.text(RANGE.x[0], RANGE.y[1], "slope b₂", c.fg, "left", [6, 12]);
    right.dot(p0, q0, c.fg, 3.5);
    for (const [name, p] of Object.entries(PAIRS)) { right.dot(...p, c.fg, 4.5); right.text(...p, name, c.fg, "left", [8, 4]); }
    right.ring(...pair, c.ochre, 9);
  }

  function draw() {
    m = calculate(r);
    drawSpace();
    drawSlopes();
    const root = (v) => Math.sqrt(v / 250), is = (p) => p.every((v, i) => Math.abs(v - pair[i]) < 1e-9);
    measure(stage, "ss", m.ss(pair).toFixed(2), root(m.ss(pair)), root(m.region));
    stage.querySelector(".inflation").textContent = `× ${m.inflation.toFixed(1)}`;
    stage.querySelector('[for="plane-r"]').textContent = written(r);
    for (const b of stage.querySelectorAll("[data-pair]")) b.setAttribute("aria-pressed", is(PAIRS[b.dataset.pair] ?? m.best));
  }
  function put(v) { pair = [clamp(v[0], RANGE.x[0] + 0.2, RANGE.x[1] - 0.2), clamp(v[1], RANGE.y[0] + 0.2, RANGE.y[1] - 0.2)]; draw(); }
  const spin = (dx, dy) => { view = [view[0] + dx, clamp(view[1] + dy, 0.08, 1.3)]; draw(); };

  for (const b of stage.querySelectorAll("[data-pair]")) b.addEventListener("click", () => { stop(); stop = glide([...pair], [...(PAIRS[b.dataset.pair] ?? m.best)], put); });
  correlation.addEventListener("input", () => { r = Math.abs(correlation.value - R) < 0.006 ? R : Number(correlation.value); draw(); });
  turnable(space, { by: (dx, dy) => spin(-0.011 * dx, 0.009 * dy) });
  arrows(space, (dx, dy) => spin(-0.1 * dx, 0.08 * dy));
  drag(slopes, {
    grab: (x, y) => (Math.hypot(x - right.px(pair[0]), y - right.py(pair[1])) < 26 ? "pair" : null),
    move: (_, x, y) => { play.stop(); stop(); put([right.ix(x), right.iy(y)]); },
    tap: (x, y) => { stop(); stop = glide([...pair], [right.ix(x), right.iy(y)], put); },
  });
  arrows(slopes, (dx, dy) => { stop(); put([pair[0] + 0.25 * dx, pair[1] + 0.25 * dy]); });
  draw();
  const play = tour(stage, [BEST, [3.5, 2.6], BEST, [-1.3, -1.75]], {
    now: () => (stop(), [...pair]), put, move: 2600, hold: 1500,
    where: () => ({ x: right.px(pair[0]), y: right.py(pair[1]), above: false }),
  });
  redrawOn(space, draw);
  redrawOn(slopes, draw);
}
