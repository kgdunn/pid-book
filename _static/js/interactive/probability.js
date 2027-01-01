// The normal distribution and the t-distribution: the fraction below a value, and the value below which a fraction lies.

/** The fraction of a normal distribution below z, with a relative error below 2e-7 also far out in the tail. */
export function below(z) {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.5 * x);  // W. H. Press et al., Numerical Recipes, erfcc
  const c = [-1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807, -1.13520398, 1.48851587, -0.82215223, 0.17087277];
  const tail = (t * Math.exp(-x * x + c.reduceRight((s, v) => s * t + v, 0))) / 2;
  return z > 0 ? 1 - tail : tail;
}
export const density = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);

/** The same for the t-distribution, with a whole number of degrees of freedom (M. Abramowitz and I. Stegun, 26.7.3 and 26.7.4). */
export function tBelow(t, df) {
  const angle = Math.atan(t / Math.sqrt(df)), cos = Math.cos(angle), odd = df % 2;
  let term = odd ? cos : 1, sum = df > 1 ? term : 0;
  for (let k = odd ? 3 : 2; k < df; k += 2) { term *= ((k - 1) / k) * cos * cos; sum += term; }
  const inside = odd ? (2 / Math.PI) * (angle + Math.sin(angle) * sum) : Math.sin(angle) * sum;
  return (1 + inside) / 2;
}

/** The value below which the fraction p lies, for one of the two functions above: halve the interval until it is found. */
export function inverse(p, fraction = below) {
  let low = -1, high = 1;
  while (fraction(low) > p) low *= 2;
  while (fraction(high) < p) high *= 2;
  for (let k = 0; k < 50; k++) { const mid = (low + high) / 2; if (fraction(mid) < p) low = mid; else high = mid; }
  return (low + high) / 2;
}
