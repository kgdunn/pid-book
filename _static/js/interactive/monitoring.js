// What the tools of the chapter on process monitoring share: the normal distribution, how long a chart takes to signal,
// and the chart itself. A point inside the limits is blue, and one outside them, a signal, is orange.
import { frame } from "./plot.js";

/** The fraction of a normal distribution below z, with a relative error below 2e-7 also far out in the tail. */
export function below(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.5 * x);  // W. H. Press et al., Numerical Recipes, erfcc
  const c = [-1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807, -1.13520398, 1.48851587, -0.82215223, 0.17087277];
  const tail = (t * Math.exp(-x * x + c.reduceRight((s, v) => s * t + v, 0))) / 2;
  return z > 0 ? 1 - tail : tail;
}
export const density = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);

/** The chance that a chart with limits at 3 standard deviations misses a shift, here in those same units. */
export const missed = (shift) => below(3 - shift) - below(-3 - shift);

// The average number of steps before a chart leaves its limits, from the chances to go from one value to the next
// (D. Brook and D. A. Evans, doi.org/10.1093/biomet/59.3.539): solve (I - Q) a = 1, and read a where the chart starts.
function steps(size, chance, start) {
  const m = Array.from({ length: size }, (_, i) => Float64Array.from({ length: size + 1 }, (_, j) => (j === size ? 1 : (i === j) - chance(i, j))));
  for (let k = 0; k < size; k++) for (let i = k + 1; i < size; i++) {
    const f = m[i][k] / m[k][k];
    if (f) for (let j = k; j <= size; j++) m[i][j] -= f * m[k][j];
  }
  const a = new Float64Array(size);
  for (let i = size - 1; i >= 0; i--) { let s = m[i][size]; for (let j = i + 1; j < size; j++) s -= m[i][j] * a[j]; a[i] = s / m[i][i]; }
  return a[start];
}
/** Average run lengths after a shift of so many sigma; 0 for the average time between false alarms. */
export const runLength = {
  shewhart: (shift) => 1 / (1 - missed(shift)),
  ewma(shift, lambda) {
    if (lambda === 1) return runLength.shewhart(shift);
    const limit = 3 * Math.sqrt(lambda / (2 - lambda));
    const average = (size) => {
      const w = (2 * limit) / size, at = (i) => -limit + (i + 0.5) * w;
      return steps(size, (i, j) => { const from = (1 - lambda) * at(i); return below((at(j) + w / 2 - from) / lambda - shift) - below((at(j) - w / 2 - from) / lambda - shift); }, (size - 1) / 2);
    };
    const few = 51, many = 101;  // the error falls with the square of the number of values, so two of them remove it
    return (many ** 2 * average(many) - few ** 2 * average(few)) / (many ** 2 - few ** 2);
  },
  cusum(shift, k = 0.5, h = 5) {
    const size = 90, w = (2 * h) / (2 * size - 1);
    const side = (d) => steps(size, (i, j) => below((j - i + 0.5) * w + k - d) - (j ? below((j - i - 0.5) * w + k - d) : 0), 0);
    return 1 / (1 / side(shift) + 1 / side(-shift));
  },
};

/** A monitoring chart: one or more series of `values` from sample `first` on, the center and limits. `shift` is where
    the mean of the process shifts, and by how much (null where the chart does not plot that mean): a green step. */
export function chart(canvas, { values, first = 1, count, y, center, limits: [low, high], yTicks, xLabel = "", yLabel = "", shift = null, room = 0, radius = 3.5, faint = null, every = 10, names = ["LCL", "UCL"] }) {
  const x = [first - 1, first + count + room], ticks = [];
  for (let v = Math.ceil(first / every) * every; v <= first + count - 1; v += every) ticks.push(v);
  const plot = frame(canvas, { x, y, xTicks: ticks, yTicks, xLabel, yLabel }), { c, ctx, px, py } = plot, end = first + count;
  ctx.globalAlpha = 0.13; plot.area([[x[0], low], [end, low], [end, high], [x[0], high]], c.accent); ctx.globalAlpha = 1;
  for (const v of [low, high]) plot.line([[x[0], v], [end, v]], c.fg, 1.25, [6, 4]);
  plot.line([[x[0], center], [end, center]], c.muted, 1);
  ctx.save();
  ctx.beginPath(); ctx.rect(px(x[0]), py(y[1]), px(x[1]) - px(x[0]), py(y[0]) - py(y[1])); ctx.clip();
  if (faint) plot.line(faint, c.muted, 1);
  if (shift) {
    const { at, by } = shift, green = getComputedStyle(canvas).getPropertyValue("--third").trim();
    plot.line([[at, y[0]], [at, y[1]]], green, 1.5, [2, 4]);
    if (by !== null) plot.line([[x[0], center], [Math.max(at, x[0]), center], [Math.max(at, x[0]), center + by], [end, center + by]], green, 2.25);
  }
  const several = Array.isArray(values[0]);
  for (const one of several ? values : [values]) {
    const seen = one.map((v, i) => [i + 1, v]).filter(([i]) => i >= first);
    if (seen.length > 1) plot.line(seen, c.accent, 1.25);
    for (const [i, v] of seen) if (!several || v !== center) plot.dot(i, v, v > high || v < low ? c.ochre : c.accent, v > high || v < low ? radius + 1.5 : radius);
  }
  ctx.restore();
  plot.text(x[0], high, names[1], c.fg, "left", [5, -5]);
  plot.text(x[0], low, names[0], c.fg, "left", [5, 14]);
  return plot;
}
