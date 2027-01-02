// The direction of steepest ascent, and how far to trust it. Four runs give a model, and the model an arrow. Along the arrow
// the model promises more and more; the runs there say when it is time for a new model. The reader moves the factorial,
// walks along the arrow, and adds the axial runs, whose quadratic model has a top. Runs, steps and models are those of the text.

import { arrows, formula, result, slider, whenMaths, written } from "./parts.js";
import { atThumb, autoplay } from "./play.js";
import { clamp, drag, frame, redrawOn } from "./plot.js";
import { contours, drawContours } from "./surface.js";

const X = [315, 352], Y = [0.25, 2.75], MOST = 3, WIDEST = 3.2;  // K, g/L; steps along the arrow; the largest step in S, in coded units
const TEXT = [[325, 0.75, 407], [320, 0.5, 193], [330, 0.5, 310], [320, 1, 468], [330, 1, 571], [330, 1.36, 669], [335, 1.97, 688], [340, 2.58, 463], [331, 1.77, 694], [339, 1.77, 725],
  [331, 2.17, 620], [339, 2.17, 642], [339, 1.38, 716], [335, 1.687, 720], [340.66, 1.97, 699], [335, 2.253, 610], [329.34, 1.97, 663]];
export const PLACES = { first: { T: 325, S: 0.75, half: [5, 0.25], axial: false }, second: { T: 335, S: 1.97, half: [4, 0.2], axial: false }, axial: { T: 335, S: 1.97, half: [4, 0.2], axial: true } };

/** The true profit [$ per day], which the experimenter does not know: the surface behind the figures of the text. */
export function surface(T, S) {
  const t = (T - 320) / 20, s = S - 1.5;
  return 12 * (18 * t + 10 * s - 5 * t * s - 7 * t * t - 24 * s * s + 50) + 2 * Math.sin(T) + 2 * Math.cos(S);
}
/** The result of a run, in whole dollars: that of the text where the text made it. */
export const run = (T, S) => TEXT.find(([t, s]) => Math.abs(t - T) < 0.05 && Math.abs(s - S) < 0.006)?.[2] ?? Math.round(surface(T, S));

/** Least squares by the normal equations: the coefficients b of y = X b. */
export function fit(rows, y) {
  const n = rows[0].length, a = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => rows.reduce((s, r) => s + r[i] * r[j], 0)), rows.reduce((s, r, k) => s + r[i] * y[k], 0)]);
  for (let i = 0; i < n; i++) {
    const top = a.slice(i).reduce((best, r, k) => (Math.abs(r[i]) > Math.abs(a[best][i]) ? k + i : best), i);
    [a[i], a[top]] = [a[top], a[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = a[k][i] / a[i][i]; a[k] = a[k].map((v, j) => v - f * a[i][j]); }
  }
  return a.map((r, i) => r[n] / r[i]);
}
/** The runs of a design, its model in coded units [b0, bT, bS, bTS, bTT, bSS], and the arrow: one step of it, in coded units. */
export function analyse({ T, S, half: [hT, hS], axial }) {
  const a = Math.SQRT2, corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]], more = axial ? [[0, 0], [0, -a], [a, 0], [0, a], [-a, 0]] : [];
  const runs = [...corners, ...more].map(([t, s]) => ({ t, s, T: T + t * hT, S: S + s * hS, y: run(T + t * hT, S + s * hS) }));
  const b = fit(runs.map(({ t, s }) => [1, t, s, t * s, ...(axial ? [t * t, s * s] : [])]), runs.map((r) => r.y)), [, bT, bS, bTS, bTT = 0, bSS = 0] = b;
  const model = (t, s) => b[0] + bT * t + bS * s + bTS * t * s + bTT * t * t + bSS * s * s;
  const size = Math.max(Math.abs(bT), Math.abs(bS) / WIDEST), bend = 4 * bTT * bSS - bTS * bTS, top = axial && bTT < 0 && bend > 0 ? [(bTS * bS - 2 * bSS * bT) / bend, (bTS * bT - 2 * bTT * bS) / bend] : null;
  return { runs, b, model, top, arrow: top ? top.map((v) => v / 2) : [bT / size, bS / size] };  // with a top, two steps lead there
}

export default function (stage) {
  const choice = (key, name) => `<button type="button" class="choice" data-place="${key}">${name}</button>`;
  stage.innerHTML = `<div class="pid-tool__buttons">${choice("first", "First factorial")}${choice("second", "Second factorial")}${choice("axial", "With axial runs")}</div>
    <div class="pid-tool__grid">
      <div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">Touch or click to take over</p>
        <canvas class="map" data-main tabindex="0" role="application" style="aspect-ratio: 1.05" aria-label="The runs on a map of temperature and substrate concentration, with the contours of the model and the arrow of steepest ascent. The arrow keys move the factorial."></canvas>
        <p class="pid-tool__axis">Temperature [K]</p>
        ${slider("rsm-steps", "Steps along the arrow", { min: 0, max: MOST, step: 0.05, value: 0 })}</div>
      <div class="pid-tool__side">
        <canvas class="profile" role="img" style="aspect-ratio: 1.35" aria-label="Profit against the number of steps: what the model promises, and what the runs give"></canvas>
        <p class="pid-tool__axis">Steps along the arrow</p>
        ${result("promised", "The model promises", '<span class="promised-sum"></span>')}
        ${result("gives", "The run gives", '<span class="gives-at"></span>')}
        <div class="pid-tool__buttons"><button type="button" class="reveal" aria-pressed="false">Reveal true surface</button><button type="button" class="pid-tool__play"></button></div>
      </div>
    </div>
    <p class="pid-tool__formula model"></p>
    <p class="pid-tool__hint">Drag the square to put the factorial somewhere else.</p>`;
  const find = (s) => stage.querySelector(s), map = find(".map"), profile = find(".profile"), sliding = find("#rsm-steps");
  const truth = contours(surface, [0, 100, 200, 300, 400, 500, 600, 650, 700, 725, 740], X, Y, 60);
  let key = "first", place = PLACES.first, steps = 0, open = false, now = analyse(place), time = 0, plot;
  const at = (k) => [place.T + k * now.arrow[0] * place.half[0], place.S + k * now.arrow[1] * place.half[1]];
  const inside = ([T, S]) => T >= X[0] && T <= X[1] && S >= Y[0] && S <= Y[1];
  const furthest = () => { let k = MOST; while (k > 0 && !inside(at(k))) k -= 0.05; return Math.round(k * 20) / 20; };

  function draw() {
    const { runs, b, model, top } = now, { T, S, half: [hT, hS] } = place, far = furthest(), here = at(steps);
    plot = frame(map, { x: X, y: Y, xTicks: [320, 330, 340, 350], yTicks: [0.5, 1, 1.5, 2, 2.5] });
    const { c, px, py } = plot, pink = getComputedStyle(map).getPropertyValue("--mean").trim();
    if (open) drawContours(plot, truth, c.muted, { dash: [2, 3], where: (line) => line.reduce((p, q) => (Math.abs(q[0] - 320) < Math.abs(p[0] - 320) ? q : p)) });
    const reach = place.axial ? 2.6 : 1.5, [x, y] = [[T - reach * hT, T + reach * hT], [S - reach * hS, S + reach * hS]], own = (t, s) => model((t - T) / hT, (s - S) / hS);
    const ends = runs.map((r) => r.y), low = Math.min(...ends), step = [5, 10, 20, 50, 100].find((v) => (Math.max(...ends) - low) / v < 7) ?? 200;
    plot.ctx.save(); plot.ctx.beginPath(); plot.ctx.rect(px(X[0]), py(Y[1]), px(X[1]) - px(X[0]), py(Y[0]) - py(Y[1])); plot.ctx.clip();
    drawContours(plot, contours(own, Array.from({ length: 30 }, (_, i) => (Math.floor(low / step) - 4 + i) * step), x, y, 30), c.accent, { width: 1.25, where: (line) => line.reduce((p, q) => (q[0] < p[0] ? q : p)) });
    plot.line([[T - hT, S - hS], [T + hT, S - hS], [T + hT, S + hS], [T - hT, S + hS], [T - hT, S - hS]], c.fg, 2);
    for (const r of runs) plot.dot(r.T, r.S, r.t && r.s ? c.fg : c.ochre, 5);
    plot.ring(T, S, c.ochre, 8); plot.dot(T, S, c.ochre, 4);
    if (far > 0) {
      const tip = at(far), back = at(far - 0.001), angle = Math.atan2(py(tip[1]) - py(back[1]), px(tip[0]) - px(back[0]));
      plot.line([at(0), tip], pink, 2.5);
      plot.ctx.beginPath();
      for (const turn of [0, 2.7, -2.7]) plot.ctx.lineTo(px(tip[0]) + (turn ? 12 : 0) * Math.cos(angle + turn), py(tip[1]) + (turn ? 12 : 0) * Math.sin(angle + turn));
      plot.ctx.fillStyle = pink; plot.ctx.fill();
    }
    for (let k = 1; k <= steps + 1e-9; k++) plot.dot(...at(k), pink, 5);
    plot.ctx.restore();
    if (top && inside(at(2))) plot.text(...at(2), "top of the model", pink, "center", [-46, 28]);
    plot.ring(...here, pink, 7);
    plot.text(X[0], Y[1], "Substrate concentration [g/L]", c.fg, "left", [8, 14]);

    const promised = (k) => model(k * now.arrow[0], k * now.arrow[1]), given = (k) => run(...at(k)), many = Array.from({ length: 61 }, (_, i) => (i * far) / 60);
    const values = [...many.map(promised), ...many.map((k) => surface(...at(k)))], [down, up] = [Math.min(...values), Math.max(...values)], grid = [10, 20, 50, 100, 200, 500].find((v) => (up - down) / v < 6) ?? 1000;
    const floor = Math.floor(down / grid) * grid, ceiling = Math.ceil((up + 0.16 * (up - down)) / grid) * grid;
    const chart = frame(profile, { x: [-0.1, MOST + 0.1], y: [floor, ceiling], xTicks: [0, 1, 2, 3], yTicks: Array.from({ length: 12 }, (_, i) => floor + i * grid).filter((v) => v <= up + 0.05 * (up - down)) });
    chart.line(many.map((k) => [k, promised(k)]), c.accent, 2, [7, 5]);
    for (let k = 0; k <= steps + 1e-9; k++) chart.dot(k, given(k), k ? pink : c.ochre, 5);
    chart.line([[steps, promised(steps)], [steps, given(steps)]], pink, 1.5);
    chart.dot(steps, promised(steps), c.accent, 5); chart.ring(steps, given(steps), pink, 7);
    chart.text(-0.1, chart.iy(0), "Profit [$ per day]", c.fg, "left", [8, 24]);

    sliding.max = Math.max(far, 0.05); sliding.value = steps;
    find('[for="rsm-steps"]').textContent = steps.toFixed(steps % 1 ? 2 : 0);
    find("output.promised").textContent = `$${Math.round(promised(steps))}`;
    find("output.gives").textContent = `$${given(steps)}`;
    find(".promised-sum").textContent = `at x_T = ${written(steps * now.arrow[0], 2)} and x_S = ${written(steps * now.arrow[1], 2)}`.replace("x_T", "xT").replace("x_S", "xS");
    find(".gives-at").textContent = `at ${here[0].toFixed(here[0] % 1 > 0.01 ? 1 : 0)} K and ${here[1].toFixed(2)} g/L`;
    const names = ["", "x_T", "x_S", "x_T x_S", "x_T^2", "x_S^2"], number = (v, i) => Math.abs(v).toFixed(i ? 2 : 1);
    const terms = b.map((v, i) => `${i ? (v < 0 ? "-\\;" : "+\\;") : ""}${number(v, i)}${i ? `\\,${names[i]}` : ""}`);
    formula(find(".model"), [`\\hat{y} = ${terms[0]}`, ...terms.slice(1)], `ŷ = ${b.map((v, i) => `${i ? (v < 0 ? " − " : " + ") : ""}${number(v, i)} ${names[i].replace(/_(.)/g, "<sub>$1</sub>").replace("^2", "<sup>2</sup>")}`).join("")}`);
    find(".reveal").setAttribute("aria-pressed", open);
    for (const e of stage.querySelectorAll("[data-place]")) e.setAttribute("aria-pressed", e.dataset.place === key);
  }
  const put = (to, name, k = 0) => { [place, key] = [to, name]; now = analyse(place); steps = Math.min(k, furthest()); draw(); };
  const move = (T, S) => { const [hT, hS] = place.half; put({ ...place, T: clamp(Math.round(T), X[0] + hT, X[1] - hT), S: clamp(Math.round(S * 20) / 20, Y[0] + hS, Y[1] - hS) }, "", steps); };
  for (const e of stage.querySelectorAll("[data-place]")) e.addEventListener("click", () => put(PLACES[e.dataset.place], e.dataset.place));
  sliding.addEventListener("input", () => { steps = Number(sliding.value); draw(); });
  find(".reveal").addEventListener("click", () => { open = !open; draw(); });
  let off = [0, 0];
  drag(map, {
    grab(x, y) { const dx = plot.px(place.T) - x, dy = plot.py(place.S) - y, [hT, hS] = place.half; off = [dx, dy]; return Math.abs(dx) < Math.max(26, plot.px(place.T + hT) - plot.px(place.T)) && Math.abs(dy) < Math.max(26, plot.py(place.S) - plot.py(place.S + hS)) ? "square" : null; },
    move: (_, x, y) => move(plot.ix(x + off[0]), plot.iy(y + off[1])),
  });
  arrows(map, (dx, dy) => move(place.T + dx, place.S + 0.05 * dy));
  const order = ["first", "second", "axial"], stops = { first: 3, second: 1, axial: 2 };
  autoplay(stage, {
    begin: () => (time = 0),
    step(ms) {
      time += ms;
      const last = stops[key] ?? 1, walk = 900 * last;
      if (time > 1000 + walk + 2600) { time = 0; const next = order[(order.indexOf(key) + 1) % 3]; if (next === "first") open = !open; put(PLACES[next], next); }
      else if (time > 1000) { const k = Math.round(20 * Math.min(last, (time - 1000) / 900)) / 20; if (k !== steps) { steps = Math.min(k, furthest()); draw(); } }
      return atThumb(sliding);
    },
  });
  draw();
  whenMaths(draw);
  redrawOn(map, draw); redrawOn(profile, draw);
}
