// Every line is one point on the bowl of the objective function: on the left the line and its errors, drawn as the
// objective counts them, on the right the objective over the intercept and the slope, seen from above. The reader
// chooses among the objective functions that the text lists, and can move the points. An outlier moves the least
// squares line, and the line of the fourth powers further still. The least median line stays where it is if the outlier is not in the half of the points that it fits,
// and else jumps to another line, but no further however large the outlier is: so it is insensitive, and unstable.
//
// The bowl is a long tilted valley, which is why b0 and b1 are correlated; with x in deviation form it stands upright.
// With y in deviation form as well, the intercept of the least squares line is zero, for any data: it goes through the
// mean point. The data and the line stay where they are, and the axes slide. By itself the tool halves the slope (up the side of the valley), then raises the intercept as well (down to
// its floor), and does the same with a steeper line. It goes round the lowest point, which it leaves to the reader.

import { arrows, between, glide, measure, meter, t, written } from "./parts.js";
import { tour } from "./play.js";
import { clamp, drag, fit, frame, mean, redrawOn, sum } from "./plot.js";

export const X = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
export const Y = [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68];
const HALF = Math.ceil(X.length / 2), OUTLIER = Y.with?.(2, 2) ?? Y.map((v, i) => (i === 2 ? 2 : v));  // the third point, at x = 13, goes to y = 2

const middle = (values) => [...values].sort((a, b) => a - b)[HALF - 1];  // the median of an odd number of values
// Each objective: its value from the errors and the slope, and how the text and the meter name it. `even` puts it on
// a scale on which a bowl has straight sides, for evenly spaced contours; `full` is a value that fills the bar.
export const OBJECTIVES = {
  squares: { button: t("Squares"), name: t("Sum of squares"), means: t("Σ e²: the total area of the squares"), of: (e) => sum(e.map((v) => v * v)), even: Math.sqrt, full: 200 },
  quartic: { button: t("Quartic"), name: t("Sum of fourth powers"), means: t("Σ e⁴: 16 times the total area of the squares"), of: (e) => sum(e.map((v) => v ** 4)), even: (v) => v ** 0.25, full: 1e4 },
  perpendicular: { button: t("Perpendicular"), name: t("Sum of perpendicular distances"), means: t("Σ |e| / √(1 + b₁²): the shortest way from each point to the line"), of: (e, b) => sum(e.map(Math.abs)) / Math.sqrt(1 + b * b), even: (v) => v, full: 36 },
  absolute: { button: t("Absolute"), name: t("Sum of absolute errors"), means: t("Σ |e|: least absolute deviations, the l-1 norm"), of: (e) => sum(e.map(Math.abs)), even: (v) => v, full: 36 },
  median: { button: t("Median"), name: t("Median of the squared errors"), means: t("the middle one of the eleven e², here the brighter square"), of: (e) => middle(e.map((v) => v * v)), even: Math.sqrt, full: 16 },
};
export const value = (objective, a, b, y = Y) => OBJECTIVES[objective].of(y.map((v, i) => v - a - b * X[i]), b);

// The best line [b0, b1]. Least squares has a formula. The fourth powers are a smooth bowl, where Newton's method goes
// down: each step is a third of the way to the least squares line with the weights e². The others are exact too: a sum of distances is lowest for a line through two of
// the points, and the median for the middle of the narrowest strip that holds half of the points, parallel to a line
// through two of them: so it is enough to try every pair.
export function best(objective, y = Y) {
  if (objective === "squares" || objective === "quartic") {
    let { intercept: a, slope: b } = fit(X, y);
    for (let step = 0; objective === "quartic" && step < 80; step++) {
      const e = y.map((v, i) => v - a - b * X[i]), w = e.map((v) => v * v), total = sum(w);
      if (total < 1e-18) break;  // every point is on the line
      const at = sum(w.map((v, i) => v * X[i])) / total, error = sum(w.map((v, i) => v * e[i])) / total, spread = sum(w.map((v, i) => v * (X[i] - at) ** 2));
      const turn = spread < 1e-18 ? 0 : sum(w.map((v, i) => v * (X[i] - at) * (e[i] - error))) / spread;
      a += (error - turn * at) / 3; b += turn / 3;
    }
    return [a, b];
  }
  let lowest = Infinity, line;
  for (let i = 1; i < X.length; i++) for (let j = 0; j < i; j++) {
    const b = (y[j] - y[i]) / (X[j] - X[i]), at = y.map((v, k) => v - b * X[k]);
    const tries = objective !== "median" ? [at[i]] : at.sort((p, q) => p - q).slice(0, HALF).map((low, k) => (low + at[k + HALF - 1]) / 2);
    for (const a of tries) { const v = value(objective, a, b, y); if (v < lowest) [lowest, line] = [v, [a, b]]; }
  }
  return line;
}

// batlow, a colour map that reads in order for every eye and in print: F. Crameri, doi.org/10.5281/zenodo.1243862 (MIT).
const BATLOW = ["#011959", "#0e355e", "#134a61", "#1e5c62", "#33695a", "#50744b", "#717d39", "#93872c", "#bb8f33", "#de964f", "#f6a077", "#fdafa5", "#fcbdcf", "#faccfa"]
  .map((hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)));
const LEFT = { x: [2, 16], y: [1, 15.4] };  // the same scale on both axes of a square plot, so that a right angle looks like one
const ENDS = [4, 14], MEAN = mean(X), SLOPES = [-0.35, 1.35];
const span = (centre) => between([-5.5, 11.5], [2.5, 12.5], centre / MEAN);  // the range of the intercept
// The even numbers from `low` to `high` as ticks, for an axis that counts from `zero`.
const even = (low, high, zero) => Array.from({ length: 1 + Math.floor((high - zero) / 2) - Math.ceil((low - zero) / 2) }, (_, i) => 2 * (Math.ceil((low - zero) / 2) + i)).map((v) => [v + zero, v]);

// The bowl from above as a picture of w by h pixels, in bands of batlow from the lowest value to the highest.
function paint(objective, y, centre, w, h) {
  const { even } = OBJECTIVES[objective], range = span(centre), x = X.map((v) => v - centre), n = x.length;
  const values = new Float32Array(w * h), r = new Float64Array(n), e = new Float64Array(n);
  for (let j = 0; j < h; j++) {
    const b = SLOPES[1] - ((j + 0.5) / h) * (SLOPES[1] - SLOPES[0]), lean = Math.sqrt(1 + b * b);
    for (let i = 0; i < n; i++) r[i] = y[i] - b * x[i];
    for (let k = 0; k < w; k++) {
      const a = range[0] + ((k + 0.5) / w) * (range[1] - range[0]);
      let total = 0;
      if (objective === "squares") for (let i = 0; i < n; i++) total += (r[i] - a) ** 2;
      else if (objective === "quartic") for (let i = 0; i < n; i++) total += (r[i] - a) ** 4;
      else if (objective === "median") {  // the HALF smallest so far, in order
        for (let i = 0, m = 0; i < n; i++) {
          const v = Math.abs(r[i] - a);
          if (m === HALF && v >= e[m - 1]) continue;
          let p = m < HALF ? m++ : m - 1;
          for (; p > 0 && e[p - 1] > v; p--) e[p] = e[p - 1];
          e[p] = v;
        }
        total = e[HALF - 1] ** 2;
      } else for (let i = 0; i < n; i++) total += Math.abs(r[i] - a);
      values[j * w + k] = even(objective === "perpendicular" ? total / lean : total);
    }
  }
  const low = even(value(objective, ...best(objective, y), y)), high = values.reduce((p, v) => Math.max(p, v), 0);
  const bands = Uint8Array.from(values, (v) => Math.min(BATLOW.length - 1, Math.floor(BATLOW.length * Math.max(0, (v - low) / (high - low)) ** 0.6)));
  const picture = new ImageData(w, h);
  for (let p = 0; p < bands.length; p++) {
    const edge = (p % w && bands[p] !== bands[p - 1]) || (p >= w && bands[p] !== bands[p - w]);  // a contour line
    for (let k = 0; k < 3; k++) picture.data[4 * p + k] = edge ? 0.6 * BATLOW[bands[p]][k] + 102 : BATLOW[bands[p]][k];
    picture.data[4 * p + 3] = 255;
  }
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
  canvas.getContext("2d").putImageData(picture, 0, 0);
  return canvas;
}

export default function (stage) {
  stage.style = "--value: var(--ochre)";
  stage.innerHTML = `<div class="pid-tool__buttons choice"><span>${t("Objective function:")}</span>
      <span class="pid-tool__group" role="group" aria-label="${t("Objective function")}">${Object.entries(OBJECTIVES).map(([key, o]) => `<button type="button" data-objective="${key}">${o.button}</button>`).join("")}</span></div>
    <div class="pid-tool__pair">
      <div><div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas class="line" tabindex="0" role="application" aria-label="${t("Scatter plot of 11 points with a line and its errors. The arrow keys up and down raise and lower the line, left and right turn it.")}"></canvas></div>
        <p class="pid-tool__key"><span class="plain">${t("A line and its errors, as the objective counts them")}</span></p></div>
      <div><canvas class="bowl" role="img" aria-label="${t("Contours of the objective function over the intercept and the slope, with the present line as a point.")}"></canvas>
        <p class="pid-tool__key"><span class="plain">${t("The same line on the bowl, from above: darker is lower")}</span></p></div>
    </div>
    <div class="pid-tool__under">
      <div>${meter("value", "", " ")}<p class="pid-tool__equation"></p></div>
      <div><div class="pid-tool__buttons"><button type="button" class="best" aria-pressed="false">${t("Best line")}</button>
        <button type="button" class="outlier" aria-pressed="false">${t("Add an outlier")}</button>
        <button type="button" class="centre" aria-pressed="false">${t("Use x in deviation form")}</button>
        <button type="button" class="level" aria-pressed="false">${t("Use y in deviation form")}</button><button type="button" class="pid-tool__play"></button></div>
      <p class="pid-tool__hint">${t("Drag a handle of the line, the ring on the bowl, or any data point up or down. The mark on the bar is the lowest value possible.")}</p></div>
    </div>`;
  const [left, right] = ["canvas.line", "canvas.bowl"].map((s) => stage.querySelector(s)), button = (name) => stage.querySelector(`.${name}`);
  let objective = "squares", y = [...Y], ends = [4, 6.5], centre = 0, level = 0, trail = [], a, b;  // ends: the line's y at x = 4 and 14; level: 1 for y in deviation form
  let stop = () => {}, turning = () => {}, sliding = () => {}, moving = () => {}, picture = {}, later = 0;
  let asked = false, follow = false;  // the reader has asked for the best line; and the line keeps to it until it is dragged
  const slope = () => (ends[1] - ends[0]) / (ENDS[1] - ENDS[0]), intercept = () => ends[0] - slope() * ENDS[0];
  const place = ([b0, b1]) => [b0 + b1 * centre, b1], zero = () => level * mean(y);  // of a line on the bowl; where y counts from
  const changed = () => y.some((v, i) => Math.abs(v - Y[i]) > 1e-9), moved = () => changed() && fitted(y).some((v, i) => Math.abs(v - fitted(Y)[i]) > 0.02);
  const fitted = (data) => { const [b0, b1] = best(objective, data); return ENDS.map((v) => b0 + b1 * v); };

  function drawLine() {
    a = frame(left, { ...LEFT, xTicks: even(3, 15, centre), yTicks: even(1.5, 14.4, zero()), xLabel: centre ? "x − x̄" : "x", yLabel: level ? "y − ȳ" : "y" });
    const { c, ctx, px, py } = a, css = getComputedStyle(left), box = css.getPropertyValue("--box").trim(), edge = css.getPropertyValue("--box-edge").trim();
    const m = slope(), at = (v) => ends[0] + m * (v - ENDS[0]), errors = y.map((v, i) => v - at(X[i])), half = middle(errors.map((v) => v * v));
    ctx.save();
    ctx.beginPath(); ctx.rect(px(LEFT.x[0]), 0, px(LEFT.x[1]) - px(LEFT.x[0]), py(LEFT.y[0])); ctx.clip();
    X.forEach((v, i) => {
      if (objective === "absolute") return a.line([[v, y[i]], [v, at(v)]], edge, 5);
      if (objective === "perpendicular") { const foot = v + (m * errors[i]) / (1 + m * m); return a.line([[v, y[i]], [foot, at(foot)]], edge, 5); }
      // A true square on the screen, on the side away from the line. For e⁴ its side is e² / 4: the same square as for e² where
      // the error is 4, and a far smaller one where the error is 1.
      const side = py(at(v)) - py(y[i]), size = objective === "quartic" ? (errors[i] ** 2 / 4) * (py(0) - py(1)) : Math.abs(side);
      const x0 = px(v) - (side < 0 === m > 0 ? 0 : size), y0 = py(y[i]) - (side < 0 ? size : 0);
      if (objective === "quartic") a.line([[v, y[i]], [v, at(v)]], edge, 2);
      const bright = objective === "median" && errors[i] ** 2 === half;
      ctx.fillStyle = bright ? c.ochre : box; ctx.fillRect(x0, y0, size, size);
      ctx.strokeStyle = bright ? c.ochre : edge; ctx.lineWidth = bright ? 2.5 : 1; ctx.strokeRect(x0, y0, size, size);
    });
    if (asked && moved()) {  // the best line before the reader moved a point
      const [b0, b1] = best(objective);
      a.line(LEFT.x.map((v) => [v, b0 + b1 * v]), c.fg, 1.75, [7, 5]);
      a.text(LEFT.x[0], b0 + b1 * LEFT.x[0], t("before"), c.fg, "left", [6, 20]);
    }
    if (centre) a.line([[centre, LEFT.y[0]], [centre, LEFT.y[1]]], c.muted, 1.5, [2, 4]);  // the axes of the deviations
    if (level) a.line([[LEFT.x[0], zero()], [LEFT.x[1], zero()]], c.muted, 1.5, [2, 4]);
    a.line(LEFT.x.map((v) => [v, at(v)]), c.accent, 4.5);
    ctx.restore();
    X.forEach((v, i) => a.dot(v, y[i], c.fg, Math.abs(y[i] - Y[i]) > 0.01 ? 6.5 : 4));
    ENDS.forEach((v, k) => a.ring(v, ends[k], c.accent, 9));
  }

  function drawBowl(rough) {
    const x = span(centre);
    b = frame(right, { x, y: SLOPES, xTicks: even(x[0] + 0.5, x[1] - 0.5, zero()), yTicks: [0, 0.5, 1] });
    const { ctx, px, py } = b, [x0, y0, w, h] = [px(x[0]), py(SLOPES[1]), px(x[1]) - px(x[0]), py(SLOPES[0]) - py(SLOPES[1])];
    const scale = rough ? 0.34 : devicePixelRatio || 1, size = [Math.round(w * scale), Math.round(h * scale)], key = [objective, centre, ...y, ...size].join();
    if (size[0] < 1) return;
    if (picture.key !== key) picture = { key, canvas: paint(objective, y, centre, ...size) };
    ctx.drawImage(picture.canvas, x0, y0, w, h);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
    const write = (p, q, words, align, [dx, dy]) => {  // white with a dark edge: it reads on every colour of batlow
      ctx.textAlign = align; ctx.lineJoin = "round"; ctx.lineWidth = 3.5; ctx.strokeStyle = "#0009"; ctx.strokeText(words, px(p) + dx, py(q) + dy);
      ctx.fillStyle = "#fff"; ctx.fillText(words, px(p) + dx, py(q) + dy);
    };
    if (trail.length > 1) { b.line(trail, "#0008", 4); b.line(trail, "#fff", 1.75); }
    for (const [which, data, align, offset] of asked ? [["best", y, "left", [13, -9]], ...(moved() ? [["before", Y, "right", [-13, 18]]] : [])] : []) {
      const [p, q] = place(best(objective, data));
      b.dot(p, q, "#000", 6); b.dot(p, q, which === "best" ? "#fff" : "#bbb", 4.5);
      write(p, q, which === "best" ? t("best") : t("before"), align, offset);
    }
    write(x[1], SLOPES[0], t("intercept, b₀"), "right", [-5, -7]);
    write(x[0], SLOPES[1], t("slope, b₁"), "left", [6, 15]);
    ctx.restore();
    const [p, q] = place([intercept(), slope()]), at = [px(clamp(p, ...x)), py(clamp(q, ...SLOPES))];
    for (const [colour, width] of [["#000", 7], ["#fff", 3.5]]) { ctx.beginPath(); ctx.arc(...at, 9, 0, 2 * Math.PI); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); }
  }

  function draw(rough = false) {  // rough while the bowl itself moves, and sharp as soon as it rests
    clearTimeout(later);
    if (rough) later = setTimeout(draw, 120);
    drawLine();
    drawBowl(rough === true);
    const o = OBJECTIVES[objective], now = value(objective, intercept(), slope(), y), least = value(objective, ...best(objective, y), y);
    stage.querySelector('[data-meter="value"] b').textContent = o.name;
    stage.querySelector('[data-meter="value"] small').textContent = o.means;
    measure(stage, "value", now.toFixed(2), o.even(now) / o.even(o.full), o.even(least) / o.even(o.full));
    const [b0, b1] = place([intercept(), slope()]);
    stage.querySelector(".pid-tool__equation").textContent = `${level ? "y − ȳ" : "y"} = ${written(b0 - zero())} ${b1 < 0 ? "−" : "+"} ${Math.abs(b1).toFixed(2)} ${centre ? "(x − x̄)" : "x"}`;
    for (const k of stage.querySelectorAll("[data-objective]")) k.setAttribute("aria-pressed", k.dataset.objective === objective);
    button("best").setAttribute("aria-pressed", follow);
    button("outlier").setAttribute("aria-pressed", changed());
    button("outlier").textContent = changed() ? t("Put the data back") : t("Add an outlier");
  }
  function put(v) {
    ends = v.map((e) => clamp(e, LEFT.y[0] + 0.4, LEFT.y[1] - 0.4));
    trail = [...trail.slice(-150), place([intercept(), slope()])];
    draw();
  }
  function data(values) {  // other data, another bowl; a line that keeps to the best one goes with it
    y = values;
    trail = [];
    if (follow) ends = fitted(y);
    draw(true);
  }
  function keep() { stop(); stop = glide([...ends], fitted(y), put); }

  for (const k of stage.querySelectorAll("[data-objective]")) k.addEventListener("click", () => {
    objective = k.dataset.objective;
    trail = [];
    follow ? keep() : draw();
  });
  button("best").addEventListener("click", () => { asked = follow = true; keep(); });
  button("outlier").addEventListener("click", () => { moving(); stop(); moving = glide([...y], changed() ? Y : OUTLIER, data); });
  const toggle = (key) => { const on = key.getAttribute("aria-pressed") !== "true"; key.setAttribute("aria-pressed", on); return on; };
  button("centre").addEventListener("click", ({ currentTarget }) => {
    const on = toggle(currentTarget);
    turning();
    turning = glide([centre], [on ? MEAN : 0], ([v]) => { centre = v; trail = []; draw(true); });
  });
  button("level").addEventListener("click", ({ currentTarget }) => {
    const on = toggle(currentTarget);
    sliding();
    sliding = glide([level], [on ? 1 : 0], ([v]) => { level = v; draw(); });
  });
  const taken = () => { play.stop(); stop(); }, line = (v) => { taken(); follow = false; put(v); };
  drag(left, {
    grab(x, v) {  // a handle before a point, where they are close
      const end = ENDS.findIndex((e, i) => Math.hypot(x - a.px(e), v - a.py(ends[i])) < 24), point = X.findIndex((e, i) => Math.hypot(x - a.px(e), v - a.py(y[i])) < 17);
      return end >= 0 ? { end } : point >= 0 ? { point } : null;
    },
    move({ end, point }, x, v) {
      const to = clamp(a.iy(v), LEFT.y[0] + 0.4, LEFT.y[1] - 0.4), put1 = (list, k) => list.map((w, i) => (i === k ? to : w));
      if (end !== undefined) return line(put1(ends, end));
      taken(); moving(); data(put1(y, point));
    },
  });
  drag(right, {
    grab: (x, v) => { const [p, q] = place([intercept(), slope()]); return Math.hypot(x - b.px(p), v - b.py(q)) < 26 ? "line" : null; },
    move: (_, x, v) => { const p = b.ix(x), q = b.iy(v); line(ENDS.map((e) => p + q * (e - centre))); },
  });
  arrows(left, (dx, dy) => line([ends[0] + 0.1 * (dy - dx), ends[1] + 0.1 * (dy + dx)]));
  const play = tour(stage, [[4, 6.5], [6.25, 8.75], [6, 13.5], [3.75, 11.25]], {  // slopes of 0.25 and 0.75, intercepts of 3, 5.25 and 0.75
    now: () => (stop(), (trail = []), (follow = false), [...ends]), put, move: 2600,
    where: () => ({ x: a.px(ENDS[1]), y: a.py(Math.min(ends[1], 6.6)), above: false }),  // below the points
  });
  draw();
  redrawOn(left, () => draw());
  redrawOn(right, () => draw());
}
