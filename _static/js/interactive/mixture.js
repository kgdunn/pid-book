// The proportions of a mixture add up to 1, so none of them changes alone. Raise one ingredient, and the blend moves along
// the dashed line from its corner: the other two shrink, and keep their ratio (the Cox direction of the text).

import { arrows, result, slider, t } from "./parts.js";
import { atThumb, autoplay } from "./play.js";
import { clamp, drag, frame, redrawOn } from "./plot.js";

const START = [0.3, 0.3, 0.4], HIGH = Math.sqrt(3) / 2, NAMES = ["x₁", "x₂", "x₃"];

/** Change ingredient i to `value`; the others keep the ratio that they have in `blend` (equal parts at its own corner). */
export function raise(blend, i, value) {
  const rest = 1 - blend[i];
  return blend.map((v, j) => (j === i ? value : (1 - value) * (rest > 1e-9 ? v / rest : 0.5)));
}
/** Three decimals that add up to exactly 1.000: the largest remainders are rounded up. */
export function rounded(blend) {
  const whole = blend.map((v) => Math.floor(1000 * v + 1e-9)), left = 1000 - whole[0] - whole[1] - whole[2];
  const order = [0, 1, 2].sort((a, b) => (1000 * blend[b] - whole[b]) - (1000 * blend[a] - whole[a]));
  for (let k = 0; k < left; k++) whole[order[k]] += 1;
  return whole.map((v) => (v / 1000).toFixed(3));
}

export default function (stage) {
  stage.innerHTML = `<div class="pid-tool__buttons">${NAMES.map((n, i) => `<button type="button" class="choice" data-which="${i}">${t("Change {0}", n)}</button>`).join("")}</div>
    <div class="pid-tool__grid">
    <div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">${t("Touch or click to take over")}</p>
      <canvas data-main tabindex="0" role="application" style="aspect-ratio: 1.2" aria-label="${t("A triangle with a pure ingredient at each corner, and the blend as a point in it. The up and down arrow keys change the chosen ingredient, left and right choose another.")}"></canvas>
      ${slider("mix-part", '<span class="part-name"></span>', { min: 0, max: 1, step: 0.01, value: 0.3 })}</div>
    <div class="pid-tool__side">
      <p>${t("One blend")}</p>
      <div class="pid-tool__parts" role="img" aria-label="${t("The three proportions as parts of one bar")}">${NAMES.map((n, i) => `<i data-part="${i}"><b></b></i>`).join("")}</div>
      ${NAMES.map((n, i) => result(`x${i}`, `<b style="color: var(--${["accent", "ochre", "third"][i]})">${n}</b>`, "")).join("")}
      ${result("total", t("Their sum"), '<span class="sum"></span>')}
      ${result("ratio", '<span class="ratio-name"></span>', '<span class="ratio-note"></span>')}
      <button type="button" class="pid-tool__play"></button>
    </div></div>
    <p class="pid-tool__hint">${t("Drag the point to start from another blend.")}</p>`;
  const find = (s) => stage.querySelector(s), canvas = find("canvas"), sliding = find("#mix-part");
  let base = [...START], which = 0, blend = [...START], time = 0, plot;  // `base` holds the ratio, also when the blend is at a corner
  const place = ([a, , c]) => [c + a / 2 , a * HIGH];  // x1 at the top, x2 at the bottom left, x3 at the bottom right

  function draw() {
    const wide = canvas.clientWidth / canvas.clientHeight, span = 1.3 * wide * 0.5;
    plot = frame(canvas, { x: [0.5 - span, 0.5 + span], y: [-0.17, 1.13] });
    const { c } = plot, colours = [c.accent, c.ochre, getComputedStyle(canvas).getPropertyValue("--third").trim()], corners = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let v = 0.2; v < 0.99; v += 0.2) for (const i of [0, 1, 2]) {
      const [a, b] = [0, 1, 2].filter((k) => k !== i).map((k) => { const p = [0, 0, 0]; p[i] = v; p[k] = 1 - v; return place(p); });
      plot.line([a, b], c.line, 1);
    }
    plot.line([...corners, corners[0]].map(place), c.fg, 1.75);
    const corner = corners[which], foot = raise(base, which, 0);
    plot.line([place(corner), place(foot)], colours[which], 2, [6, 5]);
    plot.dot(...place(START), c.muted, 4);
    corners.forEach((p, i) => plot.text(...place(p), `${NAMES[i]} = 1`, colours[i], ["center", "right", "left"][i], [[0, -12], [-10, 5], [10, 5]][i]));
    plot.dot(...place(blend), colours[which], 9);

    const shown = rounded(blend), others = [0, 1, 2].filter((k) => k !== which);
    shown.forEach((v, i) => { const part = find(`[data-part="${i}"]`); part.style.flexGrow = Math.max(blend[i], 0.0001); part.style.background = colours[i]; part.firstChild.textContent = blend[i] > 0.08 ? NAMES[i] : ""; find(`output.x${i}`).textContent = v; });
    sliding.value = blend[which];
    find(".part-name").textContent = t("Proportion of {0}", NAMES[which]);
    find('[for="mix-part"]').textContent = blend[which].toFixed(2);
    find("output.total").textContent = "1";
    find(".sum").textContent = shown.join(" + ");
    const [p, q] = others.map((k) => base[k]);
    find(".ratio-name").textContent = `${NAMES[others[0]]} / ${NAMES[others[1]]}`;
    find("output.ratio").textContent = q > 1e-9 ? (p / q).toFixed(2) : "–";
    find(".ratio-note").textContent = t("the same for every {0}", NAMES[which]);
    for (const b of stage.querySelectorAll("[data-which]")) b.setAttribute("aria-pressed", Number(b.dataset.which) === which);
  }
  const change = (value) => { blend = raise(base, which, clamp(value, 0, 1)); draw(); };
  const choose = (i) => { if (blend.every((v) => v < 0.999)) base = [...blend]; which = i; draw(); };
  const put = (x, y) => {  // the nearest blend inside the triangle
    const a = clamp(y / HIGH, 0, 0.98), c = clamp(x - a / 2, 0, 1 - a);
    base = blend = [a, 1 - a - c, c].map((v) => Math.round(v * 100) / 100);
    base[1] = blend[1] = 1 - blend[0] - blend[2];
    draw();
  };
  sliding.addEventListener("input", () => change(Number(sliding.value)));
  for (const b of stage.querySelectorAll("[data-which]")) b.addEventListener("click", () => choose(Number(b.dataset.which)));
  drag(canvas, { grab: (x, y) => { const [a, b] = place(blend); return Math.hypot(x - plot.px(a), y - plot.py(b)) < 34 ? "blend" : null; }, move: (_, x, y) => put(plot.ix(x), plot.iy(y)) });
  arrows(canvas, (dx, dy) => (dy ? change(blend[which] + 0.02 * dy) : choose((which + dx + 3) % 3)));
  autoplay(stage, {
    begin() { time = 0; base = blend = [...START]; which = 0; },
    step(ms) {
      time += ms;
      const round = 7200, part = (time % round) / round, now = Math.floor(time / round) % 3;
      if (now !== which) { base = [...START]; which = now; }
      const own = START[which], swing = Math.sin(2 * Math.PI * part);
      change(Math.round(100 * (own + swing * (swing > 0 ? 0.4 : own - 0.05))) / 100);
      return atThumb(sliding);
    },
  });
  draw();
  redrawOn(canvas, draw);
}
