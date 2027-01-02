// The run length of a Shewhart chart. Ten subgroups are on target, and then the mean shifts by so many sigma. Each new
// subgroup mean is a draw from the shifted distribution, which lies on its side at the right on the same axis: inside
// the limits with probability beta, and outside them, a signal, with 1 - beta. The run length is the number of draws
// until the first one outside. A pink step shows the mean of the process, and where it shifts. The axis is in units of sigma of the raw data, so a larger subgroup pulls the limits in.
// By itself the tool runs one shift after another; a reader's own shift runs until the chart signals.

import { arrows, meter, notches, result, slider, t } from "./parts.js";
import { atThumb, autoplay } from "./play.js";
import { chart, missed } from "./monitoring.js";
import { density } from "./probability.js";
import { clamp, normal, redrawOn, seeded } from "./plot.js";

const START = 10, WINDOW = 30, ROOM = 13, Y = [-3.6, 3.6], SHIFTS = Array.from({ length: 21 }, (_, i) => i / 20);  // a larger shift signals almost at once

/** Beta and the average run length, from the rounded numbers that the tool prints, so that a reader can repeat them. */
export function calculate(shift, n) {
  const beta = missed(shift * Math.sqrt(n)), printed = Number(beta.toFixed(4));
  return { beta, printed, length: 1 / (1 - printed), limit: 3 / Math.sqrt(n) };
}
/** One run: how many subgroups after the shift the chart signals. */
export function run(shift, n, uniform, most = 1e6) {
  for (let k = 1; k <= most; k++) if (Math.abs(shift + normal(uniform) / Math.sqrt(n)) > 3 / Math.sqrt(n)) return k;
  return most;
}

export default function (stage) {
  stage.style = "--beta: var(--accent)";
  stage.innerHTML = `<div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">${t("Touch or click to take over")}</p>
      <canvas data-main tabindex="0" role="application" style="aspect-ratio: var(--wide, 2.2)" aria-label="${t("A Shewhart chart of subgroup means, and at its right the distribution that each new mean comes from. The arrow keys change the shift.")}"></canvas>
      <p class="pid-tool__key"><span class="plain">${t("Subgroup means, in units of σ from the target. Pink: the mean of the process, which shifts after subgroup 10. At the right: the distribution of the subgroup means after the shift")}</span></p>
      ${notches("shewhart-shift", t("Shift of the mean, Δ"), SHIFTS.map((v) => (v % 0.25 ? "" : v)), 15)}</div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${slider("shewhart-n", t("Subgroup size, n"), { min: 1, max: 10, step: 1, value: 4 })}
        <div class="pid-tool__buttons"><button type="button" class="again">${t("Run again")}</button><button type="button" class="pid-tool__play"></button></div>
      </div>
      <div class="pid-tool__side">
        <p class="pid-tool__note one now" style="min-height: 3em" aria-live="polite"></p>
        ${meter("beta", t("β, probability of no signal"), '<span class="beta-sum"></span>')}
        ${result("length", t("Average run length"), '<span class="length-sum"></span>')}
        <p class="pid-tool__hint">${t("β is the blue part of the distribution, inside the limits. Φ is the area of the normal distribution below a value.")}</p>
      </div>
    </div>`;
  const canvas = stage.querySelector("canvas"), find = (s) => stage.querySelector(s), [shifting, size] = ["#shewhart-shift", "#shewhart-n"].map(find), uniform = seeded(8);
  let shift = 0.75, n = 4, values = [], signal = null, lengths = [], request = 0, last = 0, wait = 0, plot;

  function restart() { values = Array.from({ length: START }, () => clamp(normal(uniform), -2.7, 2.7) / Math.sqrt(n)); signal = null; wait = 500; }
  function sample() {
    const v = shift + normal(uniform) / Math.sqrt(n);
    values.push(v);
    if (Math.abs(v) > 3 / Math.sqrt(n)) { signal = values.length - START; lengths = [...lengths, signal].slice(-8); }
  }
  function draw() {
    const { limit, beta, printed, length } = calculate(shift, n), first = Math.max(1, values.length - WINDOW + 2), sd = 1 / Math.sqrt(n);
    plot = chart(canvas, { values, first, count: WINDOW, y: Y, center: 0, limits: [-limit, limit], yTicks: [-3, -2, -1, 0, 1, 2, 3], xLabel: "", yLabel: "x̄", shift: { at: START + 0.5, by: shift }, room: ROOM, radius: 4 });
    const { c, ctx, px, py } = plot, base = first + WINDOW + 0.5, reach = (ROOM - 1.5) / density(0), steps = (a, b) => Array.from({ length: 161 }, (_, i) => a + ((b - a) * i) / 160);
    const curve = (mean, from, to) => steps(from, to).map((v) => [base + reach * density((v - mean) / sd), v]);
    plot.line([[base, Y[0]], [base, Y[1]]], c.line, 1);
    const fill = (from, to, colour, alpha) => { if (to > from) { ctx.globalAlpha = alpha; plot.area([[base, from], ...curve(shift, from, to), [base, to]], colour); ctx.globalAlpha = 1; } };
    fill(Math.max(-limit, Y[0]), Math.min(limit, Y[1]), c.accent, 0.35);
    fill(limit, Y[1], c.ochre, 0.75); fill(Y[0], -limit, c.ochre, 0.75);
    plot.line(curve(0, ...Y), c.muted, 1.25, [3, 3]);
    plot.line(curve(shift, ...Y), c.fg, 1.75);
    for (const v of [-limit, limit]) plot.line([[base, v], [base + ROOM, v]], c.fg, 1.25, [6, 4]);
    if (beta > 0.06) plot.text(base + 0.6, clamp(shift, -limit, limit) * (shift > limit ? 0.75 : 1), "β", c.fg, "left", [0, 4]);
    const v = values.at(-1), i = values.length;
    if (i > START && v < Y[1] && v > Y[0]) plot.line([[i, v], [base + reach * density((v - shift) / sd), v]], signal ? c.ochre : c.accent, 1.25, [2, 3]);

    find(".now").textContent = (signal === null ? (values.length - START === 1 ? t("1 subgroup after the shift, and no signal yet.") : t("{0} subgroups after the shift, and no signal yet.", Math.max(values.length - START, 0))) : signal > 1 ? t("Signal detected after {0} subgroups.", signal) : t("Signal detected after {0} subgroup.", signal))
      + (shift ? "" : ` ${t("There is no shift: a signal is a false alarm.")}`) + (lengths.length ? ` ${t("Last runs: {0}.", lengths.join(", "))}` : "");
    stage.querySelector('[data-meter="beta"] output').textContent = printed.toFixed(4);
    stage.querySelector('[data-meter="beta"] i').style.width = `${100 * beta}%`;
    find(".beta-sum").textContent = `Φ(3 − ${shift} × √${n}) − Φ(−3 − ${shift} × √${n})`;
    find("output.length").textContent = `${length < 10 ? length.toFixed(1) : length.toFixed(0)}`;
    find(".length-sum").textContent = t("1 / (1 − {0}) subgroups", printed.toFixed(4));
    find('[for="shewhart-shift"]').textContent = `${shift} σ`;
    find('[for="shewhart-n"]').textContent = n;
    shifting.value = SHIFTS.indexOf(shift); size.value = n;
  }
  // A subgroup every 0.3 s, and far faster once a run is long; then a rest at the signal.
  function pass(ms, done) {
    wait -= ms;
    while (wait <= 0) {
      if (signal !== null) { done(); return; }
      sample();
      wait += signal !== null ? 1800 : values.length > START + 24 ? 30 : 300;
    }
  }
  function go(stamp) {
    request = 0;
    let over = false;
    pass(Math.min(Math.max(stamp - last, 0), 50), () => (over = true));
    last = stamp;
    if (over) return;
    draw();
    request = requestAnimationFrame(go);
  }
  function start() { restart(); draw(); last = performance.now(); if (!request) request = requestAnimationFrame(go); }
  function change(s, k) { if (s !== shift || k !== n) lengths = []; [shift, n] = [s, k]; start(); }

  shifting.addEventListener("input", () => change(SHIFTS[shifting.value], n));
  size.addEventListener("input", () => change(shift, Number(size.value)));
  find(".again").addEventListener("click", start);
  arrows(canvas, (dx, dy) => change(SHIFTS[clamp(SHIFTS.indexOf(shift) + dx + dy, 0, SHIFTS.length - 1)], n));
  restart();
  const plan = [[0.75, 4], [1, 4], [1, 4], [0.5, 4]];
  let item = 0, from = null, moved = 0;  // the slider moves to its next place, and then a run begins there
  autoplay(stage, {
    begin() { cancelAnimationFrame(request); request = 0; lengths = []; from = null; restart(); wait = 0; },
    step(ms) {
      if (from !== null) {
        const [to, size] = plan[item], part = Math.min((moved += ms) / 700, 1);
        [shift, n] = [Math.round(20 * (from + (to - from) * part)) / 20, size];
        if (part === 1) { from = null; restart(); }
      } else pass(ms, () => {
        const was = [shift, n];
        item = (item + 1) % plan.length;
        if (plan[item].some((v, i) => v !== was[i])) { lengths = []; signal = null; [from, moved] = [shift, 0]; } else restart();
      });
      draw();
      return atThumb(shifting);
    },
  });
  draw();
  redrawOn(canvas, draw);
}
