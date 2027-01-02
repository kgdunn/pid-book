// Correlated predictors: leave out one of the ten points at a time, and fit the plane again. On the left the plane and
// the points; on the right the two slopes of every refit. The slider changes the correlation alone: the spread of x1
// and of x2, the slopes with all ten points and the errors stay as they are. At -0.97 the first six points are the rows
// of the text, and four more follow the same line. If x1 and x2 are correlated, the points lie almost on a line, and one point can tilt the plane about it.
//
// The weight of a point goes from 1 to 0 as it is left out, so the plane glides from one fit to the next. On its way it
// leaves a blur: the same plane a little earlier, several times, each fainter. By itself the tool leaves out every point
// in turn, strongly correlated and then uncorrelated.

import { arrows, between, measure, meter, notches, result, slider, t, written } from "./parts.js";
import { autoplay } from "./play.js";
import { clamp, frame, redrawOn, sum, turnable } from "./plot.js";

const dot = (p, q) => sum(p.map((v, i) => v * q[i])), centred = (v) => v.map((a) => a - sum(v) / v.length);
const X1 = centred([1, 3, 4, 7, 9, 9, 1, 5, 8, 10]), X2 = centred([9, 9, 6, 3, 1, 2, 10, 6, 4, 2]), Y = centred([3, 5, 6, 8, 7, 10, 5, 9, 7, 12]);
const S1 = Math.sqrt(dot(X1, X1)), S2 = Math.sqrt(dot(X2, X2)), ALL = X1.map(() => 1);
export const R = dot(X1, X2) / (S1 * S2);  // -0.9657
const ALONG = X1.map((v) => v / S1), ACROSS = X2.map((v, i) => (v / S2 - R * ALONG[i]) / Math.sqrt(1 - R * R));  // at right angles, length 1

/** The plane by least squares, each point with its own weight: its height in the middle, and both slopes. */
export function fit([x1, x2, y], weights = ALL) {
  const n = sum(weights), [m1, m2, my] = [x1, x2, y].map((v) => dot(v, weights) / n);
  const s = (p, q) => sum(weights.map((w, i) => w * p(i) * q(i))), a = (i) => x1[i] - m1, b = (i) => x2[i] - m2, c = (i) => y[i] - my;
  const aa = s(a, a), ab = s(a, b), bb = s(b, b), ac = s(a, c), bc = s(b, c), det = aa * bb - ab * ab;
  const b1 = (bb * ac - ab * bc) / det, b2 = (aa * bc - ab * ac) / det;
  return { level: my - b1 * m1 - b2 * m2, b1, b2 };
}
const BEST = fit([X1, X2, Y]), ERRORS = Y.map((v, i) => v - BEST.b1 * X1[i] - BEST.b2 * X2[i]);

/** The ten points at correlation r. */
export function data(r) {
  const x2 = ALONG.map((v, i) => S2 * (r * v + Math.sqrt(1 - r * r) * ACROSS[i]));
  return [X1, x2, X1.map((v, i) => BEST.b1 * v + BEST.b2 * x2[i] + ERRORS[i])];
}
const without = (k) => ALL.map((_, i) => (i === k ? 0 : 1));  // the weights; k = -1 keeps every point
/** The ten refits at correlation r, each without one point. */
export const refits = (r) => ALL.map((_, k) => fit(data(r), without(k)));

const SIDE = 6, FLOOR = [5, 6.2], TALL = 10, RANGE = { x: [0.3, 2.1], y: [-0.5, 1.3] };
const MOVE = 700, HOLD = 800, SLIDE = 2000, BLUR = 320, SAMPLES = 9;  // ms, and how many earlier planes make the blur
const range = (fits) => [Math.min(...fits.map((f) => f.b1)), Math.max(...fits.map((f) => f.b1))];

export default function (stage) {
  stage.style = "--range: var(--ochre)";
  stage.innerHTML = `<div class="pid-tool__pair">
      <div><canvas class="space" data-main tabindex="0" role="application" aria-label="${t("Ten points and the plane through them in three dimensions, with the ten planes that leave out one point each. They fan out if x1 and x2 are correlated, and lie in a stack if they are not. The arrow keys turn the view.")}" style="touch-action: pan-y pinch-zoom; cursor: grab"></canvas>
        <p class="pid-tool__key"><span class="plain">${t("The plane without one point, and the settings of x₁ and x₂ on the floor")}</span></p></div>
      <div><div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas class="slopes" role="img" aria-label="${t("The two slopes of the plane with all ten points, and without each of them.")}"></canvas></div>
        <p class="pid-tool__key"><span class="plain">${t("Its two slopes, without each point in turn")}</span></p></div>
    </div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${slider("plane-r", t("Correlation of x₁ and x₂"), { min: 0, max: 0.97, step: 0.01, value: 0.97 })}
        ${notches("plane-out", t("Leave out"), [...ALL.keys()].map((k) => k + 1).concat(t("None")), 0)}
        <button type="button" class="pid-tool__play"></button>
      </div>
      <div class="pid-tool__side">
        ${meter("range", t("Slope b₁ over the ten refits"), '<span class="now"></span>')}
        ${result("factor", t("1 / (1 − r²) in the variance of b₁"), '<span class="sum"></span>')}
        <p class="pid-tool__hint">${t("The mark on the bar is the range without correlation. At −0.97 the points 1 to 6 are the rows of the text, and 7 to 10 are added. Drag the left plot to turn it.")}</p>
      </div>
    </div>`;
  const [space, slopes] = ["canvas.space", "canvas.slopes"].map((s) => stage.querySelector(s)), correlation = stage.querySelector("#plane-r"), leaving = stage.querySelector("#plane-out");
  let r = R, points = data(r), fits = refits(r), view = [-0.62, 0.42], out = -1;
  let weights = ALL, from = ALL, passed = MOVE, clock = 0, trace = [], request = 0, last = 0, places = [];  // trace: [clock, weights] of the last moments

  // The weights a little earlier, the oldest first, for the blur. None once the plane rests.
  function earlier() {
    return Array.from({ length: SAMPLES }, (_, k) => clock - (BLUR * (SAMPLES - k)) / SAMPLES)
      .map((then) => trace.findLast(([at]) => at <= then)?.[1]).filter((w) => w && w.some((v, i) => Math.abs(v - weights[i]) > 0.004));
  }

  function drawSpace(blur) {
    const { c, ctx, w, h } = frame(space, { x: [0, 1], y: [0, 1] }), size = Math.min(w, h) * 0.5, [turn, tilt] = view, [x1, x2, y] = points;
    const at = (a, v, b) => {  // from the three variables to the screen
      const p = a / SIDE, q = b / SIDE, up = v / TALL, deep = p * Math.sin(turn) + q * Math.cos(turn);
      return [w / 2 + size * 0.64 * (p * Math.cos(turn) - q * Math.sin(turn)), h * 0.47 - size * (0.72 * up * Math.cos(tilt) - 0.64 * deep * Math.sin(tilt))];
    };
    const path = (list) => { ctx.beginPath(); list.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); };
    const stroke = (list, colour, width, alpha = 1, dash = []) => { path(list); ctx.globalAlpha = alpha; ctx.setLineDash(dash); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; };
    const shade = (list, colour, alpha) => { path(list); ctx.closePath(); ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.fill(); ctx.globalAlpha = 1; };
    const [A, B] = FLOOR, corners = [[-A, -B], [A, -B], [A, B], [-A, B]];
    const sheet = ({ level, b1, b2 }) => {  // a plane over the floor, cut off where it leaves the box
      const height = (p, q) => level + b1 * p + b2 * q;
      let list = corners;
      for (const sign of [1, -1]) list = list.flatMap((p, i) => {
        const next = list[(i + 1) % list.length], [a, b] = [p, next].map((s) => TALL - sign * height(...s)), cut = a / (a - b);
        return [...(a >= 0 ? [p] : []), ...(a >= 0 !== b >= 0 ? [[p[0] + cut * (next[0] - p[0]), p[1] + cut * (next[1] - p[1])]] : [])];
      });
      return list.map(([p, q]) => at(p, height(p, q), q));
    };
    const ring = (list) => [...list, list[0]];
    ctx.clearRect(0, 0, w, h);

    shade(corners.map(([p, q]) => at(p, -TALL, q)), c.muted, 0.12);
    for (const k of [-1, 0, 1]) { stroke([at(k * A, -TALL, -B), at(k * A, -TALL, B)], c.line, 1); stroke([at(-A, -TALL, k * B), at(A, -TALL, k * B)], c.line, 1); }
    stroke([at(-A, -TALL, -B), at(-A, TALL, -B)], c.line, 1.5);
    ctx.fillStyle = c.muted; ctx.textAlign = "center";
    ctx.fillText("x₁", ...at(0, -TALL, B * 1.18)); ctx.fillText("x₂", ...at(A * 1.25, -TALL, 0)); ctx.fillText("y", ...at(-A, TALL * 1.1, -B));
    x1.forEach((v, i) => { const [p, q] = at(v, -TALL, x2[i]); ctx.beginPath(); ctx.arc(p, q, 3, 0, 2 * Math.PI); ctx.fillStyle = c.muted; ctx.fill(); });

    for (const f of fits) stroke(ring(sheet(f)), c.accent, 1, 0.35);  // where the plane goes without each point
    blur.forEach((old, k) => shade(sheet(fit(points, old)), c.accent, 0.03 + (0.07 * k) / SAMPLES));
    const m = fit(points, weights), now = sheet(m), moving = blur.length / SAMPLES;
    shade(now, c.accent, 0.3 - 0.14 * moving);
    stroke(ring(now), c.accent, 2.25, 1 - 0.65 * moving);

    places = x1.map((v, i) => at(v, y[i], x2[i]));
    places.forEach(([p, q], i) => {
      const keep = weights[i];
      stroke([at(x1[i], m.level + m.b1 * x1[i] + m.b2 * x2[i], x2[i]), [p, q]], c.ochre, 2.5, keep);
      ctx.beginPath(); ctx.arc(p, q, 5, 0, 2 * Math.PI);
      ctx.fillStyle = c.card; ctx.fill();
      ctx.globalAlpha = keep; ctx.fillStyle = c.fg; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = keep > 0.5 ? c.fg : c.ochre; ctx.lineWidth = 2; ctx.stroke();
      if (i === out) { ctx.fillStyle = c.ochre; ctx.textAlign = "left"; ctx.fillText(i + 1, p + 10, q - 5); }
    });
  }

  let right;
  function drawSlopes(blur) {
    right = frame(slopes, { ...RANGE, xTicks: [0.5, 1, 1.5, 2], yTicks: [0, 0.5, 1], xLabel: t("slope b₁"), yLabel: t("slope b₂") });
    const { c, ctx } = right, all = fit(points);
    fits.forEach((f) => {
      ctx.globalAlpha = 0.5; right.line([[all.b1, all.b2], [f.b1, f.b2]], c.accent, 1.25); ctx.globalAlpha = 1;
      right.dot(f.b1, f.b2, c.accent, 4.5);
    });
    right.dot(all.b1, all.b2, c.fg, 4.5);
    blur.forEach((old, k) => { const f = fit(points, old); ctx.globalAlpha = 0.05 + (0.2 * k) / SAMPLES; right.dot(f.b1, f.b2, c.ochre, 9); ctx.globalAlpha = 1; });
    const m = fit(points, weights);
    ctx.beginPath(); ctx.arc(right.px(m.b1), right.py(m.b2), 9, 0, 2 * Math.PI); ctx.strokeStyle = c.ochre; ctx.lineWidth = 2.5; ctx.stroke();
    const [here, words] = out < 0 ? [all, t("all ten")] : [fits[out], t("without {0}", out + 1)], side = here.b1 > 1.6 ? -1 : 1;
    right.text(here.b1, here.b2, words, c.fg, side < 0 ? "right" : "left", [13 * side, 5]);
  }

  function draw() {
    const blur = earlier(), m = fit(points, weights), [low, high] = range(fits), still = range(refits(0)), size = Number(Math.abs(r).toFixed(4));
    drawSpace(blur);
    drawSlopes(blur);
    measure(stage, "range", t("{0} to {1}", written(low), written(high)), high - low, still[1] - still[0]);
    stage.querySelector(".now").textContent = out < 0 ? t("All ten points: b₁ = {0}, b₂ = {1}", written(m.b1), written(m.b2))
      : t("Without point {0}: b₁ = {1}, b₂ = {2}", out + 1, written(m.b1), written(m.b2));
    stage.querySelector("output.factor").textContent = (1 / (1 - size * size)).toFixed(1);
    stage.querySelector(".sum").textContent = `1 / (1 − ${size}²)`;
    stage.querySelector('[for="plane-r"]').textContent = written(r);
    correlation.value = -r;
    stage.querySelector('[for="plane-out"]').textContent = out < 0 ? t("none") : t("point {0}", out + 1);
    leaving.value = out < 0 ? ALL.length : out;
    leaving.setAttribute("aria-valuetext", out < 0 ? t("none") : t("point {0}", out + 1));
  }

  function correlate(strength) {
    r = strength > 0.965 ? R : -strength;  // the last place of the slider is the data as they are
    [points, fits] = [data(r), refits(r)];
  }
  function leave(k) { [out, from, passed] = [k, weights, 0]; }
  function pass(ms) {  // the time that the plane takes to its next place, and its blur to fade
    clock += ms;
    passed += ms;
    weights = between(from, without(out), Math.min(passed / MOVE, 1));
    trace = [...trace.filter(([at]) => at > clock - 2 * BLUR), [clock, weights]];
  }
  function run(stamp) {
    request = 0;
    pass(Math.min(Math.max(stamp - last, 0), 50));
    last = stamp;
    draw();
    go();
  }
  function go() {
    if (request || passed > MOVE + BLUR + 60) return;
    request = requestAnimationFrame(run);
  }
  const start = () => { last = performance.now(); go(); };

  const spin = (dx, dy) => { view = [view[0] + dx, clamp(view[1] + dy, 0.08, 1.3)]; draw(); };
  correlation.addEventListener("input", () => { correlate(Number(correlation.value)); draw(); });
  leaving.addEventListener("input", () => { leave(Number(leaving.value) === ALL.length ? -1 : Number(leaving.value)); draw(); start(); });
  turnable(space, { by: (dx, dy) => spin(-0.011 * dx, 0.009 * dy) });
  arrows(space, (dx, dy) => spin(-0.1 * dx, 0.08 * dy));
  draw();

  // By itself: every point in turn at the book's correlation, the slider to 0, every point again, and back.
  const round = (strength) => [...ALL.keys()].map((k) => ({ strength, k, time: MOVE + HOLD }));
  const plan = [...round(-R), { strength: 0, k: -1, time: SLIDE + 400 }, ...round(0), { strength: -R, k: -1, time: SLIDE + 400 }];
  let item, spent, began;
  const turn = (to) => { [item, spent, began] = [to % plan.length, 0, -r]; leave(plan[item].k); };
  autoplay(stage, {
    begin() { cancelAnimationFrame(request); request = 0; turn(-r > 0.5 ? 0 : ALL.length + 1); },
    step(ms) {
      spent += ms;
      if (spent > plan[item].time) turn(item + 1);
      if (Math.abs(-r - plan[item].strength) > 1e-6) correlate(between([began], [plan[item].strength], Math.min(spent / SLIDE, 1))[0]);
      pass(ms);
      draw();
      return { x: right.px(1.35), y: right.py(0.1), above: false };  // where no slopes come
    },
    end: start,  // finish the move that it was at
  });
  redrawOn(space, draw);
  redrawOn(slopes, draw);
}
