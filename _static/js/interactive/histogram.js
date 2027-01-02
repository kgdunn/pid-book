// The width of the bins. Two packaging lines give packages with the same average and the same spread, and one of them has
// two filling machines. Wide bins make the lines look alike, and in narrow ones chance decides the height of a bar: in
// between, line B shows two peaks. The density is a bar's count, divided by the 500 packages and by the width of the bin,
// so the area of all bars stays 1. By itself the tool goes through the widths.

import { arrows, notches, result, t } from "./parts.js";
import { atThumb, autoplay } from "./play.js";
import { clamp, frame, normal, redrawOn, seeded } from "./plot.js";

export const N = 500, WIDTHS = [2, 4, 5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100];
const X = [925, 1275], Y = [-0.0011, 0.0175], EVERY = 750;

/** The mass of each package [g], for line A with one filling machine and line B with two. */
export function packages() {
  const uniform = seeded(6), grams = (v) => Math.round(10 * v) / 10;
  return [Array.from({ length: N }, () => grams(1100 + 50 * normal(uniform))), Array.from({ length: N }, (_, i) => grams(1100 + (i % 2 ? 43 : -43) + 25.5 * normal(uniform)))];
}
/** The count in each bin, as [the lower edge, the count]; the edges are multiples of the width. */
export function bins(values, width) {
  const counts = new Map();
  for (const v of values) { const k = Math.floor(v / width); counts.set(k, (counts.get(k) ?? 0) + 1); }
  return [...counts].sort(([a], [b]) => a - b).map(([k, count]) => [k * width, count]);
}

export default function (stage) {
  const panel = (k) => `<div><canvas ${k ? 'role="img"' : 'data-main tabindex="0" role="application"'} data-line="${k}" aria-label="${t("Histogram of the mass of 500 packages of line {0}.", "AB"[k])}${k ? "" : ` ${t("The left and right arrow keys change the width of the bins.")}`}"></canvas></div>`;
  stage.innerHTML = `<div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">${t("Touch or click to take over")}</p>
      <div class="pid-tool__pair">${panel(0)}${panel(1)}</div>
      <p class="pid-tool__key"><span class="plain">${t("Density, against the mass in grams. Below the axis: each of the 500 packages")}</span></p>
      ${notches("bin-width", t("Width of the bins"), WIDTHS, 12)}</div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${result("count", t("Packages in the orange bar"), '<span class="where"></span>')}
        <p class="pid-tool__hint">${t("Tap a bar to choose it. The counts of all bars add up to 500.")}</p>
        <button type="button" class="pid-tool__play"></button>
      </div>
      <div class="pid-tool__side">
        ${result("relative", t("Relative frequency"), '<span class="relative-sum"></span>')}
        ${result("density", t("Density, per gram"), '<span class="density-sum"></span>')}
      </div>
    </div>`;
  const find = (s) => stage.querySelector(s), canvases = [...stage.querySelectorAll("canvas")], sliding = find("#bin-width"), data = packages();
  let place = 12, chosen = [1, 1050], plots = [], time = 0, down = -1;

  function draw() {
    const width = WIDTHS[place];
    plots = canvases.map((canvas, k) => {
      const plot = frame(canvas, { x: X, y: Y, xTicks: [950, 1000, 1050, 1100, 1150, 1200, 1250].filter((v) => canvas.clientWidth > 300 || v % 100 === 0), yTicks: [[0, "0"], [0.005, ".005"], [0.01, ".010"], [0.015, ".015"]] }), { c, ctx, px } = plot;
      const gap = Math.min(1, 0.15 * (px(width) - px(0))) * (X[1] - X[0]) / (plot.w - 44);  // a pixel between the bars, and less where they are narrow
      for (const [from, count] of bins(data[k], width)) {
        const own = k === chosen[0] && chosen[1] >= from && chosen[1] < from + width, high = count / N / width, [a, b] = [from + gap / 2, from + width - gap / 2].map((v) => clamp(v, ...X));
        ctx.globalAlpha = own ? 1 : 0.8;
        plot.area([[a, 0], [a, high], [b, high], [b, 0]], own ? c.ochre : c.accent);
      }
      ctx.globalAlpha = 0.35;
      for (const v of data[k]) plot.line([[v, -0.0003], [v, -0.001]], c.fg, 1);
      ctx.globalAlpha = 1;
      plot.text(X[0], Y[1], t("Line {0}", "AB"[k]), c.fg, "left", [8, 28]);
      return plot;
    });
    const from = Math.floor(chosen[1] / width) * width, count = bins(data[chosen[0]], width).find(([v]) => v === from)?.[1] ?? 0, relative = count / N;
    find("output.count").textContent = count;
    find(".where").textContent = t("line {0}, from {1} up to {2} g", "AB"[chosen[0]], from, from + width);
    find("output.relative").textContent = relative.toFixed(3);
    find(".relative-sum").textContent = `${count} / ${N}`;
    find("output.density").textContent = (relative / width).toFixed(4);
    find(".density-sum").textContent = `${relative.toFixed(3)} / ${width} g`;
    find('[for="bin-width"]').textContent = `${width} g`;
    sliding.value = place;
  }
  const go = (k) => { place = clamp(k, 0, WIDTHS.length - 1); draw(); };
  sliding.addEventListener("input", () => go(Number(sliding.value)));
  arrows(canvases[0], (dx, dy) => go(place + dx + dy));
  canvases.forEach((canvas, k) => canvas.addEventListener("click", (event) => { chosen = [k, clamp(plots[k].ix(event.offsetX), ...X)]; draw(); }));
  autoplay(stage, {
    begin: () => (time = EVERY),
    step(ms) {
      if ((time += ms) >= EVERY) {
        time = 0;
        if (place + down < 0 || place + down >= WIDTHS.length) down = -down;
        go(place + down);
      }
      return atThumb(sliding);
    },
  });
  draw();
  canvases.forEach((canvas) => redrawOn(canvas, draw));
}
