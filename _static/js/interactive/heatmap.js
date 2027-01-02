// The same correlations in four orders. The reader picks an order, and the rows and columns slide to their new places
// (after M. Bostock's matrix of Les Miserables, bost.ocks.org/mike/miserables). A drag over the cells reads one pair
// after another, and the raw data of that pair stand beside the map. By itself the tool goes from order to order, and
// from cell to cell. The figure "Heatmap" of learnche.org/articles/how-to-visualize-similarity works the same way.

import { arrows, result, t, written } from "./parts.js";
import { autoplay } from "./play.js";
import { clamp, frame, redrawOn, turnable } from "./plot.js";
import { CLUSTERS, ENDS, NAMES, PAIRS, STEPS } from "./distillation.js";

const N = NAMES.length, LABELS = 0.19;  // the part of the width that the names take
const MOVE = 900, SPREAD = 800;  // ms: a row slides for so long, and the last one starts so much later than the first
const RAMP = ["#053061", "#2166ac", "#4393c3", "#92c5de", "#d1e5f0", "#f7f7f7", "#fddbc7", "#f4a582", "#d6604d", "#b2182b", "#67001f"];  // RdBu of ColorBrewer, as in the PDF

/** The correlation of two variables. */
export function correlation(i, j) {
  if (i === j) return 1;
  const [a, b] = i < j ? [i, j] : [j, i];
  return PAIRS[a * N - (a * (a + 1)) / 2 + b - a - 1] / 1e6;
}
const outcome = NAMES.indexOf("VapourPressure"), every = NAMES.map((_, i) => i);
/** The four orders of the text, each with its name and with what it puts side by side. */
export const ORDERS = [
  [t("Reset"), every, t("The variables stand as the data set has them.")],
  [t("By 1 − r"), CLUSTERS.signed, t("Variables that move together stand side by side.")],
  [t("By 1 − |r|"), CLUSTERS.absolute, t("Variables that move together, or opposite to each other, stand side by side.")],
  [t("Correlated with vapor pressure"), [...every].sort((i, j) => correlation(outcome, j) - correlation(outcome, i)), t("From the largest correlation with VapourPressure to the smallest.")],
];
/** The values of a variable in 256 steps, one for each day. */
export const values = (i) => { const all = atob(STEPS), days = all.length / N; return Array.from({ length: days }, (_, k) => all.charCodeAt(i * days + k)); };

const rgb = RAMP.map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)));
const colour = (r) => { const at = clamp((r + 1) * 5, 0, 9.999), k = Math.floor(at); return `rgb(${rgb[k].map((v, c) => Math.round(v + (at - k) * (rgb[k + 1][c] - v)))})`; };
const ease = (part) => { const u = clamp(part, 0, 1); return u * u * (3 - 2 * u); };

export default function (stage) {
  stage.innerHTML = `<div class="pid-tool__buttons" style="margin-bottom: 0.75rem">${ORDERS.map(([name], k) => `<button type="button" class="choice" data-order="${k}">${name}</button>`).join("")}<button type="button" class="pid-tool__play"></button></div>
    <div class="pid-tool__grid">
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas class="map" data-main tabindex="0" role="application" style="aspect-ratio: ${1 / (1 - LABELS)}; touch-action: pan-y pinch-zoom; cursor: crosshair" aria-label="${t("Heat map of the correlations between 27 variables of a distillation column. The arrow keys go from cell to cell.")}"></canvas>
        <p class="pid-tool__ramp"><i style="background: linear-gradient(90deg, ${RAMP.join()})"></i><span>−1</span><span>0</span><span>+1</span></p></div>
      <div class="pid-tool__side">
        <canvas class="pair" role="img" style="aspect-ratio: 1.15" aria-label="${t("Scatter plot of the raw data of the chosen pair.")}"></canvas>
        ${result("r", t("Correlation, r"), '<span class="names"></span>')}
      </div>
    </div>
    <p class="pid-tool__note one says" style="min-height: 3em; margin-top: 0.6rem" aria-live="polite"></p>`;
  const find = (s) => stage.querySelector(s), [map, scatter] = ["canvas.map", "canvas.pair"].map(find), at = (name) => NAMES.indexOf(name), data = every.map(values);
  const touch = matchMedia("(pointer: coarse)").matches;
  let order = 0, pair = ["Temp9", "InvTemp3"].map(at), from = [...every], to = [...every], started = -1e9, spot = null, moved = 0, request = 0, taken = false, playing = false, box = { left: 0, cell: 1 };

  const places = (now) => from.map((v, i) => v + (to[i] - v) * ease((now - started - (to[i] / N) * SPREAD) / MOVE));
  /** The place of the ring: on its way to the chosen cell, and with that cell when the rows slide. */
  function ring(now) {
    const p = places(now), goal = pair.map((i) => p[i]), part = ease((now - moved) / 600);
    return spot ? goal.map((v, k) => spot[k] + (v - spot[k]) * part) : goal;
  }
  function draw(now = performance.now()) {
    const ratio = devicePixelRatio || 1, w = map.clientWidth, h = map.clientHeight, ctx = map.getContext("2d"), css = getComputedStyle(map), token = (name) => css.getPropertyValue(`--${name}`).trim();
    if (map.width !== Math.round(w * ratio)) { map.width = Math.round(w * ratio); map.height = Math.round(h * ratio); }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const left = LABELS * w, cell = (w - left) / N, edge = (v) => Math.round(v * ratio) / ratio, p = places(now), gap = cell > 7 ? 1 : 0.5;
    box = { left, cell };
    for (const i of every) for (const j of every) {
      const x = edge(left + p[j] * cell), y = edge(p[i] * cell);
      ctx.fillStyle = colour(correlation(i, j));
      ctx.fillRect(x, y, edge(left + (p[j] + 1) * cell) - x - gap, edge((p[i] + 1) * cell) - y - gap);
    }
    ctx.font = "800 10px system-ui, sans-serif";
    const size = Math.min((10 * (left - 6)) / Math.max(...NAMES.map((name) => ctx.measureText(name).width)), cell * 0.95);
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (const i of every) {
      const own = pair.includes(i);
      ctx.font = `${own ? 800 : 600} ${size}px system-ui, sans-serif`;
      ctx.fillStyle = token(own ? "fg" : "muted");
      ctx.fillText(NAMES[i], left - 4, (p[i] + 0.5) * cell);
    }
    const [row, column] = ring(now);  // a light line inside a dark one, to be seen on every color
    for (const [wide, tint] of [[5, "#ffffff"], [2.5, "#000000"]]) { ctx.strokeStyle = tint; ctx.lineWidth = wide; ctx.strokeRect(left + column * cell - 1.5, row * cell - 1.5, cell + 2, cell + 2); }
    if (now - started < MOVE + SPREAD || now - moved < 600) request ||= requestAnimationFrame((time) => { request = 0; draw(time); });
  }
  function show() {  // the raw data of the pair, and the words
    const [i, j] = pair, r = correlation(i, j), plot = frame(scatter, { x: [-14, 269], y: [-14, 269], xTicks: [[0, ""], [255, ""]], yTicks: [[0, ""], [255, ""]] }), { ctx } = plot;
    ctx.globalAlpha = 0.55;
    data[j].forEach((x, k) => plot.dot(x, data[i][k], plot.c.accent, 2.6));
    ctx.globalAlpha = 1;
    const axis = (k, length) => {  // along an axis: its two ends, and the name between them
      ctx.fillStyle = plot.c.fg;
      for (const [words, at, align, font] of [[ENDS[k][0], 0, "left", "600 14px"], [NAMES[k], length / 2, "center", "bold 16px"], [ENDS[k][1], length, "right", "600 14px"]]) {
        ctx.font = `${font} system-ui, sans-serif`; ctx.textAlign = align; ctx.fillText(words, at, 0);
      }
    };
    ctx.save(); ctx.translate(plot.px(0), plot.h - 7); axis(j, plot.px(255) - plot.px(0)); ctx.restore();
    ctx.save(); ctx.translate(24, plot.py(0)); ctx.rotate(-Math.PI / 2); axis(i, plot.py(0) - plot.py(255)); ctx.restore();
    find("output.r").textContent = written(r, 3);
    find(".names").textContent = i === j ? t("{0} with itself", NAMES[i]) : t("{0} (up) and {1} (across)", NAMES[i], NAMES[j]);
    find(".says").textContent = ORDERS[order][2] + (touch && taken ? ` ${t("To scroll the page, swipe beside the map.")}` : "");
    for (const b of stage.querySelectorAll("[data-order]")) b.setAttribute("aria-pressed", Number(b.dataset.order) === order);
    draw();
  }
  function arrange(k) {
    const now = performance.now();
    from = places(now); order = k; started = now;
    ORDERS[k][1].forEach((i, place) => (to[i] = place));
    show();
  }
  function choose(next, slowly = false) {
    const now = performance.now();
    spot = slowly ? ring(now) : null;
    moved = slowly ? now : 0;
    pair = next;
    show();
  }
  /** The pair of the cell under the pointer: the nearest one during a drag, and otherwise null beside the cells. */
  function under(event, nearest) {
    const own = map.getBoundingClientRect(), [column, row] = [(event.clientX - own.left - box.left) / box.cell, (event.clientY - own.top) / box.cell].map((v) => (nearest ? clamp(Math.floor(v), 0, N - 1) : Math.floor(v)));
    return Math.min(row, column) < 0 || Math.max(row, column) >= N ? null : [row, column].map((v) => to.indexOf(v));
  }
  function hold(on) { taken = on; map.style.touchAction = on ? "pinch-zoom" : "pan-y pinch-zoom"; }

  for (const b of stage.querySelectorAll("[data-order]")) b.addEventListener("click", () => arrange(Number(b.dataset.order)));
  // A finger's drag to the side reads the cells. Once the reader has picked a cell, every drag does, and a tap beside
  // the cells gives the page its swipes back.
  const read = (event) => { const next = under(event, true); hold(true); if (next[0] !== pair[0] || next[1] !== pair[1]) choose(next); };
  turnable(map, { every: () => taken, begin: (event) => { play.stop(); read(event); }, by: (dx, dy, event) => read(event), end: show });
  map.addEventListener("click", (event) => { const next = under(event); hold(Boolean(next)); next ? choose(next) : show(); });
  map.addEventListener("pointermove", (event) => {  // a mouse reads the cell that it is over, once the play has stopped
    const next = !playing && event.pointerType === "mouse" && !event.buttons && (event.movementX || event.movementY) && under(event);
    if (next && (next[0] !== pair[0] || next[1] !== pair[1])) choose(next);
  });
  arrows(map, (dx, dy) => { const [row, column] = pair.map((i) => to[i]); choose([clamp(row - dy, 0, N - 1), clamp(column + dx, 0, N - 1)].map((v) => to.indexOf(v))); });

  // By itself: an order, or a pair, every 2.2 s. The first pairs are those that the text names.
  const plan = [1, ["Temp6", "Temp12"], ["VapourPressure", "InvTemp3"], ["FlowC2", "Temp2"], 2, ["PressureC1", "InvPressure1"], ["InvTemp3", "Temp9"], 3, ["VapourPressure", "OC1"], ["FlowC1", "TempC9"], 0, ["Temp9", "InvTemp3"]];
  let item = -1, time = 0;
  const play = autoplay(stage, {
    begin() { playing = true; hold(false); time = 1e9; },
    step(ms) {
      if ((time += ms) > (typeof plan[Math.max(item, 0)] === "number" ? 2900 : 2200)) {
        time = 0;
        const next = plan[(item = (item + 1) % plan.length)];
        typeof next === "number" ? arrange(next) : choose(next.map(at), true);
      }
      const [row, column] = ring(performance.now());
      return { x: box.left + (column + 0.5) * box.cell, y: (row + 0.5) * box.cell, above: row > N / 2 };
    },
    end() { playing = false; },
  });
  show();
  redrawOn(map, () => draw());
  redrawOn(scatter, show);
}
