// A little linear algebra for the tools on latent variables.
import { mean, sum } from "./plot.js";

export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export const size = (v) => Math.hypot(...v);
/** The sample standard deviation, with N - 1. */
export const spread = (v) => { const m = mean(v); return Math.sqrt(sum(v.map((a) => (a - m) ** 2)) / (v.length - 1)); };
/** The rows, each column centered and scaled, with the means and standard deviations that were used. */
export function autoscale(rows) {
  const columns = rows[0].map((_, k) => rows.map((r) => r[k])), centre = columns.map(mean), scale = columns.map(spread);
  return { centre, scale, x: rows.map((r) => r.map((v, k) => (v - centre[k]) / scale[k])) };
}
/** The eigenvalues of a symmetric matrix, from the largest down, each with its vector of length 1 (Jacobi's rotations). */
export function eigen(matrix) {
  const n = matrix.length, a = matrix.map((r) => [...r]), v = a.map((_, i) => a.map((_, j) => Number(i === j)));
  for (let sweep = 0; sweep < 30; sweep++) {
    if (sum(a.flatMap((r, i) => r.filter((_, j) => j > i).map((e) => e * e))) < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      const turn = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (turn < 0 ? -1 : 1) / (Math.abs(turn) + Math.sqrt(turn * turn + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const [x, y] = [a[k][p], a[k][q]]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const [x, y] = [a[p][k], a[q][k]]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const [x, y] = [v[k][p], v[k][q]]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  return a.map((_, i) => ({ value: a[i][i], vector: v.map((r) => r[i]) })).sort((x, y) => y.value - x.value);
}
/** The principal components of centered rows: each has its variance and its loading vector, whose largest entry is positive. */
export function components(x) {
  const k = x[0].map((_, i) => i), s = k.map((i) => k.map((j) => sum(x.map((r) => r[i] * r[j])) / (x.length - 1)));
  return eigen(s).map(({ value, vector }) => {
    const top = vector.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0);
    return { value, vector: top < 0 ? vector.map((v) => -v) : vector };
  });
}
