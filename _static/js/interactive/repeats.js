// The experiment that the derivation asks the reader to imagine: the same x values, new y values, another
// line, and another confidence interval for the slope. The truth is known here, y = 3 + 0.5 x with an error
// of 1.237 (the book's 11-point example), so each interval can be checked. By itself the tool repeats the
// experiment; the two sliders, which make the intervals narrower, are left to the reader.

import { autoplay } from "./play.js";
import { measure, meter, slider, t } from "./parts.js";
import { fit, frame, normal, redrawOn, seeded } from "./plot.js";

export const TRUTH = { intercept: 3, slope: 0.5, error: 1.237 };

// n values of x, evenly spaced over 9 - half to 9 + half; 11 of them over 4 to 14 is the book's example.
export const places = (n, half) => Array.from({ length: n }, (_, i) => 9 - half + (2 * half * i) / (n - 1));

// One experiment at these places: its line, and whether the interval for the slope holds the true slope.
export function calculate(x, uniform) {
  const y = x.map((v) => TRUTH.intercept + TRUTH.slope * v + TRUTH.error * normal(uniform)), m = fit(x, y), [low, high] = m.slopeInterval;
  return { x, y, ...m, low, high, holds: low <= TRUTH.slope && TRUTH.slope <= high };
}

const LEFT = { x: [1, 17], y: [-1, 15] }, RIGHT = { x: [-0.25, 1.25] }, ROWS = 40, EVERY = 650, ROUND = 60;  // ms between repeats, and repeats in a round

const FULL = 0.2;  // the fraction of misses that fills the bar

export default function (stage) {
  stage.style = "--missed: var(--ochre); --width: var(--muted)";
  stage.innerHTML = `<div class="pid-tool__pair">
      <div><div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas class="lines" tabindex="0" role="application" aria-label="${t("Scatter plot of the latest experiment, with its line and the lines of earlier experiments. The up arrow key repeats the experiment.")}"></canvas></div>
        <p class="pid-tool__key"><span class="solid">${t("the latest line")}</span> <span class="dashed">${t("the true line")}</span></p></div>
      <div><canvas class="intervals" role="img" aria-label="${t("The confidence intervals for the slope, the latest on top, with the true slope as a vertical line.")}"></canvas>
        <p class="pid-tool__key"><span class="plain">${t("Intervals for the slope, the latest on top")}</span></p></div>
    </div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${meter("missed", t("Miss the true slope"), '<span class="rate"></span>')}
        ${meter("width", t("Half-width, on average"))}
      </div>
      <div class="pid-tool__side">
        ${slider("repeat-n", t("Points in each experiment"), { min: 5, max: 40, step: 1, value: 11 })}
        ${slider("repeat-range", t("Range of x"), { min: 4, max: 15, step: 1, value: 10 })}
        <div class="pid-tool__buttons"><button type="button" data-times="1">${t("Repeat once")}</button><button type="button" data-times="100">${t("100 times")}</button>
          <button type="button" class="pid-tool__play"></button></div>
      </div>
    </div>`;
  const [left, right] = ["canvas.lines", "canvas.intervals"].map((s) => stage.querySelector(s)), [n, range] = ["#repeat-n", "#repeat-range"].map((s) => stage.querySelector(s));
  const uniform = seeded(20);
  let done = [], missed = 0, width = 0, count = 0, a, time = 0;

  function draw() {
    a = frame(left, { ...LEFT, xTicks: [4, 6, 8, 10, 12, 14], yTicks: [0, 5, 10], xLabel: "x", yLabel: "y" });
    const { c, ctx } = a, last = done.at(-1), across = (line) => LEFT.x.map((v) => [v, line(v)]);
    ctx.globalAlpha = 0.28;
    for (const m of done.slice(0, -1)) a.line(across(m.at), m.holds ? c.accent : c.ochre, 1);
    ctx.globalAlpha = 1;
    a.line(across((v) => TRUTH.intercept + TRUTH.slope * v), c.fg, 1.75, [7, 5]);
    if (last) {
      a.line(across(last.at), last.holds ? c.accent : c.ochre, 2.75);
      last.x.forEach((v, i) => a.dot(v, last.y[i], c.fg, 3.5));
    }
    const b = frame(right, { x: RIGHT.x, y: [ROWS, -1], xTicks: [0, 0.25, 0.5, 0.75, 1], xLabel: t("slope") });
    done.slice(-ROWS).reverse().forEach((m, row) => {
      const colour = m.holds ? c.accent : c.ochre;
      b.line([[Math.max(m.low, RIGHT.x[0]), row], [Math.min(m.high, RIGHT.x[1]), row]], colour, row ? 2 : 4);
      b.dot(m.slope, row, colour, row ? 2 : 4);
    });
    b.line([[TRUTH.slope, ROWS], [TRUTH.slope, -1]], c.fg, 1.75, [7, 5]);
    measure(stage, "missed", t("{0} of {1}", missed, count), count && missed / count / FULL);
    stage.querySelector(".rate").textContent = t("{0}% of the intervals; a full bar is {1}%", ((100 * missed) / (count || 1)).toFixed(1), 100 * FULL);
    measure(stage, "width", count ? `± ${(width / count).toFixed(2)}` : "", count && width / count);
    stage.querySelector('[for="repeat-n"]').textContent = n.value;
    stage.querySelector('[for="repeat-range"]').textContent = range.value;
  }
  function repeat(times) {
    const x = places(Number(n.value), Number(range.value) / 2);
    for (let k = 0; k < times; k++) {
      const m = calculate(x, uniform);
      done.push(m);
      count += 1; missed += !m.holds; width += (m.high - m.low) / 2;
    }
    done = done.slice(-ROUND);
    draw();
  }
  function restart() { done = []; missed = width = count = 0; repeat(1); }

  for (const button of stage.querySelectorAll("[data-times]")) button.addEventListener("click", () => repeat(Number(button.dataset.times)));
  for (const s of [n, range]) s.addEventListener("input", () => { restart(); repeat(999); });  // the same plan for all, and enough of them: in 100, 9 can miss by chance
  left.addEventListener("keydown", (event) => { if (event.key === "ArrowUp") { event.preventDefault(); repeat(1); } });
  repeat(1);
  autoplay(stage, {
    begin: () => (time = EVERY),
    step(ms) {
      time += ms;
      if (time >= EVERY) { time = 0; count < ROUND ? repeat(1) : restart(); }
      return { x: a.px(12), y: a.py(done.at(-1).at(12) - 4), above: false };  // below the latest line
    },
  });
  redrawOn(left, draw);
  redrawOn(right, draw);
}
