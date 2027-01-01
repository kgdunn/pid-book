// Covariance as signed areas: each point makes a rectangle with the mean point, blue where the product of
// its two deviations is positive and orange where it is negative. covariance.js and correlation.js use it.
//
// The two bars are the blue and the orange area as fractions of the largest total that these x and y
// values allow, the square root of (sum of squares of x) times (sum of squares of y). On that scale
// blue minus orange is the correlation, and the units are gone.

import { arrows, measure, meter, result, written } from "./parts.js";
import { clamp, drag, frame, mean, redrawOn, sum } from "./plot.js";

// The areas and what follows from them; `upto` counts only the first so many points.
export function calculate(x, y, upto = x.length) {
  const mx = mean(x), my = mean(y), products = x.map((v, i) => (v - mx) * (y[i] - my)), counted = products.slice(0, upto);
  const blue = sum(counted.filter((p) => p > 0)), orange = -sum(counted.filter((p) => p < 0));
  const most = Math.sqrt(sum(x.map((v) => (v - mx) ** 2)) * sum(y.map((v) => (v - my) ** 2)));
  return { mx, my, products, blue, orange, most, covariance: (blue - orange) / (x.length - 1), r: (blue - orange) / most };
}

/** 67800 as "67 800", and fewer decimals the larger the number. */
export function area(v) {
  const digits = v && Math.abs(v) < 100 ? 1 : 0;
  return written(v, digits).replace(/\B(?=(\d{3})+(?!\d))(?<!\.\d*)/g, "\u202f");
}

export const panel = (note) => `
  <div class="pid-tool__side">
    ${meter("blue", "Blue area")}
    ${meter("orange", "Orange area")}
    ${result("covariance", "Covariance", "(blue − orange) / (N − 1)")}
    ${result("r", "Correlation", "length of the blue bar − the orange bar")}
    <p class="pid-tool__hint">${note}</p>
  </div>`;

// The plot and its numbers, for the data in `state`: x, y, range, labels, ticks, upto (how many rectangles) and
// scale (from the area on the plot to the one in the units shown) with its unit. The reader can move any point.
export function board(stage, state, { taken }) {
  stage.style = "--blue: var(--accent); --orange: var(--ochre)";
  const canvas = stage.querySelector("canvas");
  let plot, chosen = null;

  function draw() {
    const { x, y, range, upto = x.length, scale = 1, unit = "" } = state, m = calculate(x, y, upto);
    plot = frame(canvas, { ...range, ...state.axes });
    const { c, ctx, px, py } = plot, seen = Math.min(0.2, 2.6 / x.length);
    for (const [i, p] of m.products.slice(0, upto).entries()) {
      const [a, b, w, h] = [px(m.mx), py(m.my), px(x[i]) - px(m.mx), py(y[i]) - py(m.my)], newest = i === upto - 1 && upto < x.length;
      ctx.globalAlpha = newest || i === chosen ? 0.45 : seen;
      ctx.fillStyle = p > 0 ? c.accent : c.ochre;
      ctx.fillRect(a, b, w, h);
      ctx.globalAlpha = newest || i === chosen ? 1 : 0.35;
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.strokeRect(a, b, w, h);
    }
    ctx.globalAlpha = 1;
    plot.line([[m.mx, range.y[0]], [m.mx, range.y[1]]], c.fg, 1.25, [5, 4]);
    plot.line([[range.x[0], m.my], [range.x[1], m.my]], c.fg, 1.25, [5, 4]);
    x.forEach((v, i) => plot.dot(v, y[i], i < upto ? c.fg : c.muted, i === chosen ? 6 : 4));
    measure(stage, "blue", area(m.blue * scale), m.blue / m.most);
    measure(stage, "orange", area(m.orange * scale), m.orange / m.most);
    stage.querySelector(".covariance").textContent = `${area(m.covariance * scale)}${unit && ` ${unit}`}`;
    stage.querySelector(".r").textContent = written(m.r, 3);
    return m;
  }

  function move(i, a, b) {
    const { range } = state, inset = (k) => (range[k][1] - range[k][0]) / 60;
    state.x[i] = clamp(a, range.x[0] + inset("x"), range.x[1] - inset("x"));
    state.y[i] = clamp(b, range.y[0] + inset("y"), range.y[1] - inset("y"));
    draw();
  }
  const nearest = (a, b) => {
    const far = state.x.map((v, i) => Math.hypot(plot.px(v) - a, plot.py(state.y[i]) - b)), i = far.indexOf(Math.min(...far));
    return far[i] < 22 ? i : null;
  };
  drag(canvas, {
    grab: nearest,
    move: (i, a, b) => { taken(); chosen = i; move(i, plot.ix(a), plot.iy(b)); },
    tap: (a, b) => { chosen = nearest(a, b); draw(); },
  });
  arrows(canvas, (dx, dy) => {
    const { range } = state, step = (k) => (range[k][1] - range[k][0]) / 40;
    chosen ??= 0;
    move(chosen, state.x[chosen] + dx * step("x"), state.y[chosen] + dy * step("y"));
  }, (turn) => {
    const order = [...state.x.keys()].sort((a, b) => state.x[a] - state.x[b]);
    chosen = order[clamp(order.indexOf(chosen) + turn, 0, order.length - 1)];
    draw();
  });
  redrawOn(canvas, draw);
  return { draw, plot: () => plot, choose: (i) => (chosen = i) };
}

export const canvas = (label) => `<div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">Touch or click to take over</p>
  <canvas tabindex="0" role="application" aria-label="${label} Page Up and Page Down choose a point, and the arrow keys move it."></canvas></div>`;
