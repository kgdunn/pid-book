// Process capability. The distance from the mean to each specification limit, in units of 3 sigma, gives two ratios.
// Cpk is the smaller of them; PCR is their average, so it does not notice where the mean is. Specification limits of 65
// and 95 cP, and the spreads, are those of the text. By itself the tool moves the mean away and back, then narrows the
// spread: 1.5 sigma off the center at PCR = 2 gives the 3.4 defects per million of the text.

import { arrows, glide, result, slider, t, written } from "./parts.js";
import { tour } from "./play.js";
import { below, density } from "./probability.js";
import { clamp, drag, frame, redrawOn } from "./plot.js";

export const LSL = 65, USL = 95;
const MEAN = [66, 94], SIGMA = [2.5, 10], X = [48, 112], TALL = 3.4, TOP = 2.2;  // rem, for a ratio of 1; a longer bar is cut off

/** Both ratios, PCR, Cpk, and the fraction of the production outside the specification limits. */
export function calculate(mean, sigma) {
  const upper = (USL - mean) / (3 * sigma), lower = (mean - LSL) / (3 * sigma);
  return { upper, lower, pcr: (USL - LSL) / (6 * sigma), cpk: Math.min(upper, lower), outside: below((LSL - mean) / sigma) + below((mean - USL) / sigma) };
}
/** A fraction as the text writes it: in percent, and in parts per million (ppm) once it is rare. */
export const rate = (f) => (f >= 0.0005 ? `${(100 * f).toFixed(f < 0.01 ? 2 : 1)}%` : `${(1e6 * f).toFixed(f < 1e-7 ? 3 : f < 1e-5 ? 1 : 0)} ppm`);

export default function (stage) {
  const term = (key, name, over) => `<div class="${key}"><div class="bar"><output></output><i></i></div><b><span class="fraction"><span>${over}</span><span>${key === "pcr" ? "6σ" : "3σ"}</span></span></b><small class="sum"></small><small><b class="kind"></b></small><small>${name}</small></div>`;
  stage.innerHTML = `<div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
      <canvas data-main tabindex="0" role="application" style="aspect-ratio: var(--wide, 2.4); cursor: ew-resize" aria-label="${t("The distribution of the viscosity between the two specification limits. The left and right arrow keys move the mean, up and down change the spread.")}"></canvas></div>
    <p class="pid-tool__key"><span class="plain">${t("Viscosity [cP]. Orange: outside the specification limits. Each step of the rulers is 3σ")}</span></p>
    <div class="pid-tool__terms">
      ${term("lower", t("from the lower limit to the mean"), "x̿ − LSL")}${term("pcr", t("does not depend on the mean"), "USL − LSL")}${term("upper", t("from the mean to the upper limit"), "USL − x̿")}
    </div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${slider("cap-mean", t("Mean, x̿"), { min: MEAN[0], max: MEAN[1], step: 0.25, value: 80 })}
        ${slider("cap-sigma", t("Standard deviation, σ"), { min: SIGMA[0], max: SIGMA[1], step: 0.25, value: 5 })}
        <div class="pid-tool__buttons"><button type="button" class="center">${t("Center the mean")}</button><button type="button" class="pid-tool__play"></button></div>
      </div>
      <div class="pid-tool__side">
        ${result("cpk", "C<sub>pk</sub>", '<span class="cpk-sum"></span>')}
        ${result("outside", t("Outside the limits"), '<span class="outside-sum"></span>')}
        <p class="pid-tool__hint">${t("Drag the curve to move the mean. ppm: parts per million. Customers usually ask for a C<sub>pk</sub> of at least 1.33.")}</p>
      </div>
    </div>`;
  const canvas = stage.querySelector("canvas"), find = (s) => stage.querySelector(s), [meaning, spreading] = ["#cap-mean", "#cap-sigma"].map(find);
  let mean = 80, sigma = 5, stop = () => {}, plot;

  function draw() {
    const m = calculate(mean, sigma), top = density(0) / SIGMA[0], Y = [-0.3 * top, top * 1.12], level = -0.1 * top;
    plot = frame(canvas, { x: X, y: Y, xTicks: [50, 60, 70, 80, 90, 100, 110] });
    const { c, ctx, px, py } = plot, high = (v) => density((v - mean) / sigma) / sigma, line = (a, b) => Array.from({ length: 241 }, (_, i) => a + ((b - a) * i) / 240).map((v) => [v, high(v)]);
    const fill = (a, b, colour, alpha) => { ctx.globalAlpha = alpha; plot.area([[a, 0], ...line(a, b), [b, 0]], colour); ctx.globalAlpha = 1; };
    fill(LSL, USL, c.accent, 0.25); fill(X[0], LSL, c.ochre, 0.8); fill(USL, X[1], c.ochre, 0.8);
    plot.line([[X[0], 0], [X[1], 0]], c.muted, 1);
    plot.line(line(...X), c.fg, 2);
    for (const [v, name, side] of [[LSL, "LSL", "right"], [USL, "USL", "left"]]) { plot.line([[v, Y[0]], [v, Y[1]]], c.fg, 1.5, [6, 4]); plot.text(v, Y[1], name, c.fg, side, [side === "left" ? 5 : -5, 13]); }
    plot.line([[mean, Y[0]], [mean, high(mean)]], c.accent, 1.5, [2, 4]);
    // A ruler from the mean to each limit, in steps of 3 sigma.
    const same = Math.abs(m.upper - m.lower) < 1e-9;
    for (const [to, own] of [[LSL, !same && m.lower < m.upper], [USL, !same && m.upper < m.lower]]) {
      const way = Math.sign(to - mean), colour = own ? c.ochre : c.accent;
      plot.line([[mean, level], [to, level]], colour, own ? 4 : 2.5);
      for (let v = mean; (to - v) * way >= -1e-9; v += way * 3 * sigma) plot.line([[v, level - 0.05 * top], [v, level + 0.05 * top]], colour, 2);
    }
    plot.ring(mean, 0, c.accent, 8);

    const two = (v) => written(v), s = { lower: [`(${mean} − ${LSL}) / ${3 * sigma}`, m.lower], pcr: [`(${USL} − ${LSL}) / ${6 * sigma}`, m.pcr], upper: [`(${USL} − ${mean}) / ${3 * sigma}`, m.upper] };
    for (const [key, [sum, value]] of Object.entries(s)) {
      const own = key !== "pcr" && !same && value === m.cpk;
      find(`.${key} output`).textContent = two(value);
      find(`.${key} .sum`).textContent = sum;
      find(`.${key} i`).style.cssText = `height: ${TALL * clamp(value, 0, TOP)}rem; background: var(--${own ? "ochre" : key === "pcr" ? "muted" : "accent"})`;
      find(`.${key} .kind`).textContent = key === "pcr" ? t("PCR: average") : same ? t("equal") : own ? t("smaller: Cpk") : t("larger");
    }
    find("output.cpk").textContent = two(m.cpk);
    find(".cpk-sum").textContent = t("the smaller of {0} and {1}", two(m.lower), two(m.upper));
    find("output.outside").textContent = rate(m.outside);
    find(".outside-sum").textContent = `Φ(${written((LSL - mean) / sigma)}) + 1 − Φ(${written((USL - mean) / sigma)})`;
    find('[for="cap-mean"]').textContent = `${mean.toFixed(2).replace(/\.?0+$/, "")} cP`;
    find('[for="cap-sigma"]').textContent = `${sigma.toFixed(2).replace(/\.?0+$/, "")} cP`;
    meaning.value = mean; spreading.value = sigma;
  }
  const quarter = (v) => Math.round(4 * v) / 4;
  function put([a, b]) { mean = quarter(clamp(a, ...MEAN)); sigma = quarter(clamp(b, ...SIGMA)); draw(); }
  for (const s of [meaning, spreading]) s.addEventListener("input", () => { stop(); put([Number(meaning.value), Number(spreading.value)]); });
  find(".center").addEventListener("click", () => { stop(); stop = glide([mean, sigma], [80, sigma], put); });
  let held = 0;
  drag(canvas, {
    grab: (x) => { const v = plot.ix(x); held = mean - v; return Math.abs(v - mean) < Math.max(2.2 * sigma, 6) ? "mean" : null; },
    move: (_, x) => { play.stop(); stop(); put([plot.ix(x) + held, sigma]); },
  });
  arrows(canvas, (dx, dy) => { stop(); put([mean + 0.5 * dx, sigma + 0.25 * dy]); });
  const play = tour(stage, [[80, 5], [87, 5], [80, 5], [80, 2.5], [83.75, 2.5]], {
    now: () => (stop(), [mean, sigma]), put, move: 2200, hold: 2200,
    where: () => ({ x: plot.px(mean), y: plot.py(0.6 * density(0) / sigma), above: true }),
  });
  draw();
  redrawOn(canvas, draw);
}
