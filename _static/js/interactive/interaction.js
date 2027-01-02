// What an interaction is. Four runs at two levels of T and S: in the plot of the two lines each run can be dragged, and the
// four sums of the text follow. The same four numbers as a surface: its contours are straight only without interaction.
// And as an equation, whose coefficients are half of the effects.

import { arrows, formula, glide, result, whenMaths, written } from "./parts.js";
import { tour } from "./play.js";
import { clamp, drag, frame, redrawOn } from "./plot.js";
import { contours, drawContours } from "./surface.js";

/** The conversion [%] of the four runs in standard order: (T, S) = (low, low), (high, low), (low, high), (high, high).
 *  The small interaction is the system of the text. The other two have the same main effects, 5% for T and 7% for S, so that
 *  only the interaction changes: with another system the lines changed places too, and the contours their direction. */
export const SYSTEMS = { none: [76, 81, 83, 88], small: [77, 79, 81, 89], large: [78, 77, 79, 90] };
const Y = [64, 100];

/** The effect of T at each level of S, their average, and half their difference. */
export function effects([ll, hl, lh, hh]) {
  const low = hl - ll, high = hh - lh;
  return { low, high, main: (low + high) / 2, interaction: (high - low) / 2 };
}
/** The model through the four runs, in coded units. */
export const model = ([ll, hl, lh, hh]) => (t, s) => (ll * (1 - t) * (1 - s) + hl * (1 + t) * (1 - s) + lh * (1 - t) * (1 + s) + hh * (1 + t) * (1 + s)) / 4;

/** The coefficients of that model: the constant, T, S and T x S. */
export const coefficients = ([ll, hl, lh, hh]) => [ll + hl + lh + hh, hl + hh - ll - lh, lh + hh - ll - hl, hh + ll - hl - lh].map((v) => v / 4);

export default function (stage) {
  const choice = (key, name) => `<button type="button" class="choice" data-system="${key}">${name}</button>`;
  stage.innerHTML = `<div class="pid-tool__buttons">${choice("none", "No interaction")}${choice("small", "Small interaction")}${choice("large", "Large interaction")}</div>
    <div class="pid-tool__pair">
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">Touch or click to take over</p>
        <canvas class="lines" data-main tabindex="0" role="application" aria-label="Conversion against temperature, one line for each substrate concentration. The up and down arrow keys move the chosen run, and left and right choose another."></canvas>
        <p class="pid-tool__axis">Temperature, T</p></div>
      <div><canvas class="map" role="img" aria-label="Contours of the conversion between the four runs"></canvas>
        <p class="pid-tool__axis">Temperature, T</p></div>
    </div>
    <hr class="pid-tool__rule">
    <div class="pid-tool__under">
      <div class="pid-tool__side" style="--own: var(--accent)">${result("low", "Effect of T at low S", '<span class="low-sum"></span>')}${result("high", "Effect of T at high S", '<span class="high-sum"></span>')}</div>
      <div class="pid-tool__side">${result("main", "Main effect of T", '<span class="main-sum"></span>')}${result("interaction", "Interaction T × S", '<span class="interaction-sum"></span>')}
        <button type="button" class="pid-tool__play"></button></div>
    </div>
    <hr class="pid-tool__rule">
    <p class="pid-tool__formula model"></p>
    <p class="pid-tool__hint halves"></p>`;
  const find = (s) => stage.querySelector(s), lines = find(".lines"), map = find(".map");
  let y = [...SYSTEMS.none], chosen = 3, plot, stop = () => {};

  function draw() {
    const v = y.map(Math.round), e = effects(v);  // the sums use the numbers that are shown
    plot = frame(lines, { x: [-0.5, 1.5], y: Y, xTicks: [[0, "low"], [1, "high"]], yTicks: [70, 80, 90] });
    const { c } = plot;
    for (const [from, colour, name] of [[0, c.accent, "low S"], [2, c.ochre, "high S"]]) {
      plot.line([[0, y[from]], [1, y[from + 1]]], colour, 3);
      for (const k of [0, 1]) {
        plot.dot(k, y[from + k], colour, 8);
        const over = y[from + k] >= y[(from + k + 2) % 4];
        plot.text(k, y[from + k], String(v[from + k]), c.fg, k ? "left" : "right", [k ? 12 : -12, over ? -2 : 10]);
      }
      const above = y[from] + y[from + 1] >= y[(from + 2) % 4] + y[(from + 3) % 4], rises = y[from + 1] > y[from];
      plot.text(0.5, (y[from] + y[from + 1]) / 2, name, colour, above === rises ? "right" : "left", [above === rises ? -4 : 4, above ? -10 : 18]);  // on the side where the line is not
    }
    plot.text(-0.5, Y[1], "Conversion [%]", c.fg, "left", [8, 14]);

    const own = frame(map, { x: [-1.45, 1.45], y: [-1.45, 1.45] }), surface = model(y), wide = Math.max(...y) - Math.min(...y), step = wide > 24 ? 5 : wide > 10 ? 2 : 1;
    drawContours(own, contours(surface, Array.from({ length: 120 }, (_, i) => i * step).filter((l) => l > Math.min(...y) && l < Math.max(...y)), [-1, 1], [-1, 1], 24), c.muted, {});
    for (const [s, colour] of [[-1, c.accent], [1, c.ochre]]) {
      own.line([[-1, s], [1, s]], colour, 3); own.line([[s, -1], [s, 1]], c.line, 1.5);
    }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([t, s], k) => {
      own.dot(t, s, k < 2 ? c.accent : c.ochre, 7);
      own.text(t, s, String(v[k]), c.fg, "center", [0, s < 0 ? 24 : -13]);
    });
    own.text(-1.45, 0, "S", c.fg, "left", [6, 4]);

    const put = (key, value, sum) => { find(`output.${key}`).textContent = `${written(value, Number.isInteger(value) ? 0 : 1, true)}%`; find(`.${key}-sum`).textContent = sum; };
    const sign = (a) => (a < 0 ? `(${written(a, 0)})` : written(a, 0));
    put("low", e.low, `${v[1]} − ${v[0]}`); put("high", e.high, `${v[3]} − ${v[2]}`);
    put("main", e.main, `the average of ${written(e.low, 0)} and ${written(e.high, 0)}`);
    put("interaction", e.interaction, `half of ${written(e.high, 0)} − ${sign(e.low)}`);
    const b = coefficients(v), names = ["", "x_T", "x_S", "x_T x_S"], number = (a) => String(Number(Math.abs(a).toFixed(2)));
    const terms = b.map((a, i) => `${i ? (a < 0 ? "-\\;" : "+\\;") : ""}${number(a)}${i ? `\\,${names[i]}` : ""}`);
    formula(find(".model"), [`\\hat{y} = ${terms[0]}`, ...terms.slice(1)], `ŷ = ${b.map((a, i) => `${i ? (a < 0 ? " − " : " + ") : ""}${number(a)} ${names[i].replace(/_(.)/g, "<sub>$1</sub>")}`).join("")}`);
    const half = (effect, a) => `${written(effect, Number.isInteger(effect) ? 0 : 1)} / 2 = ${a < 0 ? "−" : ""}${number(a)}`;
    find(".halves").textContent = `With x = −1 at the low level and +1 at the high level, a coefficient is half of its effect: ${half(e.main, b[1])} for T, and ${half(e.interaction, b[3])} for T × S.`;
    for (const b of stage.querySelectorAll("[data-system]")) b.setAttribute("aria-pressed", SYSTEMS[b.dataset.system].every((s, k) => s === v[k]));
  }
  const put = (numbers) => { y = numbers; draw(); }, set = (k, value) => { y = y.map((v, i) => (i === k ? clamp(Math.round(value), 66, 97) : Math.round(v))); chosen = k; draw(); };
  const spot = (k) => [plot.px(k % 2), plot.py(y[k])];
  for (const b of stage.querySelectorAll("[data-system]")) b.addEventListener("click", () => { stop(); stop = glide([...y], SYSTEMS[b.dataset.system], put); });
  drag(lines, {
    grab(px, py) { const far = [0, 1, 2, 3].map((k) => Math.hypot(px - spot(k)[0], py - spot(k)[1])), k = far.indexOf(Math.min(...far)); return far[k] < 28 ? k : null; },
    move(k, _, py) { stop(); set(k, plot.iy(py)); },
  });
  arrows(lines, (dx, dy) => { stop(); dy ? set(chosen, y[chosen] + dy) : (chosen = (chosen + dx + 4) % 4); });
  tour(stage, [SYSTEMS.none, SYSTEMS.small, SYSTEMS.large, SYSTEMS.small], {
    now: () => y, put, move: 2400, hold: 2600,
    where: () => ({ x: spot(3)[0], y: spot(3)[1], above: true }), end: () => put(y.map(Math.round)),
  });
  draw();
  whenMaths(draw);
  redrawOn(lines, draw); redrawOn(map, draw);
}
