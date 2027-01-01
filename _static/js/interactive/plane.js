// Correlated predictors: the plane is unstable. Each step is the same experiment again, with new errors in y at the
// same six settings of x1 and x2, and so a new plane. On the left the plane tumbles from one to the next; on the right
// its two slopes draw their path. The slider changes the correlation alone: the spread of x1 and of x2, the true slopes
// and the errors stay as they are, so the path that is there already stretches or shrinks with it. At -0.97 the settings
// are the book's six rows. By itself the tool goes from strongly correlated to uncorrelated and back. After that, a
// move of the slider sets off some more experiments, and then the plane rests.

import { arrows, between, measure, meter, slider, written } from "./parts.js";
import { autoplay } from "./play.js";
import { clamp, frame, normal, redrawOn, seeded, sum, turnable } from "./plot.js";

const dot = (p, q) => sum(p.map((v, i) => v * q[i])), centred = (v) => v.map((a) => a - sum(v) / v.length);
const X1 = centred([1, 3, 4, 7, 9, 9]), X2 = centred([9, 9, 6, 3, 1, 2]), Y = centred([3, 5, 6, 8, 7, 10]);
const S1 = Math.sqrt(dot(X1, X1)), S2 = Math.sqrt(dot(X2, X2));
export const R = dot(X1, X2) / (S1 * S2);  // -0.972, in the book's data
const ALONG = X1.map((v) => v / S1), ACROSS = X2.map((v, i) => (v / S2 - R * ALONG[i]) / Math.sqrt(1 - R * R));  // at right angles, length 1

const solve = (x1, x2, y) => {
  const a = dot(x1, x1), b = dot(x1, x2), d = dot(x2, x2), det = a * d - b * b, p = dot(x1, y), q = dot(x2, y);
  return [(d * p - b * q) / det, (a * q - b * p) / det];
};
export const TRUE = solve(X1, X2, Y);  // the slopes of the text, which the experiments here take for the truth
const ERRORS = Y.map((v, i) => v - TRUE[0] * X1[i] - TRUE[1] * X2[i]);
export const S2E = dot(ERRORS, ERRORS) / 3;  // the variance of the errors, from the text

/** The six settings at correlation r. */
export const settings = (r) => [X1, ALONG.map((v, i) => S2 * (r * v + Math.sqrt(1 - r * r) * ACROSS[i]))];
/** One experiment with these errors: its y values, and its plane: the height in the middle, and both slopes. */
export function experiment([x1, x2], errors) {
  const y = errors.map((e, i) => TRUE[0] * x1[i] + TRUE[1] * x2[i] + e);
  return { y, level: sum(y) / y.length, slopes: solve(x1, x2, y) };
}
/** The variance of b1, from the rounded numbers that the tool prints, so that a reader can repeat it. */
export function shown(r) {
  const size = Number(Math.abs(r).toFixed(4)), s2 = Number(S2E.toFixed(2)), ss = Number(dot(X1, X1).toFixed(1));
  return { size, s2, ss, variance: ((1 / (1 - size * size)) * s2) / ss };
}
export function errors(uniform) { return X1.map(() => Math.sqrt(S2E) * normal(uniform)); }

const SIDE = 6, FLOOR = [5, 6.8], TALL = 10, RANGE = { x: [-1.9, 4.1], y: [-2.6, 3.4] }, STEP = 650, KEPT = 40, GHOSTS = 6;

export default function (stage) {
  stage.style = "--variance: var(--ochre)";
  stage.innerHTML = `<div class="pid-tool__pair">
      <div><canvas class="space" data-main tabindex="0" role="application" aria-label="Six points and the plane through them in three dimensions. The plane changes with each new experiment, and more so if x1 and x2 are correlated. The arrow keys turn the view." style="touch-action: pan-y pinch-zoom; cursor: grab"></canvas>
        <p class="pid-tool__key"><span class="plain">The plane of each new experiment, and the settings of x₁ and x₂ on the floor</span></p></div>
      <div><div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">Touch or click to take over</p>
        <canvas class="slopes" role="img" aria-label="The path of the two slopes, from one experiment to the next. It is long and narrow if x1 and x2 are correlated, and short if they are not."></canvas></div>
        <p class="pid-tool__key"><span class="plain">The path of its two slopes</span></p></div>
    </div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${slider("plane-r", "Correlation of x₁ and x₂", { min: 0, max: 0.98, step: 0.01, value: 0.97 })}
        <div class="pid-tool__buttons"><button type="button" data-times="1">Repeat once</button><button type="button" data-times="20">20 times</button>
          <button type="button" class="pid-tool__play"></button></div>
      </div>
      <div class="pid-tool__side">
        ${meter("variance", "Variance of b₁", '1 / (1 − r²) × S<sub>E</sub>² / Σx₁²<br><span class="sum"></span>')}
        <p class="pid-tool__equation"></p>
        <p class="pid-tool__hint">The mark on the bar is the variance without correlation. At −0.97 the settings are the six rows of the text. Drag the left plot to turn it.</p>
      </div>
    </div>`;
  const [space, slopes] = ["canvas.space", "canvas.slopes"].map((s) => stage.querySelector(s)), correlation = stage.querySelector("#plane-r");
  const uniform = seeded(11);
  let r = R, view = [-0.62, 0.42], past = [...Array.from({ length: 9 }, () => errors(uniform)), ERRORS], now = ERRORS, next = errors(uniform), time = 0, x = settings(r), left = 0, request = 0, last = 0;

  function drawSpace() {
    const { c, ctx, w, h } = frame(space, { x: [0, 1], y: [0, 1] }), size = Math.min(w, h) * 0.5, [turn, tilt] = view, [x1, x2] = x;
    const at = (a, y, b) => {  // from the three variables to the screen
      const p = a / SIDE, q = b / SIDE, up = y / TALL, deep = p * Math.sin(turn) + q * Math.cos(turn);
      return [w / 2 + size * 0.64 * (p * Math.cos(turn) - q * Math.sin(turn)), h * 0.47 - size * (0.72 * up * Math.cos(tilt) - 0.64 * deep * Math.sin(tilt))];
    };
    const path = (points) => { ctx.beginPath(); points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); };
    const stroke = (points, colour, width) => { path(points); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); };
    const shade = (points, colour, alpha) => { const was = ctx.globalAlpha; path(points); ctx.closePath(); ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.fill(); ctx.globalAlpha = was; };
    const disc = ([a, b], radius, fill, edge) => { ctx.beginPath(); ctx.arc(a, b, radius, 0, 2 * Math.PI); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke(); };
    const [A, B] = FLOOR, corners = [[-A, -B], [A, -B], [A, B], [-A, B]];
    const edge = ({ level, slopes: [b1, b2] }) => {  // of a plane over the floor, cut off where it leaves the box
      const height = (p, q) => level + b1 * p + b2 * q;
      let sheet = corners;
      for (const sign of [1, -1]) sheet = sheet.flatMap((p, i) => {
        const after = sheet[(i + 1) % sheet.length], [a, b] = [p, after].map((s) => TALL - sign * height(...s)), cut = a / (a - b);
        return [...(a >= 0 ? [p] : []), ...(a >= 0 !== b >= 0 ? [[p[0] + cut * (after[0] - p[0]), p[1] + cut * (after[1] - p[1])]] : [])];
      });
      return sheet.map(([p, q]) => at(p, height(p, q), q));
    };
    ctx.clearRect(0, 0, w, h);

    shade(corners.map(([p, q]) => at(p, -TALL, q)), c.muted, 0.12);
    for (const k of [-1, 0, 1]) { stroke([at(k * A, -TALL, -B), at(k * A, -TALL, B)], c.line, 1); stroke([at(-A, -TALL, k * B), at(A, -TALL, k * B)], c.line, 1); }
    stroke([at(-A, -TALL, -B), at(-A, TALL, -B)], c.line, 1.5);
    ctx.fillStyle = c.muted; ctx.textAlign = "center";
    ctx.fillText("x₁", ...at(0, -TALL, B * 1.18)); ctx.fillText("x₂", ...at(A * 1.25, -TALL, 0)); ctx.fillText("y", ...at(-A, TALL * 1.1, -B));
    x1.forEach((v, i) => disc(at(v, -TALL, x2[i]), 3, c.muted, c.muted));

    const ghosts = past.slice(-GHOSTS);  // the planes of the experiments before, fading
    ghosts.forEach((e, i) => { const old = edge(experiment(x, e)); ctx.globalAlpha = (0.55 * (i + 1)) / ghosts.length; if (old.length > 2) stroke([...old, old[0]], c.accent, 1); });
    ctx.globalAlpha = 1;
    const m = experiment(x, now), sheet = edge(m);
    if (sheet.length > 2) { shade(sheet, c.accent, 0.3); stroke([...sheet, sheet[0]], c.accent, 2.25); }
    x1.forEach((v, i) => {  // filled above the plane and open below it, as in the book's drawing
      const on = m.level + m.slopes[0] * v + m.slopes[1] * x2[i], place = at(v, m.y[i], x2[i]);
      stroke([at(v, on, x2[i]), place], c.ochre, 3);
      disc(place, 5, m.y[i] >= on ? c.fg : c.card, c.fg);
    });
  }

  let right;
  function drawSlopes() {
    right = frame(slopes, { ...RANGE, xTicks: [-1, 0, 1, 2, 3, 4], yTicks: [-2, -1, 0, 1, 2, 3], xLabel: "slope b₁", yLabel: "slope b₂" });
    const { c, ctx, px, py } = right, path = [...past, now].map((e) => experiment(x, e).slopes);
    ctx.save();
    ctx.beginPath(); ctx.rect(px(RANGE.x[0]), py(RANGE.y[1]), px(RANGE.x[1]) - px(RANGE.x[0]), py(RANGE.y[0]) - py(RANGE.y[1])); ctx.clip();
    right.line([[TRUE[0], RANGE.y[0]], [TRUE[0], RANGE.y[1]]], c.muted, 1.5, [2, 4]);
    right.line([[RANGE.x[0], TRUE[1]], [RANGE.x[1], TRUE[1]]], c.muted, 1.5, [2, 4]);
    path.forEach((p, i) => {
      ctx.globalAlpha = 0.2 + 0.8 * (i / path.length) ** 3;
      if (i) right.line([path[i - 1], p], c.accent, i > path.length - 4 ? 2.5 : 1.25);
      if (i < path.length - 1) right.dot(...p, c.accent, 2.5);
    });
    ctx.globalAlpha = 1;
    right.ring(...path.at(-1), c.ochre, 8);
    ctx.restore();
    right.text(TRUE[0], RANGE.y[1], "true slopes", c.muted, "left", [5, 12]);
  }

  function draw() {
    drawSpace();
    drawSlopes();
    const s = shown(r), [b1, b2] = experiment(x, now).slopes;
    measure(stage, "variance", s.variance.toFixed(3), s.variance / 0.75, shown(0).variance / 0.75);
    stage.querySelector(".sum").textContent = `= 1 / (1 − ${s.size}²) × ${s.s2} / ${s.ss}`;
    stage.querySelector(".pid-tool__equation").textContent = `y = ${written(b1)} x₁ ${b2 < 0 ? "−" : "+"} ${Math.abs(b2).toFixed(2)} x₂`;
    stage.querySelector('[for="plane-r"]').textContent = written(r);
    correlation.value = -r;
  }

  const correlate = (strength) => { r = Math.abs(strength + R) < 0.006 ? R : -strength; x = settings(r); };
  let here = ERRORS;  // the experiment that the plane comes from, on its way to `next`
  function tumble(ms) {
    time += ms / STEP;
    if (time >= 1) {
      here = next;
      past = [...past, next].slice(-KEPT);
      next = errors(uniform);
      time = Math.min(time - 1, 1);
      left -= 1;
      if (left === 0) time = 0;
    }
    now = between(here, next, time);
  }
  function run(stamp) {  // the experiments that the reader has asked for
    request = 0;
    tumble(Math.min(Math.max(stamp - last, 0), 50));
    last = stamp;
    draw();
    if (left > 0) request = requestAnimationFrame(run);
  }
  function repeat(times) {
    left = times;
    if (request) return;
    last = performance.now();
    request = requestAnimationFrame(run);
  }

  const spin = (dx, dy) => { view = [view[0] + dx, clamp(view[1] + dy, 0.08, 1.3)]; draw(); };
  correlation.addEventListener("input", () => { correlate(Number(correlation.value)); draw(); repeat(12); });
  for (const b of stage.querySelectorAll("[data-times]")) b.addEventListener("click", () => repeat(Number(b.dataset.times)));
  turnable(space, { by: (dx, dy) => spin(-0.011 * dx, 0.009 * dy) });
  arrows(space, (dx, dy) => spin(-0.1 * dx, 0.08 * dy));
  draw();

  let from, to, passed;  // the strength of the correlation, by itself: 7 s strong, 5 s none, and so on
  autoplay(stage, {
    begin() {
      cancelAnimationFrame(request);
      request = left = passed = 0;
      [from, to] = [-r, -r > 0.5 ? -R : 0];
    },
    step(ms) {
      passed += ms;
      if (passed > 2000 + (to ? 5000 : 3500)) [from, to, passed] = [to, to ? 0 : -R, 0];
      correlate(between([from], [to], Math.min(passed / 2000, 1))[0]);
      tumble(ms);
      draw();
      return { x: right.px(1.9), y: right.py(-0.75), above: false };  // where the path does not come
    },
    end: () => repeat(1),  // finish the experiment that it was at
  });
  redrawOn(space, draw);
  redrawOn(slopes, draw);
}
