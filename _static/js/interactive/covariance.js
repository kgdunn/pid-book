// The gas cylinder: what covariance adds up. By itself the tool adds one rectangle at a time and reads its length,
// height and area, for temperature against pressure and then against humidity. It leaves the units alone, since the
// question is about them: a shift (K to °C) changes no deviation, a change of scale (to °F) does.

import { t } from "./parts.js";
import { autoplay } from "./play.js";
import { board, calculate, canvas, panel } from "./rectangles.js";

export { calculate };
export const T = [273, 285, 297, 309, 321, 333, 345, 357, 369, 381];  // K
// `invite`: beside the mean point, where no rectangle comes: above it or below.
export const SETS = {
  pressure: { name: t("Pressure"), y: [1600, 1670, 1730, 1830, 1880, 1920, 2000, 2100, 2170, 2200], unit: "kPa", range: [1540, 2260], ticks: [1600, 1800, 2000, 2200], label: t("pressure [kPa]"), invite: [327, 1910, true] },
  humidity: { name: t("Humidity"), y: [42, 48, 45, 49, 41, 46, 48, 48, 45, 49], unit: "%", range: [39, 51], ticks: [40, 42, 44, 46, 48, 50], label: t("humidity [%]"), invite: [338, 44.8, false] },
};
// The points stay where they are when the unit changes: only the numbers on the axis do.
export const UNITS = {
  K: { per: 1, of: (k) => k, ticks: [280, 300, 320, 340, 360, 380] },
  "°C": { per: 1, of: (k) => k - 273.15, ticks: [0, 20, 40, 60, 80, 100] },
  "°F": { per: 1.8, of: (k) => 1.8 * k - 459.67, ticks: [50, 100, 150, 200] },
};
const EACH = 1100, HOLD = 3000;  // ms for one rectangle, and with all of them

export default function (stage) {
  stage.className = "pid-tool__grid";
  stage.innerHTML = `<div>
      ${canvas(t("Scatter plot of the gas cylinder data, with a rectangle from each point to the mean point."))}
      <div class="pid-tool__buttons">${Object.keys(SETS).map((s) => `<button type="button" data-set="${s}">${SETS[s].name}</button>`).join("")}
        <span class="pid-tool__group" role="group" aria-label="${t("Unit of the temperature")}">${Object.keys(UNITS).map((u) => `<button type="button" data-unit="${u}">${u}</button>`).join("")}</span>
        <button type="button" class="pid-tool__play"></button></div>
    </div>${panel(t("The dashed lines cross at the mean point. Drag any point."))}`;
  const state = {};
  let set = "pressure", unit = "K", time = 0;
  const view = board(stage, state, { taken: () => play.stop() });

  function show() {
    const s = SETS[set], u = UNITS[unit];
    Object.assign(state, { units: [u.per, unit, s.unit], range: { x: [264, 390], y: s.range } });
    const back = (v) => (v - u.of(0)) / u.per;  // from this unit to K, where the plot has its points
    state.axes = { xTicks: u.ticks.map((v) => [back(v), v]), yTicks: s.ticks, xLabel: t("temperature [{0}]", unit), yLabel: s.label };
    for (const b of stage.querySelectorAll("[data-set], [data-unit]")) b.setAttribute("aria-pressed", b.dataset.set ? b.dataset.set === set : b.dataset.unit === unit);
    view.draw();
  }
  function load(name, upto) {
    set = name;
    const all = calculate(T, SETS[name].y);
    Object.assign(state, { x: [...T], y: [...SETS[name].y], upto, whole: all.blue + all.orange });  // the bars: of the total area
    view.choose(null);
    show();
  }
  load(set, T.length);
  stage.addEventListener("click", ({ target }) => {
    if (target.dataset?.set) load(target.dataset.set, T.length);
    if (target.dataset?.unit) { unit = target.dataset.unit; show(); }
  });

  const play = autoplay(stage, {
    begin() { time = 0; load(set, 1); },
    end() { state.upto = T.length; view.draw(); },
    step(ms) {
      time += ms;
      if (time > EACH * T.length + HOLD) { time = 0; load(set === "pressure" ? "humidity" : "pressure", 1); }
      const upto = Math.min(T.length, 1 + Math.floor(time / EACH));
      if (upto !== state.upto) { state.upto = upto; view.draw(); }
      const { px, py } = view.plot(), [x, y, above] = SETS[set].invite;
      return { x: px(x), y: py(y), above };
    },
  });
}
