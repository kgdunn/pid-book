// What four of eight runs can no longer tell apart, with the factors A, B and C of the section, and its half fraction, C = AB.
// There the column of A equals that of BC, so the estimate for A is the sum of the two: 0.75 - 6.75. The cube stands as the
// one in the text, and shows which runs go into an estimate; the sum is printed. The eight results are those of the
// three-factor example of the chapter, with its temperature as A, its chemical as B and its stirring speed as C.

import { arrows, measure, meter, t, written } from "./parts.js";
import { autoplay } from "./play.js";
import { frame, redrawOn, turnable } from "./plot.js";

/** The runs in standard order: the signs of A, B and C, and the result. */
export const RUNS = [5, 6, 30, 33, 4, 5, 3, 4].map((y, i) => ({ A: i & 1 ? 1 : -1, B: i & 2 ? 1 : -1, C: i & 4 ? 1 : -1, y }));
export const DESIGNS = { all: () => true, plus: (r) => r.C === r.A * r.B, minus: (r) => r.C === -r.A * r.B };
const FACTORS = ["A", "B", "C"], OTHER = { A: ["B", "C"], B: ["A", "C"], C: ["A", "B"] }, LONGEST = 8;
const TURN = [-0.5, 0.42];

/** The coefficient of a product of factors, such as "A" or "BC": (sum where it is high - sum where it is low) / runs. */
export const coefficient = (runs, term) => runs.reduce((s, r) => s + [...term].reduce((p, k) => p * r[k], 1) * r.y, 0) / runs.length;

/** The sum behind a coefficient, as the tool prints it. */
const sumOf = (runs, k) => {
  const list = (level) => runs.filter((r) => r[k] === level).map((r) => r.y);
  return `${k}: (${list(1).join(" + ")} − ${list(-1).join(" − ")}) / ${runs.length} = ${written(coefficient(runs, k), 2)}`;
};

export default function (stage) {
  const choice = (kind, key, name) => `<button type="button" class="choice" data-${kind}="${key}">${name}</button>`;
  stage.style = "--A: var(--accent); --B: var(--accent); --C: var(--accent)";
  stage.innerHTML = `<div class="pid-tool__buttons">${choice("design", "all", t("All 8 runs"))}${choice("design", "plus", t("4 runs: {0}", "C = AB"))}${choice("design", "minus", t("4 runs: {0}", "C = −AB"))}</div>
    <div class="pid-tool__grid">
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas data-main tabindex="0" role="application" style="aspect-ratio: 1.15; touch-action: pan-y pinch-zoom; cursor: grab" aria-label="${t("The eight runs at the corners of a cube. The arrow keys turn it.")}"></canvas></div>
      <div class="pid-tool__side">
        ${FACTORS.map((k) => meter(k, k, `<span class="alias-${k}"></span>`)).join("")}
        <div class="pid-tool__buttons titled"><span>${t("The coefficient for")}</span><div>${FACTORS.map((k) => choice("factor", k, k)).join("")}</div><button type="button" class="pid-tool__play"></button></div>
        <div class="pid-tool__stack"><p class="pid-tool__equation sum"></p>${FACTORS.map((k) => `<p class="pid-tool__equation" aria-hidden="true">${sumOf(RUNS, k)}</p>`).join("")}</div>
      </div>
    </div>
    <p class="pid-tool__key levels"><span class="plain">${t("<b>Blue</b>: {0} is high. <b>Orange</b>: it is low. Gray: not run. The numbers are the results, y. The mark on a bar: from all 8 runs", `<span class="named"></span>`)}</span></p>`;
  const find = (s) => stage.querySelector(s), canvas = find("canvas");
  let design = "all", factor = "A", turn = [...TURN], time = 0, plot;

  function draw() {
    const runs = RUNS.filter(DESIGNS[design]);
    plot = frame(canvas, { x: [-2.35, 2.35], y: [-2.45, 1.85] });
    const { c, ctx } = plot, [yaw, pitch] = turn, [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    const see = ({ A, B, C }) => { const depth = A * sy + C * cy, across = A * cy - C * sy; return [across, B * cp + depth * sp, depth * cp - B * sp]; };  // B is up
    const flat = (p) => see(p).slice(0, 2);
    for (const level of [-1, 1]) {  // the two faces where the chosen factor is low and high
      const [a, b] = OTHER[factor], corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => flat({ [factor]: level, [a]: u, [b]: v }));
      ctx.globalAlpha = 0.14; plot.area(corners, level > 0 ? c.accent : c.ochre); ctx.globalAlpha = 1;
    }
    for (const p of RUNS) for (const k of FACTORS) if (p[k] < 0) plot.line([flat(p), flat({ ...p, [k]: 1 })], c.muted, 1.25);
    for (const k of FACTORS) {  // the name of each axis, beside an edge at the outside of the cube
      const edges = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => flat({ [k]: 0, [OTHER[k][0]]: u, [OTHER[k][1]]: v }));
      const far = k === "B" ? edges.reduce((a, b) => (b[0] < a[0] ? b : a)) : edges.reduce((a, b) => (b[1] < a[1] - 1e-9 ? b : a));
      plot.text(far[0], far[1], k, k === factor ? c.fg : c.muted, k === "B" ? "right" : "center", k === "B" ? [-12, 5] : [0, 24]);
    }
    for (const r of [...RUNS].sort((a, b) => see(b)[2] - see(a)[2])) {
      const [x, y] = flat(r), ran = runs.includes(r), colour = r[factor] > 0 ? c.accent : c.ochre;
      if (ran) plot.dot(x, y, colour, 9); else plot.dot(x, y, c.muted, 4);
      plot.text(x, y, String(r.y), ran ? c.fg : c.muted, x < 0 ? "right" : "left", [x < 0 ? -14 : 14, y < 0 ? 14 : -4]);
    }

    for (const k of FACTORS) {
      const own = coefficient(RUNS, k), estimate = coefficient(runs, k), other = coefficient(RUNS, OTHER[k].join("")) * (design === "minus" ? -1 : 1);
      measure(stage, k, written(estimate, 2), Math.abs(estimate) / LONGEST, Math.abs(own) / LONGEST);
      find(`.alias-${k}`).textContent = design === "all" ? t("{0} is separate: {1}", OTHER[k].join(""), written(other, 2)) : `${k} ${design === "minus" ? "−" : "+"} ${OTHER[k].join("")}: ${written(own, 2)} ${other < 0 ? "−" : "+"} ${Math.abs(other).toFixed(2)}`;
    }
    find(".named").textContent = factor;
    find(".sum").textContent = sumOf(runs, factor);
    for (const [kind, now] of [["design", design], ["factor", factor]]) for (const b of stage.querySelectorAll(`[data-${kind}]`)) b.setAttribute("aria-pressed", b.dataset[kind] === now);
  }
  const spin = (dx, dy) => { turn = [turn[0] + dx, Math.min(1.3, Math.max(-1.3, turn[1] + dy))]; draw(); };
  for (const b of stage.querySelectorAll("[data-design]")) b.addEventListener("click", () => { design = b.dataset.design; draw(); });
  for (const b of stage.querySelectorAll("[data-factor]")) b.addEventListener("click", () => { factor = b.dataset.factor; draw(); });
  const plan = [["all", "A"], ["plus", "A"], ["all", "B"], ["plus", "B"], ["all", "C"], ["plus", "C"]];
  let item = 0;
  const play = autoplay(stage, {
    begin: () => { time = 1e9; },
    step(ms) {
      if ((time += ms) > 2600) { time = 0; item = (item + 1) % plan.length; [design, factor] = plan[item]; }
      turn = [TURN[0] + 0.22 * Math.sin((turn.phase = (turn.phase ?? 0) + ms / 2600)), TURN[1]].reduce((a, v, i) => ((a[i] = v), a), Object.assign([], { phase: turn.phase }));
      draw();
      const box = canvas.getBoundingClientRect();
      return { x: box.width / 2 - 60, y: box.height - 46, above: false };
    },
  });
  turnable(canvas, { by: (dx, dy) => spin(0.011 * dx, 0.009 * dy), begin: () => play.stop() });
  arrows(canvas, (dx, dy) => spin(0.12 * dx, -0.1 * dy));
  draw();
  redrawOn(canvas, draw);
}
