// Four clouds of 30 points, and what makes their correlations differ: the blue rectangles against the orange
// ones. By itself the tool carries the same 30 points from one cloud to the next.

import { t } from "./parts.js";
import { tour } from "./play.js";
import { board, calculate, canvas, panel } from "./rectangles.js";

export { calculate };
// From correlation_panels() in regression_diagnostics_figures.py in kgdunn/figures, which draws the static figure; a
// test compares them. `invite` is a place along the top of the plot that has no points, as fractions of its
// width and height: on its way from cloud to cloud the invitation then crosses none.
export const SETS = [
  { name: t("1. Strong"), range: { x: [1, 22.5], y: [-98, -5] }, axes: { xTicks: [5, 10, 15, 20], yTicks: [-80, -60, -40, -20] }, invite: [0.66, 0.03],
    x: [6.277, 8.254, 13.576, 9.904, 14.102, 15.229, 6.226, 16.068, 9.617, 20.376, 14.915, 9.844, 12.806, 12.86, 13.318,
      17.573, 14.131, 18.643, 14.537, 11.289, 5.902, 5.758, 12.819, 14.764, 17.773, 9.547, 12.311, 8.748, 10.311, 2.882],
    y: [-20.451, -40.447, -57.6, -38.029, -56.518, -74.477, -14.003, -61.428, -36.392, -90.857, -75.476, -54.386, -55.452,
      -52.726, -61.563, -59.171, -56.943, -70.311, -53.802, -55.978, -16.839, -20.581, -63.989, -56.221, -66.072, -32.284,
      -43.292, -48.023, -45.285, -16.471] },
  { name: t("2. None"), range: { x: [4, 22.5], y: [-23, 23] }, axes: { xTicks: [5, 10, 15, 20], yTicks: [-20, -10, 0, 10, 20] }, invite: [0.68, 0.03],
    x: [12.217, 12.425, 16.504, 15.009, 8.684, 15.606, 18.505, 13.225, 5.978, 9.421, 11.282, 5.507, 11.447, 6.909, 15.17,
      14.738, 11.694, 6.981, 13.157, 9.45, 9.249, 16.44, 8.971, 6.493, 15.161, 19.112, 18.437, 15.124, 20.368, 10.578],
    y: [17.403, 16.788, -2.739, 3.305, -10.295, -8.21, 4.527, -9.309, 1.719, 3.702, 1.121, 7.826, 15.658, 1.564, 8.177,
      12.114, -3.497, -5.194, -19.308, 3.616, 8.614, 3.687, 17.018, 12.462, 6.764, -0.071, -6.808, 1.115, 4.254, -0.292] },
  { name: t("3. Moderate"), range: { x: [-18, 21], y: [38, 62] }, axes: { xTicks: [-10, 0, 10, 20], yTicks: [40, 45, 50, 55, 60] }, invite: [0.03, 0.03],
    x: [-2.476, -3.196, 6.577, -15.12, -2.593, 0.917, 6.538, 6.603, -1.778, -4.992, -10.28, 10.787, 5.553, 2.134, -6.265,
      -9.876, 10.812, 0.184, 4.546, 16.523, -13.516, -6.695, 3.609, 5.922, -9.1, -0.434, -5.165, -4.937, 3.751, 2.061],
    y: [54.151, 51.66, 57.956, 42.605, 51.036, 44.656, 45.241, 46.327, 52.413, 49.453, 40.597, 58.29, 55.454, 49.877,
      47.277, 47.187, 48.133, 59.456, 49.391, 53.84, 44.901, 45.431, 47.356, 52.983, 42.475, 45.667, 45.286, 51.819,
      47.031, 46.555] },
  { name: t("4. Curve"), range: { x: [-21, 21], y: [0, 430] }, axes: { xTicks: [-20, -10, 0, 10, 20], yTicks: [0, 100, 200, 300, 400] }, invite: [0.36, 0.03],
    x: [2.874, -10.298, -3.022, 7.952, 3.629, 0.192, 13.668, -3.868, -5.579, -15.947, 0.192, 5.584, -6.143, 16.86, 9.083,
      8.217, -10.992, 2.526, 3.194, -18.54, -0.339, -2.3, -15.796, 4.315, 18.376, 6.65, -7.808, -2.445, 10.015, -7.633],
    y: [65.147, 156.493, 62.546, 146.238, 32.424, 73.357, 241.982, 62.96, 47.571, 310.348, 41.682, 22.029, 60.047, 310.01,
      111.981, 105.029, 153.916, 87.482, 81.467, 391.927, 77.853, 98.028, 309.237, 41.988, 395.124, 122.841, 90.828,
      55.744, 169.034, 131.972] },
];
const N = SETS[0].x.length;
const numbers = ({ x, y, range, invite }) => [...x, ...y, ...range.x, ...range.y, ...invite];

export default function (stage) {
  stage.className = "pid-tool__grid";
  stage.innerHTML = `<div>
      ${canvas(t("Scatter plot of 30 points, with a rectangle from each point to the mean point."))}
      <div class="pid-tool__buttons">${SETS.map(({ name }, i) => `<button type="button" data-set="${i}">${name}</button>`).join("")}
        <button type="button" class="pid-tool__play"></button></div>
    </div>${panel(t("The dashed lines cross at the mean point. Drag any point. A full bar is the largest area possible: all points on a straight line."), true)}`;
  const state = {}, buttons = [...stage.querySelectorAll("[data-set]")];
  const view = board(stage, state, { taken: () => play.stop() });
  let invite;

  function put(v) {  // on the way between two clouds the axes move too, and have no numbers
    const at = (k) => v.slice(k, k + 2), here = SETS.findIndex((set) => numbers(set).every((n, i) => n === v[i]));
    Object.assign(state, { x: v.slice(0, N), y: v.slice(N, 2 * N), range: { x: at(2 * N), y: at(2 * N + 2) } });
    state.axes = { ...SETS[here]?.axes, xLabel: "x", yLabel: "y" };
    invite = at(2 * N + 4);
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === here));
    view.draw();
  }
  put(numbers(SETS[0]));
  const load = (i) => { view.choose(null); put(numbers(SETS[i])); };
  for (const [i, b] of buttons.entries()) b.addEventListener("click", () => load(i));

  const play = tour(stage, SETS.map(numbers), {
    now: () => (view.choose(null), [...state.x, ...state.y, ...state.range.x, ...state.range.y, ...invite]),
    put,
    where() {
      const { px, py } = view.plot(), { x, y } = state.range;
      return { x: px(x[0] + invite[0] * (x[1] - x[0])), y: py(y[1] - invite[1] * (y[1] - y[0])), above: false };
    },
    end: put,  // not halfway between two clouds
  });
}
