// Autocorrelated data: a process that does not change, and false alarms all the same. The slider sets phi, the part of
// each deviation that the next one keeps; the random shocks stay the same, and are scaled so that sigma is always 3.
// The limits come from the standard deviation inside the subgroups of 5, which shrinks as phi grows, while that of the
// subgroup means grows. Below zero it is the other way round: high and low values alternate, and the limits are too wide. The same 300 random shocks are drawn at every phi; the long run uses 100 000.

import { arrows, meter, notches, t, written } from "./parts.js";
import { atThumb, tour } from "./play.js";
import { chart } from "./monitoring.js";
import { below } from "./probability.js";
import { clamp, mean, normal, redrawOn, seeded, sum } from "./plot.js";

export const MU = 20, SD = 3, N = 5, A5 = 0.94;  // a_n of the text for n = 5
const SHOWN = 300, MANY = 100000, PHI = Array.from({ length: 37 }, (_, i) => (i - 18) / 20);  // the places of the slider, -0.9 to 0.9

/** So many samples with this phi, from standard normal shocks. */
export function series(shocks, phi) {
  let deviation = SD * shocks[0];
  return shocks.map((z, i) => MU + (i ? (deviation = phi * deviation + SD * Math.sqrt(1 - phi * phi) * z) : deviation));
}
/** The subgroup means, the sigma that the subgroups suggest, and the half-width of the limits. */
export function subgroups(x) {
  const means = [];
  let spreads = 0;
  for (let i = 0; i + N <= x.length; i += N) {  // in place, since a drag of the slider asks for 20 000 of them
    let m = 0, squares = 0;
    for (let k = i; k < i + N; k++) m += x[k] / N;
    for (let k = i; k < i + N; k++) squares += (x[k] - m) ** 2;
    means.push(m); spreads += Math.sqrt(squares / (N - 1));
  }
  const inside = spreads / means.length / A5;
  return { means, inside, half: (3 * inside) / Math.sqrt(N) };
}
/** In the long run: the standard deviation that the limits assume for a mean, the one that it has, and the fraction
    of means outside. All come from the rounded numbers that the tool prints, so that a reader can repeat them. */
export function longRun(shocks, phi) {
  const within = Number((subgroups(series(shocks, phi)).inside * A5).toFixed(2)), two = (v) => Number(v.toFixed(2));
  const assumed = two(within / (A5 * Math.sqrt(N))), alike = sum([1, 2, 3, 4].map((k) => (1 - k / N) * phi ** k));
  const actual = two((SD / Math.sqrt(N)) * Math.sqrt(1 + 2 * alike));
  return { within, assumed, actual, half: 3 * assumed, outside: 2 * below((-3 * assumed) / actual) };
}

export default function (stage) {
  stage.style = "--assumed: var(--accent); --actual: var(--muted); --outside: var(--ochre)";
  stage.innerHTML = `<div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">${t("Touch or click to take over")}</p>
      <canvas data-main tabindex="0" role="application" style="aspect-ratio: var(--wide, 2.3)" aria-label="${t("A chart of 60 subgroup means of a process that does not change, over its 300 samples. The left and right arrow keys change phi.")}"></canvas>
      <p class="pid-tool__key"><span class="plain">${t("Means of subgroups of 5. Gray: the 300 samples. The process does not change: every orange point is a false alarm")}</span></p>
      ${notches("auto-phi", t("Autocorrelation, φ"), PHI.map((v, i) => (i % 6 ? "" : v ? written(v, 1) : 0)), 18)}
      <p class="pid-tool__hint now" style="min-height: 2.8em; margin-top: 0.4rem"></p></div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${meter("outside", t("Means outside the limits"), '<span class="count"></span>')}
        <p class="pid-tool__hint">${t("S̄ is the average standard deviation inside the subgroups, and a<sub>n</sub> is 0.94 for n = 5. Φ is the area of the normal distribution below a value.")}</p>
        <button type="button" class="pid-tool__play"></button>
      </div>
      <div class="pid-tool__side">
        <p><b>${t("Standard deviation of a subgroup mean")}</b></p>
        ${meter("assumed", t("Assumed by the limits"), '<span class="assumed-sum"></span>')}
        ${meter("actual", t("Actual"), t("the limits are 3 × the assumed one from the mean of 20"))}
      </div>
    </div>`;
  const canvas = stage.querySelector("canvas"), find = (s) => stage.querySelector(s), sliding = find("#auto-phi"), uniform = seeded(31);
  const shocks = Array.from({ length: MANY }, () => normal(uniform)), shown = shocks.slice(0, SHOWN), cache = new Map();
  let phi = 0, plot;

  function draw() {
    const round = Math.round(20 * phi) / 20;  // the long run, at the places of the slider
    if (!cache.has(round)) cache.set(round, longRun(shocks, round));
    const m = cache.get(round), x = series(shown, phi), g = subgroups(x), out = g.means.filter((v) => Math.abs(v - MU) > m.half).length;
    plot = chart(canvas, { values: g.means, count: SHOWN / N, y: [MU - 10.5, MU + 10.5], center: MU, limits: [MU - m.half, MU + m.half], yTicks: [11, 14, 17, 20, 23, 26, 29], xLabel: t("subgroup"), faint: x.map((v, i) => [(i + 0.5) / N + 0.5, v]), radius: 3.5 });
    measure("outside", `${(100 * m.outside).toFixed(m.outside < 0.05 ? 1 : 0)}%`, m.outside);
    find(".count").textContent = t("2Φ(−3 × {0} / {1}) in the long run; here {2} of {3}", m.assumed.toFixed(2), m.actual.toFixed(2), out, SHOWN / N);
    measure("assumed", m.assumed.toFixed(2), m.assumed / 3);
    find(".assumed-sum").textContent = `S̄ / (aₙ√n) = ${m.within.toFixed(2)} / (0.94 × √5)`;
    measure("actual", m.actual.toFixed(2), m.actual / 3);
    find(".now").textContent = `${t("deviation = {0} × the deviation before it + a random shock.", round < 0 ? `(${String(round).replace("-", "−")})` : round)} ${round > 0 ? t("A high value tends to be followed by a high one.") : round < 0 ? t("A high value tends to be followed by a low one.") : t("The values are independent of each other.")}`;
    find('[for="auto-phi"]').textContent = String(round).replace("-", "−");
    sliding.value = PHI.indexOf(round);
  }
  function measure(key, text, length) {
    const row = find(`[data-meter="${key}"]`);
    row.querySelector("output").textContent = text;
    row.querySelector("i").style.width = `${100 * clamp(length, 0.004, 1)}%`;
  }
  function put([v]) { phi = clamp(v, PHI[0], PHI.at(-1)); draw(); }
  sliding.addEventListener("input", () => put([PHI[sliding.value]]));  // at once: easing would pull the thumb from under the finger
  arrows(canvas, (dx, dy) => put([Math.round(20 * phi + dx + dy) / 20]));
  tour(stage, [[0], [0.9], [0], [-0.9]], {
    now: () => [phi], put, move: 3000, hold: 2200,
    where: () => atThumb(sliding),
  });
  draw();
  redrawOn(canvas, draw);
}
