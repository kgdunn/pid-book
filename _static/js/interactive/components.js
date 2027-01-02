// How many components? R2 rises with every one. Q2 rises and then falls, if each left-out value is predicted without using that
// value, and its top says where to stop. The more noise, the earlier the weaker components drown in it. Predicted from its own
// row, a left-out value helps to predict itself, and Q2 rises like R2: the caution of the text. The numbers come from
// process-improve (tools/make_components_data.py).

import { arrows, notches, result, t, written } from "./parts.js";
import { atThumb, autoplay } from "./play.js";
import { frame, redrawOn } from "./plot.js";
import { NOISE, SETS } from "./components-data.js";

export const TRUE = 3;
/** The number of components with the largest value; the last of equals, since the row-wise Q2 still rises where it says 100%. */
export const best = (q2) => q2.lastIndexOf(Math.max(...q2)) + 1;
/** In how many of the data sets at this level of noise the top is at 1, 2, ... components. */
export const counts = (level, way) => SETS[level][0][0].map((_, a) => SETS[level].filter((s) => best(s[way]) === a + 1).length);

export default function (stage) {
  stage.innerHTML = `<div class="pid-tool__buttons titled"><span>${t("A left-out value is predicted")}</span><div><button type="button" class="choice" data-way="1">${t("from the other values")}</button><button type="button" class="choice" data-way="2">${t("also from itself")}</button></div></div>
    <div class="pid-tool__grid">
      <div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas class="bars" data-main tabindex="0" role="application" style="aspect-ratio: 1.35" aria-label="${t("R² and Q² with one to seven components. The left and right arrow keys change the noise, up and down choose another data set.")}"></canvas>
        <p class="pid-tool__axis">${t("Number of components")}</p>
        ${notches("cv-noise", t("Noise, as a standard deviation"), NOISE.map((v) => v.toFixed(1)), 0)}</div>
      <div class="pid-tool__side">
        <p class="pid-tool__key bars"><span class="r2">R²</span><span class="q2">Q²</span></p>
        ${result("top", t("Q² is highest at"), '<span class="values"></span>')}
        <p>${t("20 data sets with this noise, by where their Q² is highest")}</p>
        <canvas class="counts" role="img" style="aspect-ratio: 1.9" aria-label="${t("How many of the 20 data sets have their highest Q² at each number of components")}"></canvas>
        <p class="pid-tool__axis">${t("Number of components")}</p>
        <div class="pid-tool__buttons"><button type="button" class="another">${t("Another data set")}</button><button type="button" class="reveal" aria-pressed="false">${t("Reveal true number")}</button><button type="button" class="pid-tool__play"></button></div>
      </div>
    </div>`;
  const find = (s) => stage.querySelector(s), bars = find(".bars[data-main]"), tally = find("canvas.counts"), noise = find("#cv-noise");
  let level = 0, set = 0, way = 1, open = false, shown = null, moving = 0;

  function draw() {
    const target = SETS[level][set], values = shown ?? [target[0], target[way]], top = best(target[way]);
    const plot = frame(bars, { x: [0.4, 7.6], y: [-52, 116], xTicks: [], yTicks: [-50, 0, 50, 100].map((v) => [v, written(v, 0)]) }), { c, ctx, px, py } = plot, violet = getComputedStyle(bars).getPropertyValue("--fourth").trim();
    if (open) plot.area([[TRUE - 0.48, -52], [TRUE + 0.48, -52], [TRUE + 0.48, 116], [TRUE - 0.48, 116]], c.soft);
    for (let a = 1; a <= 7; a++) {
      values.forEach((row, i) => {
        const v = Math.max(row[a - 1], -52), left = a - 0.4 + 0.4 * i;
        ctx.globalAlpha = i && a !== top ? 0.5 : 1;
        plot.area([[left, 0], [left + 0.38, 0], [left + 0.38, v], [left, v]], [c.accent, violet][i]);
        ctx.globalAlpha = 1;
      });
      ctx.fillStyle = c.muted; ctx.textAlign = "center"; ctx.fillText(a, px(a), bars.clientHeight - 8);
    }
    plot.line([[0.4, 0], [7.6, 0]], c.muted, 1.5);
    ctx.textAlign = "left"; ctx.fillStyle = c.fg; ctx.fillText(t("Percent"), px(0.4) + 4, 12);
    const y = Math.max(values[1][top - 1], 0);
    plot.text(top + 0.19, y, "▼", violet, "center", [0, -5]);
    if (open) plot.text(TRUE, -52, t("true number"), c.accent, "center", [0, -8]);

    const many = counts(level, way), chart = frame(tally, { x: [0.4, 7.6], y: [0, 22], xTicks: [], yTicks: [0, 10, 20] });
    if (open) chart.area([[TRUE - 0.48, 0], [TRUE + 0.48, 0], [TRUE + 0.48, 22], [TRUE - 0.48, 22]], c.soft);
    many.forEach((n, i) => {
      if (n) chart.area([[i + 0.65, 0], [i + 1.35, 0], [i + 1.35, n], [i + 0.65, n]], violet);
      if (n && n < 20) chart.text(i + 1, n, String(n), c.fg, "center", [0, -4]);
      chart.ctx.fillStyle = c.muted; chart.ctx.textAlign = "center"; chart.ctx.fillText(i + 1, chart.px(i + 1), tally.clientHeight - 8);
    });
    noise.value = level;
    find('[for="cv-noise"]').textContent = NOISE[level].toFixed(1);
    find("output.top").textContent = top === 1 ? t("{0} component", 1) : t("{0} components", top);
    find(".values").textContent = t("there R² is {0}% and Q² is {1}%", target[0][top - 1], written(target[way][top - 1], 0));
    for (const b of stage.querySelectorAll("[data-way]")) b.setAttribute("aria-pressed", Number(b.dataset.way) === way);
    find(".reveal").setAttribute("aria-pressed", open);
  }
  /** Change something, and let the bars glide to their new heights. */
  function change(what) {
    const from = shown ?? [SETS[level][set][0], SETS[level][set][way]], began = performance.now();
    cancelAnimationFrame(moving);
    what();
    const to = [SETS[level][set][0], SETS[level][set][way]];
    (function go(now) {
      const f = Math.min(Math.max((now - began) / 350, 0), 1);
      shown = f < 1 ? to.map((row, i) => row.map((v, k) => from[i][k] + f * (v - from[i][k]))) : null;
      draw();
      if (f < 1) moving = requestAnimationFrame(go);
    })(began);
  }
  const to = (n) => n !== level && change(() => (level = n));
  noise.addEventListener("input", () => to(Number(noise.value)));
  for (const b of stage.querySelectorAll("[data-way]")) b.addEventListener("click", () => change(() => (way = Number(b.dataset.way))));
  find(".another").addEventListener("click", () => change(() => (set = (set + 1) % 20)));
  find(".reveal").addEventListener("click", () => { open = !open; draw(); });
  arrows(bars, (dx, dy) => (dy ? change(() => (set = (set + dy + 20) % 20)) : to(Math.min(Math.max(level + dx, 0), NOISE.length - 1))));
  let time = 0, up = 1;
  autoplay(stage, {
    begin() { time = 0; if (level === NOISE.length - 1) up = -1; to(level + up); },
    step(ms) {
      time += ms;
      if (time > 1900) { time = 0; if (level + up < 0 || level + up >= NOISE.length) up = -up; to(level + up); }
      return atThumb(noise);
    },
  });
  draw();
  redrawOn(bars, draw); redrawOn(tally, draw);
}
