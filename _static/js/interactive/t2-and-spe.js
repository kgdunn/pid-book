// T2 and SPE of one observation: how far it lies along the model, and how far off it. The model has one component, for four
// thermometers in the corners of a room. A warm room moves all four together, which is along the model: T2 notices it.
// A cold front, or one wrong thermometer, breaks their correlation: SPE notices that, even where every thermometer by
// itself reads an ordinary temperature. Data, model and limits are those of the room temperature example.

import { arrows, glide, measure, meter, pinned, result, t, written } from "./parts.js";
import { autoplay } from "./play.js";
import { clamp, drag, frame, redrawOn } from "./plot.js";
import { autoscale, components, dot, size, spread } from "./matrix.js";

/** Front left, front right, back left and back right, in tenths of a kelvin above 290 K: 144 observations. */
const TENTHS = [[52,70,58,63],[62,64,62,63],[73,75,67,71],[59,67,74,70],[72,65,76,74],[66,77,67,65],[75,76,75,82],[60,71,71,65],[77,81,76,76],[69,90,70,74],[67,69,71,65],[70,70,67,67],[73,70,61,63],[48,55,58,66],[61,70,63,66],[59,56,55,58],[49,51,51,57],[51,57,52,50],[39,50,52,54],[48,52,50,51],[44,44,41,44],[34,44,41,37],[46,44,42,45],[24,46,34,33],[31,41,40,33],[36,41,34,30],[28,39,27,33],[29,30,34,30],[27,29,28,23],[26,26,37,27],[29,14,28,26],[33,23,37,34],[14,18,41,42],[20,30,33,39],[30,34,34,41],[41,31,31,41],[39,31,36,33],[32,28,41,36],[38,40,50,34],[46,46,48,47],[58,41,41,46],[46,44,54,43],[44,54,47,53],[52,51,62,53],[63,44,62,61],[42,46,61,58],[49,48,55,58],[47,57,66,63],[44,44,62,65],[34,40,63,72],[2,11,68,67],[18,19,62,68],[23,19,71,72],[18,27,73,65],[25,28,76,69],[23,33,68,75],[26,36,68,66],[31,26,76,75],[20,25,75,66],[33,17,58,66],[65,53,68,68],[58,63,68,64],[57,60,57,55],[50,54,63,50],[57,71,54,57],[51,56,51,48],[41,53,44,48],[41,36,54,50],[51,44,39,43],[50,46,25,39],[31,40,32,34],[40,33,33,38],[30,40,28,47],[23,32,40,28],[36,31,26,24],[46,35,27,28],[36,27,29,35],[30,22,32,28],[31,24,21,28],[23,38,19,29],[34,25,24,30],[26,34,32,26],[26,36,29,25],[33,41,35,33],[44,42,30,44],[41,16,41,29],[44,30,40,38],[40,51,42,41],[38,41,47,42],[31,39,48,48],[51,58,51,47],[49,52,45,57],[49,51,57,51],[71,53,57,51],[61,43,63,60],[64,66,64,66],[57,73,63,79],[75,65,69,66],[61,68,76,77],[67,74,72,62],[73,70,71,75],[71,60,72,78],[69,77,76,71],[66,84,68,76],[81,69,71,69],[72,79,68,67],[74,69,61,68],[66,67,71,70],[48,63,70,56],[61,67,62,70],[64,51,60,60],[58,56,61,55],[55,60,64,61],[59,42,53,54],[55,52,60,63],[46,42,54,42],[39,39,36,44],[37,42,42,40],[30,33,42,46],[27,22,36,33],[28,41,40,28],[41,28,35,21],[31,23,35,24],[40,33,30,30],[27,38,21,25],[27,24,31,35],[22,42,24,21],[28,26,33,28],[35,36,31,22],[33,26,45,29],[27,34,74,27],[21,30,24,30],[22,32,46,25],[44,38,40,41],[47,37,46,35],[45,41,49,39],[58,48,40,41],[44,54,42,44],[58,56,54,56],[58,46,48,57],[48,55,47,56],[59,58,55,52],[51,62,60,61],[62,72,66,60]];
export const ROOM = TENTHS.map((r) => r.map((v) => 290 + v / 10));
const { centre, scale, x: X } = autoscale(ROOM), P = components(X)[0].vector, SCORES = X.map((r) => dot(r, P));
/** The model: its loading, the standard deviation of its scores, and the 95% limits. That for T2 is the one for a new
 *  observation, 1 x 143 x 145 / (144 x 143) times F(1, 143) = 3.907; that for SPE is the 2.09 of the text. */
export const MODEL = { centre, scale, loading: P, s: spread(SCORES), t2: 3.934, spe: 2.09 };
const two = (v) => Math.round(100 * v) / 100, three = (v) => Math.round(1000 * v) / 1000;
/** The numbers of an observation. T2 is that of the three decimals that the tool prints, so that a reader gets the same. */
export function judge(temperatures) {
  const x = temperatures.map((v, k) => (v - centre[k]) / scale[k]), score = dot(x, P), e = x.map((v, k) => v - score * P[k]);
  const largest = x.reduce((m, v, k) => (Math.abs(v) > Math.abs(x[m]) ? k : m), 0);
  return { x, score, e, off: size(e), t2: two((three(score) / three(MODEL.s)) ** 2), spe: two(size(e)), largest };
}
const PLACES = { warm: 9, dip: 51, spike: 131 }, LOW = 287, HIGH = 302;

export default function (stage) {
  const corners = [t("Front left"), t("Front right"), t("Back left"), t("Back right")], choice = (key, name) => `<button type="button" class="choice" data-case="${key}">${name}</button>`;
  const corner = (k) => `<label class="pid-tool__slider"><span>${corners[k]}</span><output></output><input type="range" id="room-${k}" min="${LOW}" max="${HIGH}" step="0.1" value="295"></label>`;
  stage.innerHTML = `<div class="pid-tool__buttons">${choice("warm", t("Warm room"))}${choice("dip", t("Dip at the front"))}${choice("spike", t("Spike at the back left"))}</div>
    <div class="pid-tool__grid even">
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas data-main tabindex="0" role="application" style="aspect-ratio: 0.86" aria-label="${t("The observations by their place along the model and their distance off it, with both limits. The arrow keys move one observation.")}"></canvas>
        <p class="pid-tool__axis">${t("Along the model: score t₁")}</p></div>
      <div class="pid-tool__side">
        <p>${t("Four thermometers in a room [K]")}</p>
        <div class="pid-tool__room">${[2, 3, 0, 1].map(corner).join("")}</div>
        ${meter("accent", "T²", '<span class="t2-sum"></span>')}
        ${meter("ochre", "SPE", '<span class="spe-sum"></span>')}
        ${result("largest", t("Most unusual thermometer"), '<span class="largest-sum"></span>')}
        <button type="button" class="pid-tool__play"></button>
      </div>
    </div>
    <p class="pid-tool__hint">${t("The line in each bar is the 95% limit. Drag the point, or change any of the thermometers.")}</p>`;
  const find = (s) => stage.querySelector(s), canvas = find("canvas"), sliders = corners.map((_, k) => find(`#room-${k}`));
  let now = [...ROOM[PLACES.warm - 1]], key = "warm", plot, halt = () => {};
  const history = ROOM.map(judge), RANGE = { x: [-8, 8], y: [0, 5] };

  function draw() {
    const { x, score, e, t2, spe, largest, off } = judge(now), edge = Math.sqrt(MODEL.t2) * MODEL.s;
    plot = frame(canvas, { x: RANGE.x, y: [0, 5.5], xTicks: [-8, -4, 0, 4, 8].map((v) => [v, written(v, 0)]), yTicks: [0, 1, 2, 3, 4, 5] });
    const { c, ctx } = plot;
    plot.area([[-edge, 0], [edge, 0], [edge, MODEL.spe], [-edge, MODEL.spe]], c.soft);
    for (const s of [-1, 1]) plot.line([[s * edge, 0], [s * edge, RANGE.y[1]]], c.accent, 2, [6, 5]);
    plot.line([[RANGE.x[0], MODEL.spe], [RANGE.x[1], MODEL.spe]], c.ochre, 2, [6, 5]);
    plot.text(edge, RANGE.y[1], t("T² limit"), c.accent, "left", [6, 18]);
    plot.text(RANGE.x[0], MODEL.spe, t("SPE limit"), c.ochre, "left", [6, -7]);
    ctx.globalAlpha = 0.5;
    for (const h of history) plot.dot(h.score, h.off, c.muted, 3);
    ctx.globalAlpha = 1;
    const at = [clamp(score, ...RANGE.x), clamp(off, 0, RANGE.y[1])];
    plot.line([[0, 0], [at[0], 0]], c.accent, 5);
    plot.line([[at[0], 0], at], c.ochre, 3);
    plot.dot(...at, c.fg, 8);
    plot.text(RANGE.x[0], 5.5, t("Off the model: SPE"), c.fg, "left", [4, 14]);

    sliders.forEach((s, k) => { s.value = now[k]; s.closest("label").querySelector("output").textContent = now[k].toFixed(1); });
    measure(stage, "accent", t2.toFixed(2), t2 / 8, MODEL.t2 / 8);
    measure(stage, "ochre", spe.toFixed(2), spe / 4, MODEL.spe / 4);
    find(".t2-sum").innerHTML = `= (${pinned(score, 3)} / ${MODEL.s.toFixed(3)})²`;
    find(".spe-sum").textContent = `= √(${e.map((v) => `${Math.abs(two(v)).toFixed(2)}²`).join(" + ")})`;
    find("output.largest").textContent = `${written((Math.round(10 * now[largest]) / 10 - two(centre[largest])) / two(scale[largest]), 2, true)}`;
    find(".largest-sum").textContent = t("{0}, scaled: ({1} − {2}) / {3}", corners[largest], now[largest].toFixed(1), centre[largest].toFixed(2), scale[largest].toFixed(2));
    for (const b of stage.querySelectorAll("[data-case]")) b.setAttribute("aria-pressed", b.dataset.case === key);
  }
  const put = (to, name = "") => { now = to; key = name; draw(); };
  const go = (name) => { halt(); const to = ROOM[PLACES[name] - 1]; halt = glide(now, to, (v) => put(v, name)); };
  /** Move the observation to a score and a distance: along the loading, and along its own residual. */
  function move(score, off) {
    const { x, score: old, e, off: was } = judge(now), way = was > 0.02 ? e.map((v) => v / was) : judge(ROOM[PLACES.spike - 1]).e.map((v, _, all) => v / size(all));
    const to = P.map((p, k) => score * p + Math.max(off, 0) * way[k]), next = to.map((v, k) => Math.round(10 * (centre[k] + v * scale[k])) / 10);
    if (x && Number.isFinite(old)) put(next.map((v) => clamp(v, LOW, HIGH)));
  }
  sliders.forEach((s, k) => s.addEventListener("input", () => { halt(); put(now.map((v, j) => (j === k ? Number(s.value) : Math.round(10 * v) / 10))); }));
  for (const b of stage.querySelectorAll("[data-case]")) b.addEventListener("click", () => go(b.dataset.case));
  drag(canvas, {
    grab(px, py) { const { score, off } = judge(now); return Math.hypot(px - plot.px(clamp(score, ...RANGE.x)), py - plot.py(clamp(off, 0, RANGE.y[1]))) < 34 ? "observation" : null; },
    move: (_, px, py) => { halt(); move(clamp(plot.ix(px), ...RANGE.x), clamp(plot.iy(py), 0, RANGE.y[1])); },
  });
  arrows(canvas, (dx, dy) => { const { score, off } = judge(now); halt(); move(score + 0.4 * dx, off + 0.3 * dy); });

  const order = Object.keys(PLACES);
  let time = 0;
  autoplay(stage, {
    begin() { time = 0; go(order[(order.indexOf(key) + 1) % 3]); },
    step(ms) {
      time += ms;
      if (time > 4200) { time = 0; go(order[(order.indexOf(key) + 1) % 3]); }
      const { score, off } = judge(now), y = plot.py(clamp(off, 0, RANGE.y[1]));
      return { x: plot.px(clamp(score, ...RANGE.x)), y: y - 4, above: true };
    },
  });
  draw();
  redrawOn(canvas, draw);
}
