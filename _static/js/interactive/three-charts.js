// Three charts of the same samples: Shewhart, EWMA and CUSUM. The reader sets when the mean shifts and by how much, and
// each chart stops at its first signal after that. The slider for the time of the shift lies along the axis of the charts,
// and the line of the shift can be dragged on each of them. Above each chart stands how it uses the newest sample:
// Shewhart that sample alone, EWMA a part of it and the rest of its own last value, and CUSUM the sum of all
// deviations beyond K. The shift is always up, so only C+ is drawn. The mean of 20 and the sigma of 3 are those of the
// text; K is half a sigma and H five.
// One run is chance, so the average run lengths stand beside it.

import { arrows, between, notches, t } from "./parts.js";
import { atThumb, autoplay } from "./play.js";
import { chart, runLength } from "./monitoring.js";
import { clamp, drag, normal, redrawOn, seeded } from "./plot.js";

export const MU = 20, SD = 3, K = 0.5 * SD, H = 5 * SD;
const COUNT = 100, WHEN = [5, 80], SIZES = Array.from({ length: 21 }, (_, i) => i / 20), LAMBDAS = [0.05, 0.1, 0.2, 0.3, 0.4, 0.6, 0.8, 1];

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
    if (up > H) up = 0;  // as the text does after a signal
    if (down > H) down = 0;
  }
  return { ewma, cusum, half: 3 * SD * Math.sqrt(lambda / (2 - lambda)) };
}

export default function (stage) {
  const row = (key, name) => `<div class="pid-tool__row ${key}"><p><b>${name}</b> <span class="sum"></span><output></output></p>
      <canvas class="${key}" ${key === "shewhart" ? 'data-main tabindex="0" role="application"' : 'role="img"'} style="aspect-ratio: var(--flat, 5)" aria-label="${t("{0}: a monitoring chart of the same samples.", name)}${key === "shewhart" ? ` ${t("The left and right arrow keys move the time of the shift, up and down change its size.")}` : ""}"></canvas></div>`;
  stage.innerHTML = `<div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">${t("Touch or click to take over")}</p>
      <label class="pid-tool__slider along"><span>${t("The mean shifts after sample")}</span><output for="three-when"></output>
        <input type="range" id="three-when" min="0" max="${COUNT + 1}" step="any"></label>
      ${row("shewhart", "Shewhart")}${row("ewma", "EWMA")}${row("cusum", "CUSUM")}</div>
    <p class="pid-tool__key"><span class="plain">${t("Pink: the mean of the process, and when it shifts. Orange: the signal, where the chart stops. An orange point before the shift is a false alarm")}</span></p>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${notches("three-shift", t("Size of the shift"), SIZES.map((v) => (v % 0.25 ? "" : v)), 15)}
        ${notches("three-lambda", t("λ of the EWMA"), LAMBDAS, 1)}
        <div class="pid-tool__buttons"><button type="button" class="again">${t("New samples")}</button><button type="button" class="pid-tool__play"></button></div>
      </div>
      <div class="pid-tool__side">
        <table class="pid-tool__table"><caption>${t("Samples until a signal, on average")}</caption>
          <thead><tr><th></th><th>${t("after the shift")}</th><th>${t("false alarm every")}</th></tr></thead>
          <tbody>${["Shewhart", "EWMA", "CUSUM"].map((v) => `<tr class="${v.toLowerCase()}"><th>${v}</th><td></td><td></td></tr>`).join("")}</tbody></table>
        <p class="pid-tool__hint">${t("The mean is 20 and σ is 3, as in the text. CUSUM: the tabular form, with K = 0.5σ and H = 5σ. The chart shows C⁺, for a shift up. The averages also count C⁻, for a shift down.")}</p>
      </div>
    </div>`;
  const find = (s) => stage.querySelector(s), canvases = ["shewhart", "ewma", "cusum"].map((k) => find(`canvas.${k}`)), uniform = seeded(314);  // the three runs of the play are then close to the averages in the table
  const [placing, sizing, weighing] = ["#three-when", "#three-shift", "#three-lambda"].map(find);
  let when = 20, size = 0.75, lambda = 0.1, noise = [], request = 0, last = 0, wait = 0, plot, signals = {}, known = "";

  const samples = () => noise.map((z, i) => measured(z + (i >= when ? size : 0)));
  const outside = (x, m) => ({ shewhart: x.map((v) => Math.abs(v - MU) > 3 * SD), ewma: m.ewma.map((v) => Math.abs(v - MU) > m.half), cusum: m.cusum.map(([up]) => up > H) });
  const over = () => noise.length >= COUNT || Object.values(signals).every((v) => v !== null);
  /** New samples up to the shift, without a false alarm among them: the others follow one by one. */
  function restart() {
    let x;
    do { noise = Array.from({ length: Math.round(when) }, () => normal(uniform)); x = samples(); } while (Object.values(outside(x, calculate(x, lambda))).some((out) => out.includes(true)));
    wait = 400;
  }
  /** All samples at once, for a reader who moves the shift: the charts answer with the same samples. */
  function fill() {
    cancelAnimationFrame(request); request = 0;
    while (noise.length < COUNT) noise.push(normal(uniform));
  }
  function draw() {
    const x = samples(), m = calculate(x, lambda), now = x.length, at = when + 0.5, by = size * SD;
    signals = Object.fromEntries(Object.entries(outside(x, m)).map(([key, out]) => { const i = out.findIndex((v, k) => k >= when && v); return [key, i < 0 ? null : i + 1 - Math.round(when)]; }));
    const upTo = Object.fromEntries(Object.entries(signals).map(([key, s]) => [key, s === null ? now : Math.round(when) + s]));  // a chart stops at its signal
    const common = { count: COUNT, every: 20, radius: clamp(canvases[0].clientWidth / 280, 1.3, 2.6) }, tall = Math.max(1.75 * m.half, 1.45 * SD);
    plot = chart(canvases[0], { ...common, values: x.slice(0, upTo.shewhart), shift: { at, by }, y: [MU - 4.4 * SD, MU + 4.4 * SD], center: MU, limits: [MU - 3 * SD, MU + 3 * SD], yTicks: [11, 20, 29] });
    const second = chart(canvases[1], { ...common, values: m.ewma.slice(0, upTo.ewma), shift: { at, by }, y: [MU - tall, MU + tall], center: MU, limits: [MU - m.half, MU + m.half], yTicks: [MU - m.half, MU, MU + m.half].map((v) => [v, v.toFixed(1)]) });
    const third = chart(canvases[2], { ...common, values: m.cusum.slice(0, upTo.cusum).map(([up]) => up), shift: { at, by: null }, y: [-0.25 * H, 1.75 * H], center: 0, limits: [0, H], names: ["", "H"], yTicks: [0, H] });
    for (const [p, key] of [[plot, "shewhart"], [second, "ewma"], [third, "cusum"]]) {
      const first = signals[key], out = find(`.${key} output`), end = upTo[key], own = { shewhart: x, ewma: m.ewma, cusum: m.cusum.map(([up]) => up) }[key];
      if (first !== null) p.dot(end, own[end - 1], p.c.ochre, 6);
      p.ring(at, key === "cusum" ? 0 : MU, getComputedStyle(canvases[0]).getPropertyValue("--mean").trim(), 6);
      out.textContent = first === null ? (now < COUNT ? t("no signal yet") : t("no signal")) : size ? t("signal detected after {0}", first) : t("false alarm");
      out.classList.toggle("signal", first !== null);
    }
    // How each chart uses its newest sample, in the symbols of the text.
    const v = (key) => x[upTo[key] - 1].toFixed(1), rest = Number((1 - lambda).toFixed(2)), before = (upTo.ewma > 1 ? m.ewma[upTo.ewma - 2] : MU).toFixed(2);
    const [[up], [last]] = [m.cusum[upTo.cusum - 1], m.cusum[upTo.cusum - 2] ?? [0]], was = last > H ? 0 : last, sum = `C⁺ = ${was.toFixed(1)} + (${v("cusum")} − 20) − 1.5`;
    find(".shewhart .sum").textContent = `x = ${v("shewhart")}`;
    find(".ewma .sum").textContent = `${lambda} × ${v("ewma")} + ${rest} × ${before} = ${(lambda * v("ewma") + rest * before).toFixed(2)}`;
    find(".cusum .sum").textContent = up > 0 ? `${sum} = ${up.toFixed(1)}` : t("{0} < 0, so 0", sum);
    placing.value = at;
    placing.setAttribute("aria-valuetext", Math.round(when));
    find('[for="three-when"]').textContent = Math.round(when);
    if (known !== `${size} ${lambda}`) {  // the averages
      known = `${size} ${lambda}`;
      const short = (a) => (a < 10 ? a.toFixed(1) : a.toFixed(0)), of = { shewhart: (d) => runLength.shewhart(d), ewma: (d) => runLength.ewma(d, lambda), cusum: (d) => runLength.cusum(d) };
      const delays = Object.values(of).map((f) => f(size)), best = Math.min(...delays);
      Object.entries(of).forEach(([key, f], i) => {
        const [a, b] = stage.querySelectorAll(`tr.${key} td`);
        a.textContent = size ? short(delays[i]) : "–"; b.textContent = short(f(0));
        a.classList.toggle("best", size > 0 && delays[i] < 1.03 * best);
      });
      find('[for="three-shift"]').textContent = `${size} σ`;
      find('[for="three-lambda"]').textContent = lambda;
      sizing.value = SIZES.indexOf(size); weighing.value = LAMBDAS.indexOf(lambda);
    }
  }
  function pass(ms, done) {  // some eight samples a second, and a rest when all three have signalled
    wait -= ms;
    while (wait <= 0) {
      if (over()) { done(); return; }
      noise.push(normal(uniform));
      draw();
      wait += over() ? 2400 : noise.length > when + 40 ? 60 : 130;
    }
  }
  function go(stamp) {
    request = 0;
    let ended = false;
    pass(Math.min(Math.max(stamp - last, 0), 50), () => (ended = true));
    last = stamp;
    if (!ended) request = requestAnimationFrame(go);
  }

  const shift = (k, d) => { when = clamp(Math.round(k), ...WHEN); size = d; fill(); draw(); };
  placing.addEventListener("input", () => shift(placing.value - 0.5, size));
  sizing.addEventListener("input", () => shift(when, SIZES[sizing.value]));
  weighing.addEventListener("input", () => { lambda = LAMBDAS[weighing.value]; draw(); });
  find(".again").addEventListener("click", () => { cancelAnimationFrame(request); restart(); draw(); last = performance.now(); request = requestAnimationFrame(go); });
  arrows(canvases[0], (dx, dy) => shift(when + dx, SIZES[clamp(SIZES.indexOf(size) + dy, 0, SIZES.length - 1)]));
  for (const canvas of canvases) drag(canvas, {
    grab: (x) => (Math.abs(x - plot.px(when + 0.5)) < 22 ? "shift" : null),
    move: (_, x) => { play.stop(); shift(plot.ix(x) - 0.5, size); },
  });

  // By itself: a run, and then the shift moves to its next place, with the same samples, where a new run begins.
  const plan = [[20, 0.75], [62, 1], [10, 0.5]];  // on a phone the invitation has no room beside the middle of the slider
  let item = 0, from = null, moved = 0;
  const play = autoplay(stage, {
    begin() { cancelAnimationFrame(request); request = 0; from = null; restart(); wait = 0; draw(); },
    step(ms) {
      if (from) {
        const part = Math.min((moved += ms) / 1400, 1), [k, d] = between(from, plan[item], part);
        [when, size] = [part < 1 ? k : Math.round(k), Math.round(20 * d) / 20];
        if (part === 1) { from = null; restart(); }
        draw();
      } else pass(ms, () => { item = (item + 1) % plan.length; [from, moved] = [[when, size], 0]; });
      return atThumb(placing);
    },
    end() { from = null; when = Math.round(when); fill(); requestAnimationFrame(draw); },  // later: the slider that the reader moved is read first
  });
  draw();
  canvases.forEach((c) => redrawOn(c, draw));
}
