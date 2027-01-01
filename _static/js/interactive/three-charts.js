// Three charts of the same samples: Shewhart, EWMA and CUSUM. The mean shifts after sample 20, and each chart marks its
// first signal. Above each chart stands how it uses the newest sample: Shewhart that sample alone, EWMA a part of it
// and the rest of its own last value, and CUSUM the sum of all deviations beyond K. The mean of 20 and the sigma of 3
// are those of the text; K is half a sigma and H five. One run is chance, so the average run lengths stand beside it.

import { arrows, notches, slider, written } from "./parts.js";
import { autoplay } from "./play.js";
import { chart, runLength } from "./monitoring.js";
import { clamp, normal, redrawOn, seeded } from "./plot.js";

export const MU = 20, SD = 3, K = 0.5 * SD, H = 5 * SD;
const START = 20, WINDOW = 70, MOST = 180, SHIFTS = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 3], LAMBDAS = [0.05, 0.1, 0.2, 0.3, 0.4, 0.6, 0.8, 1];

/** One sample, with one decimal, so that a reader can repeat what the tool prints. */
const measured = (z) => Math.round(10 * (MU + SD * z)) / 10;
/** What the three charts plot for these samples, and the half-width of the EWMA limits. */
export function calculate(x, lambda) {
  let e = MU, up = 0, down = 0;
  const ewma = [], cusum = [];
  for (const v of x) {
    e = lambda * v + (1 - lambda) * e;
    up = Math.max(0, up + (v - MU) - K); down = Math.max(0, down - (v - MU) - K);
    ewma.push(e); cusum.push([up, down]);
  }
  return { ewma, cusum, half: 3 * SD * Math.sqrt(lambda / (2 - lambda)) };
}

export default function (stage) {
  const row = (key, name, ratio) => `<div class="pid-tool__row ${key}"><p><b>${name}</b> <span class="sum"></span><output></output></p>
      <canvas class="${key}" ${key === "shewhart" ? 'data-main tabindex="0" role="application"' : 'role="img"'} style="aspect-ratio: var(--flat, ${ratio})" aria-label="${name}: a monitoring chart of the same samples.${key === "shewhart" ? " The arrow keys change the shift." : ""}"></canvas></div>`;
  stage.innerHTML = `<div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">Touch or click to take over</p>
      ${row("shewhart", "Shewhart", 5)}${row("ewma", "EWMA", 5)}${row("cusum", "CUSUM", 5)}</div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${notches("three-shift", "Shift of the mean", SHIFTS, 4)}
        ${notches("three-lambda", "λ of the EWMA", LAMBDAS, 1)}
        <div class="pid-tool__buttons"><button type="button" class="again">Run again</button><button type="button" class="pid-tool__play"></button></div>
      </div>
      <div class="pid-tool__side">
        <table class="pid-tool__table"><caption>Samples until a signal, on average</caption>
          <thead><tr><th></th><th>after the shift</th><th>false alarm every</th></tr></thead>
          <tbody>${["Shewhart", "EWMA", "CUSUM"].map((v) => `<tr class="${v.toLowerCase()}"><th>${v}</th><td></td><td></td></tr>`).join("")}</tbody></table>
        <p class="pid-tool__hint">The mean is 20 and σ is 3, as in the text. CUSUM: the tabular form, C⁺ above zero and C⁻ below it, with K = 0.5σ and H = 5σ. Dotted line: the shift.</p>
      </div>
    </div>`;
  const find = (s) => stage.querySelector(s), canvases = ["shewhart", "ewma", "cusum"].map((k) => find(`canvas.${k}`)), [shifting, weighing] = ["#three-shift", "#three-lambda"].map(find), uniform = seeded(23);
  let shift = 1, lambda = 0.1, noise = [], request = 0, last = 0, wait = 0, plot, signals = {}, known = "";

  const samples = () => noise.map((z, i) => measured(z + (i >= START ? shift : 0)));
  const all = () => Object.values(signals).every((v) => v !== null) || noise.length >= START + MOST;
  const outside = (x) => { const m = calculate(x, lambda); return { shewhart: x.map((v) => Math.abs(v - MU) > 3 * SD), ewma: m.ewma.map((v) => Math.abs(v - MU) > m.half), cusum: m.cusum.map(([a, b]) => a > H || b > H) }; };
  function restart() {  // no chart signals before the shift, so that every signal comes after it
    do noise = Array.from({ length: START }, () => normal(uniform)); while (Object.values(outside(samples())).some((out) => out.includes(true)));
    wait = 400;
  }
  function draw() {
    const x = samples(), m = calculate(x, lambda), first = Math.max(1, x.length - WINDOW + 2), t = x.length, common = { first, count: WINDOW, shift: START + 0.5, radius: 2.6 };
    const after = (out) => { const i = out.findIndex((v, k) => k >= START && v); return i < 0 ? null : i + 1 - START; };
    signals = Object.fromEntries(Object.entries(outside(x)).map(([key, out]) => [key, after(out)]));
    plot = chart(canvases[0], { ...common, values: x, y: [MU - 4.4 * SD, MU + 4.4 * SD], center: MU, limits: [MU - 3 * SD, MU + 3 * SD], yTicks: [11, 20, 29] });
    const wide = 1.75 * m.half;
    const second = chart(canvases[1], { ...common, values: m.ewma.map((v) => clamp(v, MU - wide, MU + wide)), y: [MU - wide, MU + wide], center: MU, limits: [MU - m.half, MU + m.half], yTicks: [MU - m.half, MU, MU + m.half].map((v) => [v, v.toFixed(1)]) });
    const sums = [0, 1].map((k) => m.cusum.map((v) => (k ? -1 : 1) * Math.min(v[k], 1.75 * H) || 0));
    const third = chart(canvases[2], { ...common, values: sums, y: [-1.75 * H, 1.75 * H], center: 0, limits: [-H, H], names: ["−H", "H"], yTicks: [-H, 0, H] });
    for (const [p, key] of [[plot, "shewhart"], [second, "ewma"], [third, "cusum"]]) {
      const at = signals[key] === null ? null : START + signals[key];
      if (at !== null && at >= first) { const { ctx, c } = p; ctx.globalAlpha = 0.22; p.area([[at - 0.5, p.iy(p.h - 26)], [t + 0.5, p.iy(p.h - 26)], [t + 0.5, p.iy(10)], [at - 0.5, p.iy(10)]], c.ochre); ctx.globalAlpha = 1; }
      const out = find(`.${key} output`);
      out.textContent = signals[key] === null ? "no signal yet" : `signal after ${signals[key]}`;
      out.classList.toggle("signal", signals[key] !== null);
    }
    // How each chart uses the newest sample, in the symbols of the text.
    const v = x.at(-1).toFixed(1), rest = Number((1 - lambda).toFixed(2)), before = (t > 1 ? m.ewma[t - 2] : MU).toFixed(2), [up] = m.cusum[t - 1], [was] = t > 1 ? m.cusum[t - 2] : [0];
    find(".shewhart .sum").textContent = `x = ${v}`;
    find(".ewma .sum").textContent = `${lambda} × ${v} + ${rest} × ${before} = ${(lambda * v + rest * before).toFixed(2)}`;
    find(".cusum .sum").textContent = `C⁺ = ${was.toFixed(1)} + (${v} − 20) − 1.5${up > 0 ? ` = ${up.toFixed(1)}` : " < 0, so 0"}`;
    if (known !== `${shift} ${lambda}`) {  // the averages
      known = `${shift} ${lambda}`;
      const short = (a) => (a < 10 ? a.toFixed(1) : a.toFixed(0)), of = { shewhart: (d) => runLength.shewhart(d), ewma: (d) => runLength.ewma(d, lambda), cusum: (d) => runLength.cusum(d) };
      const delays = Object.values(of).map((f) => f(shift)), best = Math.min(...delays);
      Object.entries(of).forEach(([key, f], i) => {
        const [a, b] = stage.querySelectorAll(`tr.${key} td`);
        a.textContent = shift ? short(delays[i]) : "–"; b.textContent = short(f(0));
        a.classList.toggle("best", shift > 0 && delays[i] < 1.02 * best);
      });
      find('[for="three-shift"]').textContent = `${shift} σ`;
      find('[for="three-lambda"]').textContent = lambda;
      shifting.value = SHIFTS.indexOf(shift); weighing.value = LAMBDAS.indexOf(lambda);
    }
  }
  function pass(ms, done) {  // five or six samples a second, far faster in a long run, and a rest when all three have signalled
    wait -= ms;
    while (wait <= 0) {
      if (all()) { done(); return; }
      noise.push(normal(uniform));
      draw();
      wait += all() ? 2600 : noise.length > START + 50 ? 35 : 180;
    }
  }
  function go(stamp) {
    request = 0;
    let over = false;
    pass(Math.min(Math.max(stamp - last, 0), 50), () => (over = true));
    last = stamp;
    if (!over) request = requestAnimationFrame(go);
  }
  function start() { restart(); draw(); last = performance.now(); if (!request) request = requestAnimationFrame(go); }

  shifting.addEventListener("input", () => { shift = SHIFTS[shifting.value]; start(); });
  weighing.addEventListener("input", () => { lambda = LAMBDAS[weighing.value]; draw(); });  // the same samples, weighed in another way
  find(".again").addEventListener("click", start);
  arrows(canvases[0], (dx, dy) => { shift = SHIFTS[clamp(SHIFTS.indexOf(shift) + dx + dy, 0, SHIFTS.length - 1)]; start(); });
  restart();
  const plan = [1, 0.5, 3];
  let item = 0;
  autoplay(stage, {
    begin() { cancelAnimationFrame(request); request = 0; restart(); wait = 0; draw(); },
    step(ms) {
      pass(ms, () => { item = (item + 1) % plan.length; shift = plan[item]; restart(); draw(); });
      return { x: plot.px(Math.min(noise.length + 1, WINDOW)), y: plot.py(MU + 3 * SD) + canvases[0].offsetTop, above: false };
    },
  });
  draw();
  canvases.forEach((c) => redrawOn(c, draw));
}
