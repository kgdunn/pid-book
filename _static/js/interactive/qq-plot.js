// How a q-q plot is made, and what it shows. Each point has its place from two calculations: across, the value of z that
// has an area of (i - 0.5) / N to its left, and up, the data value. Both are standardized, as in the text, and no value is
// shown in its own units: a reader found a mixture of the two hard to follow. So the normal distribution lies
// below the plot, on the same axis, and the histogram of the data beside it. The ten yields are those of the text; the
// samples A to D have 50 values each, and the reader finds out which of them comes from a normal distribution.

import { arrows, result, slider, t, written } from "./parts.js";
import { atThumb, autoplay } from "./play.js";
import { density, inverse } from "./probability.js";
import { clamp, frame, mean, normal, redrawOn, seeded, sum } from "./plot.js";

export const YIELDS = [86.2, 85.7, 71.9, 95.3, 77.1, 71.4, 68.9, 78.9, 86.9, 78.4];
export const X = [-4.9, 2.75], Y = [-5.6, 4.05], LEFT = -2.75, FLOOR = -3.4;  // the q-q plot itself is to the right of LEFT and above FLOOR
const REVEALED = { A: t("Sample A comes from a uniform distribution: no tails."), B: t("Sample B comes from a normal distribution."), C: t("Sample C comes from a distribution with a long right tail."), D: t("Sample D comes from a distribution with two long tails.") };
/** What the tool says of a sample, before and after its distribution is revealed. */
const says = (k, open) => k === "yields" ? t("The ten batch yields of the text, standardized.") : open ? REVEALED[k] : t("Sample {0}: 50 standardized values. Does it come from a normal distribution?", k);

/** The values of each sample, sorted. The seed is one for which 50 values show their distribution well. */
export function samples(seed = 26470) {
  const uniform = seeded(seed), fifty = (draw) => Array.from({ length: 50 }, () => Math.round(10 * draw()) / 10).sort((a, b) => a - b), z = () => normal(uniform);
  return {
    yields: [...YIELDS].sort((a, b) => a - b),
    A: fifty(() => 50 + 34 * (uniform() - 0.5)),
    B: fifty(() => 50 + 10 * z()),
    C: fifty(() => 36 + 11.5 * Math.exp(0.75 * z())),
    D: fifty(() => { const v = z(); return 50 + 6 * v * Math.exp(0.22 * v * v); }),
  };
}
/** The points of the q-q plot of sorted values, and half the height of the 95% envelope at each (as car::qqPlot in R). */
export function calculate(values) {
  const n = values.length, m = mean(values), s = Math.sqrt(sum(values.map((v) => (v - m) ** 2)) / (n - 1));
  return { n, mean: m, sd: s, points: values.map((value, i) => {
    const area = (i + 0.5) / n, z = inverse(area);
    return { value, area, z, actual: (value - m) / s, half: (inverse(0.975) / density(z)) * Math.sqrt((area * (1 - area)) / n) };
  }) };
}

export default function (stage) {
  const data = samples(), choices = Object.keys(data).map((k) => `<button type="button" class="choice" data-sample="${k}">${k === "yields" ? t("Ten yields") : k}</button>`).join("");
  stage.innerHTML = `<div class="pid-tool__buttons">${choices}</div>
    <div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">${t("Touch or click to take over")}</p>
      <canvas data-main tabindex="0" role="application" style="aspect-ratio: var(--wide, 1.5)" aria-label="${t("A q-q plot, with the histogram of the data at its left and the normal distribution below it. The left and right arrow keys go from point to point.")}"></canvas>
      ${slider("qq-point", t("Point, from the smallest value to the largest"), { min: 1, max: 10, step: 1, value: 1 })}</div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${result("across", t("Across: theoretical quantile"), '<span class="across-sum"></span>')}
        ${result("up", t("Up: standardized value"), '<span class="up-sum"></span>')}
      </div>
      <div class="pid-tool__side">
        <div class="pid-tool__buttons"><button type="button" class="reveal" aria-pressed="false">${t("Reveal true distribution")}</button><button type="button" class="pid-tool__play"></button></div>
        <div class="pid-tool__stack"><p class="pid-tool__note one answer" aria-live="polite"></p>${Object.keys(data).flatMap((k) => [false, true].map((shown) => `<p class="pid-tool__note one" aria-hidden="true">${says(k, shown)}</p>`)).join("")}</div>
        <p class="pid-tool__hint">${t("If the data are normal, the points follow the line. Those outside the dashed 95% envelope are orange.")}</p>
      </div>
    </div>`;
  const canvas = stage.querySelector("canvas"), find = (s) => stage.querySelector(s), sliding = find("#qq-point"), made = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, calculate(v)]));
  let name = "yields", at = 0, open = false, time = 0;

  function draw() {
    const m = made[name], p = m.points[at], ticks = [-2, -1, 0, 1, 2];
    const plot = frame(canvas, { x: X, y: Y, xTicks: [], yTicks: [] }), { c, ctx, px, py } = plot, pink = getComputedStyle(canvas).getPropertyValue("--mean").trim();
    const ground = Y[0] + 17 / (py(0) - py(1));  // the lower end of the grid: below it is a line for the numbers, and one for the name of the axis
    for (const v of ticks) { plot.line([[v, ground], [v, Y[1]]], c.line, 1); plot.text(v, ground, written(v, 0), c.muted, "center", [0, 15]); }
    for (const v of [...ticks, 3]) { plot.line([[X[0], v], [X[1], v]], c.line, 1); plot.text(X[0], v, written(v, 0), c.muted, "right", [-6, 4]); }
    // The histogram of the data, on its side, and the normal distribution: their bases are the edges of the q-q plot.
    const step = m.n > 20 ? 0.5 : 1, deep = m.n > 20 ? 1.9 / 0.55 : 1.9 / 0.6;
    for (let low = -4; low < 4; low += step) {
      const count = m.points.filter((q) => q.actual >= low && q.actual < low + step).length, out = LEFT - Math.min((count / m.n / step) * deep, 2.1), gap = 1.5 / (py(0) - py(1));
      if (count) { ctx.globalAlpha = 0.75; plot.area([[LEFT, low + gap], [out, low + gap], [out, low + step - gap], [LEFT, low + step - gap]], c.accent); ctx.globalAlpha = 1; }
    }
    const base = ground + 0.12, curve = (a, b) => Array.from({ length: 101 }, (_, i) => a + ((b - a) * i) / 100).map((v) => [v, base + (density(v) / density(0)) * 0.88 * (FLOOR - base)]);
    ctx.globalAlpha = 0.5; plot.area([[LEFT, base], ...curve(LEFT, p.z), [p.z, base]], pink); ctx.globalAlpha = 1;
    plot.line(curve(LEFT, X[1]), c.fg, 1.75);
    if (open && name !== "yields") plot.line(Array.from({ length: 161 }, (_, i) => -4 + i / 20).filter((v) => v < Y[1]).map((v) => [LEFT - population(name, m, v) * deep, v]), c.fg, 1.75);
    plot.line([[LEFT, FLOOR], [LEFT, Y[1]]], c.muted, 1.25); plot.line([[LEFT, FLOOR], [X[1], FLOOR]], c.muted, 1.25);
    ctx.save();
    ctx.beginPath(); ctx.rect(px(LEFT), py(Y[1]), px(X[1]) - px(LEFT), py(FLOOR) - py(Y[1])); ctx.clip();
    ctx.globalAlpha = 0.13; plot.area([...m.points.map((q) => [q.z, q.z + q.half]), ...[...m.points].reverse().map((q) => [q.z, q.z - q.half])], c.accent); ctx.globalAlpha = 1;
    for (const side of [1, -1]) plot.line(m.points.map((q) => [q.z, q.z + side * q.half]), c.ochre, 1.5, [6, 4]);  // dashed, as in the figures of the text
    plot.line([[-4, -4], [4, 4]], c.fg, 1.25);
    for (const q of m.points) plot.dot(q.z, q.actual, Math.abs(q.actual - q.z) > q.half ? c.ochre : c.accent, m.n > 20 ? 4 : 5);
    ctx.restore();
    // The chosen point, from its area below and its value at the left.
    plot.line([[p.z, base], [p.z, p.actual], [LEFT, p.actual]], pink, 2);
    plot.dot(LEFT, p.actual, pink, 4); plot.ring(p.z, p.actual, pink, 6);
    plot.text(LEFT, base, t("area {0}", p.area.toFixed(2)), pink, "right", [-8, -2]);
    plot.text(LEFT, Y[1], t("Standardized value"), c.fg, "left", [8, 14]); plot.text((LEFT + X[1]) / 2, Y[0], t("Theoretical quantile"), c.fg, "center", [0, 16]);

    sliding.max = m.n; sliding.value = at + 1;
    find('[for="qq-point"]').textContent = t("{0} of {1}", at + 1, m.n);
    find("output.across").textContent = written(p.z);
    find(".across-sum").textContent = t("area to its left: ({0} − 0.5) / {1} = {2}", at + 1, m.n, p.area.toFixed(2));
    find("output.up").textContent = written(p.actual);
    find(".up-sum").textContent = t("number {0} of {1}, from small to large", at + 1, m.n);
    find(".answer").textContent = says(name, open);
    find(".reveal").disabled = name === "yields"; find(".reveal").setAttribute("aria-pressed", open);
    for (const b of stage.querySelectorAll("[data-sample]")) b.setAttribute("aria-pressed", b.dataset.sample === name);
  }
  const pick = (k) => { const part = (at + 0.5) / made[name].n; [name, open] = [k, false]; at = clamp(Math.floor(part * made[k].n), 0, made[k].n - 1); draw(); };
  for (const b of stage.querySelectorAll("[data-sample]")) b.addEventListener("click", () => pick(b.dataset.sample));
  sliding.addEventListener("input", () => { at = Number(sliding.value) - 1; draw(); });
  find(".reveal").addEventListener("click", () => { open = !open; draw(); });
  arrows(canvas, (dx, dy) => { const { n } = made[name]; at = (at + dx + dy + n) % n; draw(); });  // after the last point comes the first
  const order = Object.keys(data);
  autoplay(stage, {
    begin: () => (time = 1e9),
    step(ms) {
      const n = made[name].n;
      if ((time += ms) > (at === n - 1 ? 1600 : n > 20 ? 110 : 700)) {
        time = 0;
        if (at === n - 1) { name = order[(order.indexOf(name) + 1) % order.length]; open = false; at = 0; } else at += 1;
        draw();
      }
      return atThumb(sliding);
    },
  });
  draw();
  redrawOn(canvas, draw);
}

/** The density of the distribution that a sample comes from, at a standardized value of that sample. */
export function population(name, m, standardized) {
  const x = m.mean + m.sd * standardized, scaled = (f) => m.sd * f;
  if (name === "A") return Math.abs(x - 50) < 17 ? scaled(1 / 34) : 0;
  if (name === "B") return scaled(density((x - 50) / 10) / 10);
  if (name === "C") return x <= 36 ? 0 : scaled(density(Math.log((x - 36) / 11.5) / 0.75) / (0.75 * (x - 36)));
  const g = (v) => 50 + 6 * v * Math.exp(0.22 * v * v);  // D: find the normal value behind it, then the density by the slope
  let low = -6, high = 6;
  for (let k = 0; k < 40; k++) { const mid = (low + high) / 2; if (g(mid) < x) low = mid; else high = mid; }
  return scaled(density(low) / ((g(low + 1e-4) - g(low - 1e-4)) / 2e-4));
}
