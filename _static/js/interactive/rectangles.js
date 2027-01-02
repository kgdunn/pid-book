// Covariance as signed areas, as the text breaks the formula down: each point's deviation in x is a length and
// its deviation in y a height, both from the mean point, and their product is the area of a rectangle. It is
// blue if both deviations have the same sign, and orange if not. covariance.js and correlation.js use this.
//
// The correlation divides by the largest area that this spread in x and in y allows, when all points lie on a
// straight line: the square root of (sum of squares of x) times (sum of squares of y).

import { arrows, measure, meter, result, t, written } from "./parts.js";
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

// The results, each with its formula and the numbers in it, so that a reader can redo the calculation. N does not
// change. `last` adds the correlation, which the text defines after the covariance.
const deviation = (v) => written(v, Math.abs(v) < 99.95 && Math.abs(v - Math.round(v)) > 0.05 ? 1 : 0, true);
const reading = (a, b, ...values) => a * b <= 0 ? t("Length {0} × height {1} = {2}: one positive and one negative, so orange.", ...values)
  : a > 0 ? t("Length {0} × height {1} = {2}: both positive, so blue.", ...values) : t("Length {0} × height {1} = {2}: both negative, so blue.", ...values);

export const panel = (note, last = false) => `
  <div class="pid-tool__side">
    <p class="pid-tool__note one" aria-live="polite"></p>
    ${meter("blue", t("Blue area"), t("deviations with the same sign"))}
    ${meter("orange", t("Orange area"), t("deviations with opposite signs"))}
    ${result("n", t("Number of points, N"), '<span class="freedom"></span>')}
    ${result("covariance", t("Covariance"), `${t("(blue − orange) / (N − 1)")}<br><span class="sum"></span>`)}
    ${last ? result("r", t("Correlation"), `${t("(blue − orange) / largest area possible")}<br><span class="ratio"></span>`) : ""}
    <p class="pid-tool__hint">${note}</p>
  </div>`;

// The plot and its numbers, for the data in `state`: x, y, range, axes, upto (how many rectangles), and units:
// how many of the unit shown go in one on the plot's x axis, and the two names. The reader can move any point.
export function board(stage, state, { taken }) {
  stage.style = "--blue: var(--accent); --orange: var(--ochre)";
  const canvas = stage.querySelector("canvas");
  let plot, chosen = null;

  function draw() {
    const { x, y, range, upto = x.length, units: [per, ux, uy] = [1, "", ""] } = state, m = calculate(x, y, upto);
    const one = upto < x.length ? upto - 1 : chosen, of = (unit) => (unit && unit !== "%" ? `\u00a0${unit}` : unit);  // the rectangle to read
    plot = frame(canvas, { ...range, ...state.axes });
    const { c, ctx, px, py } = plot, seen = Math.min(0.2, 2.6 / x.length);
    for (const [i, p] of m.products.slice(0, upto).entries()) {
      const [a, b, w, h] = [px(m.mx), py(m.my), px(x[i]) - px(m.mx), py(y[i]) - py(m.my)], read = i === one;
      ctx.globalAlpha = read ? 0.45 : seen;
      ctx.fillStyle = p > 0 ? c.accent : c.ochre;
      ctx.fillRect(a, b, w, h);
      ctx.globalAlpha = read ? 1 : 0.35;
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.strokeRect(a, b, w, h);
    }
    ctx.globalAlpha = 1;
    plot.line([[m.mx, range.y[0]], [m.mx, range.y[1]]], c.fg, 1.25, [5, 4]);
    plot.line([[range.x[0], m.my], [range.x[1], m.my]], c.fg, 1.25, [5, 4]);
    if (one !== null) {  // its length and its height, from the mean point
      const colour = m.products[one] > 0 ? c.accent : c.ochre;
      plot.line([[m.mx, m.my], [x[one], m.my]], colour, 5);
      plot.line([[x[one], m.my], [x[one], y[one]]], colour, 5);
    }
    x.forEach((v, i) => plot.dot(v, y[i], i < upto ? c.fg : c.muted, i === one ? 6 : 4));
    const [blue, orange, n] = [m.blue * per, m.orange * per, x.length], whole = state.whole ?? m.most;
    measure(stage, "blue", area(blue), m.blue / whole);
    measure(stage, "orange", area(orange), m.orange / whole);
    stage.querySelector(".covariance").textContent = area(m.covariance * per) + of(ux && `${ux}·${uy}`);
    stage.querySelector(".sum").textContent = `= (${area(blue)} − ${area(orange)}) / ${n - 1}`;
    stage.querySelector(".n").textContent = n;
    stage.querySelector(".freedom").textContent = t("so N − 1 = {0}", n - 1);
    if (stage.querySelector(".r")) {
      stage.querySelector(".r").textContent = written(m.r, 3);
      stage.querySelector(".ratio").textContent = `= (${area(blue)} − ${area(orange)}) / ${area(m.most * per)}`;
    }
    stage.querySelector(".one").textContent = one === null ? t("Tap a point to read its rectangle.")
      : reading(x[one] - m.mx, y[one] - m.my, deviation((x[one] - m.mx) * per) + of(ux), deviation(y[one] - m.my) + of(uy), area(m.products[one] * per));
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
    drop: (i) => { chosen = i; draw(); },  // also a press that did not move: it reads the point
    tap: () => { chosen = null; draw(); },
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

export const canvas = (label) => `<div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
  <canvas tabindex="0" role="application" aria-label="${label} ${t("Page Up and Page Down choose a point, and the arrow keys move it.")}"></canvas></div>`;
