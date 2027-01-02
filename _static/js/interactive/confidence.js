// What the level of confidence means. The same experiment 1000 times, each with its own interval for the mean. The truth
// is known here, so the intervals that miss it can be counted. A higher level gives wider intervals, of which fewer miss.
// The first sample is the one of the text, nine values of the viscosity. With 1.96 of the normal distribution in the
// place of the value of the t-distribution, more intervals miss than the level says, above all when n is small.

import { arrows, measure, meter, notches, result, slider, t } from "./parts.js";
import { atThumb, tour } from "./play.js";
import { inverse, tBelow } from "./probability.js";
import { clamp, frame, mean, normal, redrawOn, seeded, sum } from "./plot.js";

export const VISCOSITY = [23, 19, 17, 18, 24, 26, 21, 14, 18], MU = 21, SIGMA = 3.5, LEVELS = [50, 80, 90, 95, 99, 99.9];
const MANY = 1000, MOST = 30, ROWS = 40, X = [10, 32];

/** 1000 samples, each as its average and its standard deviation, for so many values in a sample. */
export function experiments(n) {
  const uniform = seeded(15);
  return Array.from({ length: MANY }, (_, k) => {
    const drawn = Array.from({ length: MOST }, () => MU + SIGMA * normal(uniform)), x = k === 0 && n === VISCOSITY.length ? VISCOSITY : drawn.slice(0, n), m = mean(x);
    return { mean: m, sd: Math.sqrt(sum(x.map((v) => (v - m) ** 2)) / (n - 1)) };
  });
}
/** The number of standard errors to each side, for this level [%]. */
export const critical = (level, n, known = false) => inverse(1 - (1 - level / 100) / 2, known ? undefined : (v) => tBelow(v, n - 1));

export default function (stage) {
  stage.style = "--missed: var(--ochre)";
  stage.innerHTML = `<div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">${t("Touch or click to take over")}</p>
      <canvas data-main tabindex="0" role="application" style="aspect-ratio: var(--tall, 1.9)" aria-label="${t("Forty of the 1000 confidence intervals, one below the other, with the true mean as a vertical line. The left and right arrow keys change the level of confidence.")}"></canvas>
      <p class="pid-tool__key"><span class="plain">${t("The first 40 of 1000 intervals for the mean viscosity; the top one is that of the text. Orange: it misses the true mean")}</span></p>
      ${notches("ci-level", t("Level of confidence [%]"), LEVELS, 3)}</div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${slider("ci-n", t("Values in each sample, n"), { min: 2, max: MOST, step: 1, value: 9 })}
        <p>${t("The value of c comes from the")}</p>
        <div class="pid-tool__buttons"><button type="button" class="choice" data-known="">${t("t-distribution")}</button><button type="button" class="choice" data-known="1">${t("normal distribution")}</button></div>
        <button type="button" class="pid-tool__play"></button>
      </div>
      <div class="pid-tool__side">
        ${meter("missed", t("Intervals that miss"), '<span class="rate"></span>')}
        ${result("interval", t("The top interval"), '<span class="interval-sum"></span>')}
      </div>
    </div>`;
  const canvas = stage.querySelector("canvas"), find = (s) => stage.querySelector(s), [levelling, sizing] = ["#ci-level", "#ci-n"].map(find);
  let place = 3, n = 9, known = false, runs = experiments(n);

  function draw() {
    // Between two places of the slider the intervals are between theirs: only the play goes there.
    const low = Math.floor(place), c = [low, Math.min(low + 1, LEVELS.length - 1)].map((k) => critical(LEVELS[k], n, known)), times = c[0] + (place - low) * (c[1] - c[0]);
    const near = Math.round(place), level = LEVELS[near], own = critical(level, n, known), plot = frame(canvas, { x: X, y: [ROWS, -2], xTicks: [12, 15, 18, 21, 24, 27, 30] }), half = (r, errors) => (errors * r.sd) / Math.sqrt(n);
    runs.slice(0, ROWS).forEach((r, row) => {
      const h = half(r, times), colour = Math.abs(r.mean - MU) > h ? plot.c.ochre : plot.c.accent, y = row ? row : -0.6;
      plot.line([[Math.max(r.mean - h, X[0]), y], [Math.min(r.mean + h, X[1]), y]], colour, row ? 2 : 5);
      plot.dot(r.mean, y, colour, row ? 2.5 : 5);
    });
    plot.line([[MU, ROWS], [MU, -2]], plot.c.fg, 1.75, [7, 5]);
    const missed = runs.filter((r) => Math.abs(r.mean - MU) > half(r, own)).length, [top] = runs, h = half(top, own);
    measure(stage, "missed", `${(missed / 10).toFixed(1)}%`, missed / MANY);
    find(".rate").textContent = t("{0} of {1}; the level says {2}%", missed, MANY, Number((100 - level).toFixed(1)));
    find("output.interval").textContent = t("{0} to {1}", (top.mean - h).toFixed(1), (top.mean + h).toFixed(1));
    find(".interval-sum").textContent = `x̄ ± c s/√n = ${top.mean.toFixed(1)} ± ${own.toFixed(2)} × ${top.sd.toFixed(2)} / √${n}`;
    find('[for="ci-level"]').textContent = `${level}%`;
    find('[for="ci-n"]').textContent = n;
    levelling.value = near; sizing.value = n;
    for (const b of stage.querySelectorAll("[data-known]")) b.setAttribute("aria-pressed", Boolean(b.dataset.known) === known);
  }
  levelling.addEventListener("input", () => { place = Number(levelling.value); draw(); });
  sizing.addEventListener("input", () => { n = Number(sizing.value); runs = experiments(n); draw(); });
  for (const b of stage.querySelectorAll("[data-known]")) b.addEventListener("click", () => { known = Boolean(b.dataset.known); draw(); });
  arrows(canvas, (dx, dy) => { place = clamp(Math.round(place) + dx + dy, 0, LEVELS.length - 1); draw(); });
  tour(stage, [[3], [1], [4]], {
    now: () => [place], put: ([v]) => { place = v; draw(); }, move: 2200, hold: 2400,
    where: () => atThumb(levelling), end: () => { place = Math.round(place); requestAnimationFrame(draw); },
  });
  draw();
  redrawOn(canvas, draw);
}
