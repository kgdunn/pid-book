// The contour lines of a surface z = f(x, y), for the tools on factorials and response surfaces.

/** The lines on which f has each of these values: [{ level, lines: [[[x, y], ...], ...] }]. Marching squares: where a level
 *  crosses the sides of the cells of a grid of n by n, joined from cell to cell, so that a dashed line has even dashes. */
export function contours(f, levels, [x0, x1], [y0, y1], n = 50) {
  const X = (i) => x0 + ((x1 - x0) * i) / n, Y = (j) => y0 + ((y1 - y0) * j) / n;
  const z = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => f(X(i), Y(j))));
  return levels.map((level) => {
    const place = new Map(), joined = new Map();
    const cross = (i, j, across) => {  // the side from grid point (i, j) to its neighbour on the right, or to the one above
      const a = z[i][j] - level, b = z[i + across][j + 1 - across] - level, key = `${i},${j},${across}`;
      if (a < 0 === b < 0) return null;
      const t = a / (a - b);
      place.set(key, [X(i + t * across), Y(j + t * (1 - across))]);
      return key;
    };
    const join = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) joined.set(p, [...(joined.get(p) ?? []), q]); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const sides = [cross(i, j, 1), cross(i + 1, j, 0), cross(i, j + 1, 1), cross(i, j, 0)], found = sides.filter(Boolean);
      if (found.length === 2) join(...found);
      if (found.length === 4) {  // a saddle: the middle of the cell says which sides belong together
        const middle = (z[i][j] + z[i + 1][j] + z[i][j + 1] + z[i + 1][j + 1]) / 4 - level, [low, right, top, left] = sides;
        if (middle < 0 === z[i][j] - level < 0) { join(low, right); join(top, left); } else { join(low, left); join(top, right); }
      }
    }
    const lines = [], walk = (key) => {
      const line = [];
      for (let next = key; next; next = (joined.get(next) ?? []).find((k) => place.has(k))) { line.push(place.get(next)); place.delete(next); }
      return line;
    };
    for (const key of [...joined.keys()].filter((k) => joined.get(k).length === 1)) if (place.has(key)) lines.push(walk(key));
    for (const key of joined.keys()) if (place.has(key)) { const loop = walk(key); lines.push([...loop, loop[0]]); }
    return { level, lines };
  });
}

/** Draw such lines on a plot of frame(), each with its value. `where(line, level)` is the point of a line that gets the value. */
export function drawContours(plot, sets, colour, { width = 1.25, dash = [], digits = 0, where = (line) => line[Math.floor(line.length / 2)] } = {}) {
  const { ctx, c, px, py } = plot;
  for (const { lines } of sets) for (const line of lines) plot.line(line, colour, width, dash);
  const taken = [];  // where a value stands already: another one too close to it is left out
  for (const { level, lines } of sets) for (const line of lines) {
    const long = line.reduce((s, [x, y], i) => s + (i ? Math.hypot(px(x) - px(line[i - 1][0]), py(y) - py(line[i - 1][1])) : 0), 0);
    const at = long > 45 && where(line, level), words = level.toFixed(digits).replace("-", "−");
    if (!at || taken.some(([x, y]) => Math.abs(x - px(at[0])) < 30 && Math.abs(y - py(at[1])) < 15)) continue;
    taken.push([px(at[0]), py(at[1])]);
    const half = ctx.measureText(words).width / 2 + 2;
    ctx.fillStyle = c.card;
    ctx.fillRect(px(at[0]) - half, py(at[1]) - 7, 2 * half, 14);
    plot.text(at[0], at[1], words, colour, "center", [0, 4]);
  }
}
