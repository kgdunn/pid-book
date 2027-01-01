// One point, three models: a point moves the least squares line only when it has both leverage and
// discrepancy. Models A, B and C of the book are the same 25 points, with a square point in three
// places. Here the reader drags that point. Each of the three quantities has one colour, on the plot
// and on its bar: leverage is the distance to the mean of x, discrepancy the distance to the line
// fitted without the point, and influence the gap between the two lines.
//
// Until the reader takes over, the point goes round the four combinations of low and high leverage and
// discrepancy by itself. It sets off at the mean of the 25 points, where it has neither. Two of the four
// legs change one thing only: up to A and up to C, x stays the same, and so does the leverage.

import { autoplay } from "./play.js";
import { clamp, drag, fit, frame, redrawOn } from "./plot.js";

// From anscombe_outlier_figures.py in kgdunn/figures, which draws the static figures; a test compares them.
export const X = [10.5029, 9.4716, 12.5617, 10.4196, 7.8573, 11.4464, 15.216, 13.7883, 7.1851, 4.9383, 7.5069, 10.1653,
  0.6999, 9.1248, 5.0164, 7.0709, 7.823, 8.7348, 11.6465, 14.1701, 9.4859, 15.4659, 7.3392, 11.406, 13.6139];
export const Y = [38.6454, 31.9041, 44.0122, 36.6489, 28.1513, 39.1943, 56.9588, 51.2994, 26.3348, 15.9943, 27.1095, 35.0187,
  -3.9462, 35.0623, 20.1584, 20.4625, 31.8907, 35.1441, 45.385, 54.1247, 33.2515, 62.9761, 31.2309, 47.4632, 55.0119];
export const MODELS = { A: [9.7063, 65.9795], B: [25, 35.9795], C: [25, 100.5445] };
const TOUR = [[9.7063, 35.9795], MODELS.A, MODELS.B, MODELS.C], MOVE = 2200, HOLD = 2800;  // ms

// The lines with and without point i, and the three quantities for that point, as the book defines them.
export function calculate(x, y, i) {
  const n = x.length, k = 2, others = (values) => values.filter((_, j) => j !== i);
  const line = fit(x, y), without = fit(others(x), others(y)), error = y[i] - line.at(x[i]);
  const leverage = 1 / n + (x[i] - line.mx) ** 2 / line.sxx;
  return {
    line, without, leverage,
    discrepancy: error / (without.se * Math.sqrt(1 - leverage)),  // the (externally) studentized residual
    influence: (error ** 2 / (k * line.se ** 2)) * (leverage / (1 - leverage) ** 2),  // Cook's D
    limits: { leverage: (2 * k) / n, discrepancy: 2, influence: 4 / (n - k) },
  };
}

const RANGE = { x: [0, 28], y: [-10, 110] }, SQUARE = X.length;  // the axes stay still while the point moves
const ROWS = [  // name, statistic, what it is on the plot, decimals, and how long its bar is
  ["leverage", "Leverage", "hat value", "distance from the mean of x", 3, (v) => v / 0.55],
  ["discrepancy", "Discrepancy", "studentized residual", "distance from the dashed line", 2, (v) => Math.abs(v) / 30],
  ["influence", "Influence", "Cook’s D", "gap between the lines (√ scale)", 2, (v) => Math.sqrt(v / 14)],
];
function written(v, digits, plus) {  // with a true minus sign, and no sign for zero
  const text = v.toFixed(digits), sign = Number(text);
  return (sign > 0 && plus ? "+" : sign < 0 ? "−" : "") + text.replace("-", "");
}

// What the two causes add up to: [high leverage, high discrepancy].
function verdict(leverage, discrepancy) {
  if (leverage && discrepancy) return "Far from the mean of x, and far from the line that the other points make: it turns the line towards itself.";
  if (leverage) return "Far from the mean of x, but close to the line that the other points make: it hardly moves the line.";
  if (discrepancy) return "Far from the line that the other points make, but close to the mean of x: it hardly turns the line.";
  return "Close to the mean of x, and close to the line that the other points make: it hardly moves the line.";
}

export default function (stage) {
  stage.className = "pid-influence";
  stage.innerHTML = `
    <div class="pid-influence__plot">
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">Touch or click to take over</p>
      <canvas tabindex="0" role="application" aria-label="Scatter plot with a square point to move. The arrow keys move it.
        Page Up and Page Down read the other points."></canvas></div>
      <p class="pid-influence__key"><span class="with">all points</span> <span class="without">without the <span class="which">square</span> point</span></p>
      <div class="pid-tool__buttons">${Object.keys(MODELS).map((m) => `<button type="button" data-model="${m}">Model ${m}</button>`).join("")}
        <button type="button" class="pid-tool__play"></button></div>
    </div>
    <div class="pid-influence__side">
      ${ROWS.map(([key, name, statistic, meaning]) => `
        <div class="meter ${key}"><b>${name}</b><output></output><span class="track"><i></i><u></u></span>
          <small>${statistic}: ${meaning}</small></div>`).join("")}
      <p class="pid-influence__note" aria-live="polite"></p>
      <p class="pid-influence__hint">Drag the square point, or tap another point to read its three values. The mark on each bar is the cut-off used in the text.</p>
    </div>`;
  const canvas = stage.querySelector("canvas"), buttons = [...stage.querySelectorAll("[data-model]")];
  const square = [...TOUR[0]];
  let chosen = SQUARE, glide = 0, plot, shown;

  function draw() {
    const x = [...X, square[0]], y = [...Y, square[1]], m = (shown = calculate(x, y, chosen));
    plot = frame(canvas, { ...RANGE, xTicks: [0, 5, 10, 15, 20, 25], yTicks: [0, 20, 40, 60, 80, 100], xLabel: "x", yLabel: "y" });
    const { c } = plot, css = getComputedStyle(canvas), [blue, orange, green] = ROWS.map(([key]) => css.getPropertyValue(`--${key}`).trim());
    const [low, high] = RANGE.x, at = [x[chosen], y[chosen]], foot = RANGE.y[0] + 3;

    plot.ctx.globalAlpha = 0.22;  // influence: the gap between the two lines
    plot.area([[low, m.line.at(low)], [high, m.line.at(high)], [high, m.without.at(high)], [low, m.without.at(low)]], green);
    plot.ctx.globalAlpha = 1;
    plot.line([[m.line.mx, RANGE.y[0]], [m.line.mx, RANGE.y[1]]], c.muted, 1, [2, 4]);
    plot.text(m.line.mx, RANGE.y[1], "mean of x", c.muted, "left", [6, 14]);
    plot.line([[m.line.mx, foot], [at[0], foot]], blue, 6);  // leverage
    plot.line([at, [at[0], m.without.at(at[0])]], orange, 4);  // discrepancy
    plot.line([low, high].map((v) => [v, m.without.at(v)]), c.fg, 1.75, [7, 5]);
    plot.line([low, high].map((v) => [v, m.line.at(v)]), c.fg, 2.25);
    X.forEach((v, i) => plot.dot(v, Y[i], c.muted, 4));
    if (chosen !== SQUARE) plot.ring(...at, orange, 6.5);
    const side = chosen === SQUARE ? 15 : 11, { ctx, px, py } = plot;
    ctx.beginPath(); ctx.rect(px(square[0]) - side / 2, py(square[1]) - side / 2, side, side);
    ctx.fillStyle = c.card; ctx.fill(); ctx.strokeStyle = orange; ctx.lineWidth = 3.5; ctx.stroke();

    for (const [key, , , , digits, length] of ROWS) {
      const row = stage.querySelector(`.${key}`), limit = m.limits[key];
      row.querySelector("output").textContent = written(m[key], digits, key === "discrepancy");
      row.querySelector("i").style.width = `${100 * clamp(length(m[key]), 0.004, 1)}%`;
      row.querySelector("u").style.left = `${100 * length(limit)}%`;
    }
    stage.querySelector(".which").textContent = chosen === SQUARE ? "square" : "circled";
    stage.querySelector(".pid-influence__note").textContent = (chosen === SQUARE ? "" : `The point at x = ${at[0].toFixed(2)}. `)
      + verdict(m.leverage > m.limits.leverage, Math.abs(m.discrepancy) > m.limits.discrepancy);
    for (const b of buttons) b.setAttribute("aria-pressed", chosen === SQUARE && MODELS[b.dataset.model].every((v, i) => v === square[i]));
  }

  function put(x, y) {  // the square point, kept on the axes
    chosen = SQUARE;
    square[0] = clamp(x, RANGE.x[0] + 0.5, RANGE.x[1] - 0.5);
    square[1] = clamp(y, RANGE.y[0] + 4, RANGE.y[1] - 4);
    draw();
  }

  // The square point on its way from one place to another, at a fraction t of the time it takes.
  function between(from, to, t) {
    const s = t * t * (3 - 2 * t);
    t < 1 ? put(from[0] + s * (to[0] - from[0]), from[1] + s * (to[1] - from[1])) : put(...to);
  }

  // A button moves the point there, so that the reader sees that only one point differs between the models.
  for (const button of buttons) button.addEventListener("click", () => {
    const from = [...square], start = performance.now();
    cancelAnimationFrame(glide);
    (function step(now) {
      const t = clamp((now - start) / 600, 0, 1);
      between(from, MODELS[button.dataset.model], t);
      if (t < 1) glide = requestAnimationFrame(step);
    })(start);
  });

  // A drag that sets off straight up or down stays at the same x until it has gone STICKY px sideways: then
  // only y changes, and the reader sees that the leverage does not.
  const STICKY = 14;
  let from = null;
  drag(canvas, {
    grab: (px, py) => (Math.hypot(px - plot.px(square[0]), py - plot.py(square[1])) < 26 ? "square" : null),
    move(_, px, py) {
      play.stop();
      cancelAnimationFrame(glide);
      from ??= { px, py, x: plot.px(square[0]), y: plot.py(square[1]) };
      const aside = px - from.px;
      put(plot.ix(from.x + Math.sign(aside) * Math.max(0, Math.abs(aside) - STICKY)), plot.iy(from.y + py - from.py));
    },
    drop: () => (from = null),
    tap(px, py) {
      const far = X.map((v, i) => Math.hypot(px - plot.px(v), py - plot.py(Y[i]))), nearest = far.indexOf(Math.min(...far));
      chosen = far[nearest] < 22 ? nearest : SQUARE;
      draw();
    },
  });

  const order = [...X.keys()].sort((a, b) => X[a] - X[b]);  // the other points, from left to right
  canvas.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[event.key];
    const turn = { PageUp: -1, PageDown: 1 }[event.key];
    if (!step && !turn) return;
    event.preventDefault();
    cancelAnimationFrame(glide);
    if (step) return put(square[0] + step[0], square[1] + step[1]);
    chosen = order[clamp(order.indexOf(chosen) + turn, 0, order.length - 1)];
    draw();
  });

  let leg = { from: TOUR[0], next: 1, time: 0 }, above = true;
  const onwards = (next) => (leg = { from: [...square], next: next % TOUR.length, time: 0 });
  const play = autoplay(stage, {
    begin() {
      cancelAnimationFrame(glide);
      onwards(leg.time < MOVE ? leg.next : leg.next + 1);  // it never begins with a rest
    },
    step(ms) {
      leg.time += ms;
      if (leg.time > MOVE + HOLD) onwards(leg.next + 1);
      between(leg.from, TOUR[leg.next], clamp(leg.time / MOVE, 0, 1));
      const gap = square[1] - shown.without.at(square[0]);  // the orange line is on the other side
      if (Math.abs(gap) > 6) above = gap > 0;
      return { x: plot.px(square[0]), y: plot.py(square[1]), above };
    },
  });
  draw();
  redrawOn(canvas, draw);
}
