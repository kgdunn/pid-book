// Why an observation has its place in the score plot. A score is a sum with one term for each variable: its scaled value times
// its loading. The reader picks a pastry and sees its terms, and changes one of its measurements: the point then moves in
// the direction of that variable's loading, and no other. Data, model and numbers are those of the food texture example.

import { arrows, glide, result, t, written } from "./parts.js";
import { autoplay } from "./play.js";
import { clamp, drag, frame, redrawOn } from "./plot.js";
import { autoscale, components, dot } from "./matrix.js";

/** Oil, density, crispiness, fracture angle and hardness of 50 pastries. */
export const FOOD = [[16.5,2955,10,23,97],[17.7,2660,14,9,139],[16.2,2870,12,17,143],[16.7,2920,10,31,95],[16.3,2975,11,26,143],[19.1,2790,13,16,189],[18.4,2750,13,17,114],[17.5,2770,10,26,63],[15.7,2955,11,23,123],[16.4,2945,11,24,132],[18,2830,12,15,121],[17.4,2835,12,18,172],[18.4,2860,14,11,170],[13.9,2965,12,19,169],[15.8,2930,9,26,65],[16.4,2770,15,16,183],[18.9,2650,14,20,114],[17.3,2890,12,17,142],[16.7,2695,13,13,111],[19.1,2755,14,10,140],[13.7,3000,10,27,177],[14.7,2980,10,20,133],[18.1,2780,13,14,150],[17.2,2705,8,27,113],[18.7,2825,13,20,166],[18.1,2875,12,15,150],[16.6,2945,10,25,100],[17.1,2920,10,25,123],[17.4,2845,13,19,129],[19.4,2645,12,18,68],[15.9,3080,10,23,106],[17.1,2825,10,28,131],[15.5,3125,7,33,92],[17.7,2780,13,22,141],[15.9,2900,12,21,192],[21.2,2570,14,13,105],[19.5,2635,13,22,101],[20.5,2725,14,16,145],[17,2865,11,22,100],[16.7,2975,10,26,105],[16.8,2980,10,24,144],[16.8,2870,12,20,123],[16.3,2920,11,22,136],[16.2,3100,8,27,140],[18.1,2910,12,21,120],[16.6,2865,11,25,120],[16.4,2995,12,20,165],[15.1,2925,10,29,118],[21.1,2700,13,16,116],[16.3,2845,10,26,75]];
const { centre, scale, x: X } = autoscale(FOOD);
export const MODEL = components(X).slice(0, 2).map((c, a) => (Math.sign(c.vector[4]) === 1 || a === 0 ? c : { ...c, vector: c.vector.map((v) => -v) }));
const P = MODEL.map((c) => c.vector), DIGITS = [1, 0, 1, 0, 0], UNITS = ["%", "", "", "°", ""], MOST = 3, LONGEST = 1.7;  // scaled units; the longest bar
/** The scores of an observation, and what each variable contributes to them. */
export const scores = (x) => P.map((p) => dot(x, p));
export const terms = (x, a) => x.map((v, k) => v * P[a][k]);
export const observation = (number) => [...X[number - 1]];
/** The values with two decimals that add up to their sum with two decimals: as few as possible are rounded the other way. */
export function adding(values) {
  const low = values.map((v) => Math.floor(100 * v + 1e-9)), left = Math.round(100 * values.reduce((s, v) => s + v, 0)) - low.reduce((s, v) => s + v, 0);
  const order = values.map((_, i) => i).sort((i, j) => (100 * values[j] - low[j]) - (100 * values[i] - low[i]));
  order.slice(0, left).forEach((i) => (low[i] += 1));
  return low.map((v) => v / 100);
}

export default function (stage) {
  const names = [t("Oil"), t("Density"), t("Crispy"), t("Fracture"), t("Hardness")];
  stage.innerHTML = `<div class="pid-tool__buttons">
      <button type="button" class="choice" data-pick="33">${t("Pastry {0}", 33)}</button><button type="button" class="choice" data-pick="36">${t("Pastry {0}", 36)}</button>
      <button type="button" class="back">${t("Undo my changes")}</button></div>
    <div class="pid-tool__grid">
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas data-main tabindex="0" role="application" style="aspect-ratio: 1" aria-label="${t("Score plot of 50 pastries. The arrow keys move the chosen one, Page Up and Page Down choose another.")}"></canvas>
        <p class="pid-tool__axis">${t("Score t₁")} [61%]</p></div>
      <div class="pid-tool__side">
        <div class="pid-tool__buttons titled flat"><span>${t("Contributions to")}</span><div><button type="button" class="choice" data-score="0">t₁</button><button type="button" class="choice second" data-score="1">t₂</button></div></div>
        ${names.map((n, k) => `<label class="pid-tool__slider term" data-term="${k}"><span>${n} <b class="raw"></b></span><output></output>
          <span class="track"><i></i></span><input type="range" id="term-${k}" min="${-MOST}" max="${MOST}" step="0.01" value="0"><small></small></label>`).join("")}
        <hr class="pid-tool__rule">
        ${result("total", '<span class="total-name"></span>', '<span class="sum"></span>')}
        <button type="button" class="pid-tool__play"></button>
      </div>
    </div>
    <p class="pid-tool__hint">${t("Tap any pastry. Drag the sliders to change its measurements, or drag the pastry itself.")}</p>`;
  const find = (s) => stage.querySelector(s), canvas = find("canvas"), rows = [...stage.querySelectorAll("[data-term]")], sliders = rows.map((r) => r.querySelector("input"));
  let chosen = 33, x = observation(33), which = 0, touched = null, plot, halt = () => {};
  const changed = () => x.some((v, k) => Math.abs(v - X[chosen - 1][k]) > 0.006);

  function draw() {
    plot = frame(canvas, { x: [-5.1, 5.1], y: [-5.1, 5.1], xTicks: [-4, -2, 0, 2, 4].map((v) => [v, written(v, 0)]), yTicks: [-4, -2, 0, 2, 4].map((v) => [v, written(v, 0)]) });
    const { c, ctx } = plot, green = getComputedStyle(canvas).getPropertyValue("--third").trim(), own = [c.accent, green][which], here = scores(x), home = scores(X[chosen - 1]);
    plot.line([[-5.1, 0], [5.1, 0]], c.muted, 1); plot.line([[0, -5.1], [0, 5.1]], c.muted, 1);
    ctx.globalAlpha = 0.55;
    X.forEach((r, i) => i !== chosen - 1 && plot.dot(...scores(r), c.muted, 4));
    ctx.globalAlpha = 1;
    plot.text(-5.1, 5.1, `${t("Score t₂")} [26%]`, c.fg, "left", [8, 14]);
    if (touched !== null) {  // where this variable can take the pastry: along its loading
      const ends = [-MOST, MOST].map((v) => scores(x.map((w, k) => (k === touched ? v : w)))), [a, b] = ends, angle = Math.atan2(plot.py(b[1]) - plot.py(a[1]), plot.px(b[0]) - plot.px(a[0]));
      plot.line(ends, c.fg, 1.5, [2, 4]);
      ctx.beginPath();
      for (const turn of [0, 2.7, -2.7]) ctx.lineTo(plot.px(b[0]) + (turn ? 11 : 0) * Math.cos(angle + turn), plot.py(b[1]) + (turn ? 11 : 0) * Math.sin(angle + turn));
      ctx.fillStyle = c.fg; ctx.fill();
      const half = ctx.measureText(names[touched]).width / 2, [u, v] = [Math.cos(angle), Math.sin(angle)], clear = ([px, py]) => Math.min(...[home, here].map(([p, q]) => Math.hypot((px - plot.px(p)) / (half + 12), (py - plot.py(q)) / 20)));
      const spots = [[(half + 10) * u, 18 * v], [0, -18], [0, 20]].map(([dx, dy]) => [clamp(plot.px(b[0]) + dx, 40 + half, plot.w - 12 - half), clamp(plot.py(b[1]) + dy, 20, plot.h - 38)]);
      const spot = spots.find((s) => clear(s) > 1) ?? spots[0];  // beyond the tip, above or below it: where no point of this pastry is
      ctx.textAlign = "center"; ctx.fillText(names[touched], spot[0], spot[1] + 4);
    }
    if (changed()) { plot.ring(...home, c.muted, 6); }
    // the chosen score as a distance from the origin, along its axis
    plot.line(which ? [[here[0], 0], here] : [[0, here[1]], here], own, 3);
    plot.dot(...here, own, 8);
    const steep = touched !== null && Math.abs(P[1][touched]) > Math.abs(P[0][touched]), left = here[0] > 4;  // the number stays off the arrow
    plot.text(...here, String(chosen), c.fg, steep ? (left ? "right" : "left") : "center", steep ? [left ? -14 : 14, here[1] > 0 ? -6 : 16] : [0, here[1] > 0 ? -14 : 24]);

    const own5 = terms(x, which), shown = adding(own5), total = shown.reduce((s, v) => s + v, 0);
    rows.forEach((row, k) => {
      const raw = centre[k] + x[k] * scale[k], bar = row.querySelector("i");
      row.classList.toggle("second", which === 1);
      row.querySelector(".raw").textContent = `${raw.toFixed(DIGITS[k])}${UNITS[k]}`;
      row.querySelector("output").textContent = written(shown[k], 2, true);
      row.querySelector("small").textContent = `= ${written(P[which][k], 2)} × ${written(x[k], 2)}`;
      bar.style.left = `${50 + 50 * clamp(Math.min(own5[k], 0) / LONGEST, -1, 0)}%`;
      bar.style.width = `${50 * clamp(Math.abs(own5[k]) / LONGEST, 0.006, 1)}%`;
      sliders[k].value = x[k];
    });
    find(".total-name").textContent = t("Score {0}, their sum", ["t₁", "t₂"][which]);
    find("output.total").textContent = written(total, 2);
    find("output.total").style.color = own;
    find(".sum").textContent = shown.map((v, k) => (k ? (v < 0 ? " − " : " + ") + Math.abs(v).toFixed(2) : written(v, 2))).join("");
    for (const b of stage.querySelectorAll("[data-pick]")) b.setAttribute("aria-pressed", Number(b.dataset.pick) === chosen && !changed());
    for (const b of stage.querySelectorAll("[data-score]")) b.setAttribute("aria-pressed", Number(b.dataset.score) === which);
    find(".back").disabled = !changed();
  }
  const put = (to) => { x = to; draw(); };
  const pick = (number) => { halt(); touched = null; chosen = number; put(observation(number)); };
  const set = (k, value) => { touched = k; put(x.map((v, j) => (j === k ? value : v))); };
  /** The smallest change of the measurements that gives these scores. */
  const move = (a, b) => { const [p, q] = scores(x); touched = null; put(x.map((v, k) => clamp(v + (a - p) * P[0][k] + (b - q) * P[1][k], -MOST, MOST))); };
  const nearest = (px, py) => X.map((r, i) => { const [a, b] = scores(r); return [Math.hypot(px - plot.px(a), py - plot.py(b)), i + 1]; }).sort((p, q) => p[0] - q[0])[0];
  sliders.forEach((s, k) => s.addEventListener("input", () => { halt(); set(k, Number(s.value)); }));
  for (const b of stage.querySelectorAll("[data-pick]")) b.addEventListener("click", () => pick(Number(b.dataset.pick)));
  for (const b of stage.querySelectorAll("[data-score]")) b.addEventListener("click", () => { which = Number(b.dataset.score); draw(); });
  find(".back").addEventListener("click", () => { touched = null; halt = glide(x, observation(chosen), put); });
  drag(canvas, {
    grab(px, py) { const [a, b] = scores(x), [own, [near, which1]] = [Math.hypot(px - plot.px(a), py - plot.py(b)), nearest(px, py)]; return own < 24 && (own <= near || which1 === chosen) ? "pastry" : null; },
    move: (_, px, py) => { halt(); move(clamp(plot.ix(px), -5, 5), clamp(plot.iy(py), -5, 5)); },
    tap: (px, py) => { const [near, number] = nearest(px, py); if (near < 30) pick(number); },
  });
  arrows(canvas, (dx, dy) => { const [a, b] = scores(x); halt(); move(a + 0.2 * dx, b + 0.2 * dy); }, (turn) => pick(((chosen - 1 + turn + 50) % 50) + 1));

  // By itself: pastry 33 loses its largest contribution and gets it back, and then pastry 36 does.
  let time = 0, stop = 0;
  const SCRIPT = [[1700, () => pick(33)], [3600, () => slide(2, 0)], [2600, () => slide(3, 0)], [1200, () => { touched = null; halt = glide(x, observation(33), put); }], [2200, () => pick(36)], [3000, () => slide(2, -2)], [1200, () => { touched = null; halt = glide(x, observation(36), put); }]];
  const slide = (k, to) => { touched = k; halt = glide(x, x.map((v, j) => (j === k ? to : v)), put); };
  autoplay(stage, {
    begin() { time = stop = 0; which = 0; pick(33); },
    step(ms) {
      time += ms;
      if (time > SCRIPT[stop][0]) { time = 0; stop = (stop + 1) % SCRIPT.length; SCRIPT[stop][1](); }
      const [a, b] = scores(x);
      return { x: plot.px(a), y: plot.py(b) - (b > 0 ? 22 : -18), above: b > 0 };
    },
    end: () => halt(),
  });
  draw();
  redrawOn(canvas, draw);
}
