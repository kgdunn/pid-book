// Where the variation in y goes, for a line that the reader turns about the mean point. RegSS and RSS are as
// the book defines them, from the line's own predictions. They add up to TSS only where the cross term is
// zero: at the least squares slope, and at slope 0. By itself the tool turns the line past both without a stop.

import { arrows, glide, measure, meter, written } from "./parts.js";
import { tour } from "./play.js";
import { clamp, drag, fit, frame, redrawOn, sum } from "./plot.js";

export const X = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5];
export const Y = [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68];

// The sums of squares for the line with this slope through the mean point.
export function calculate(slope, x = X, y = Y) {
  const { mx, my, tss, slope: best } = fit(x, y), at = (v) => my + slope * (v - mx);
  return { mx, my, at, best, tss, regss: sum(x.map((v) => (at(v) - my) ** 2)), rss: sum(x.map((v, i) => (y[i] - at(v)) ** 2)) };
}

const RANGE = { x: [2, 16], y: [2, 13] }, HANDLE = 15, MOST = 100, { best: BEST } = calculate(0), LIMITS = [-0.25, 0.85];

export default function (stage) {
  stage.className = "pid-tool__grid";
  stage.style = "--regss: var(--accent); --rss: var(--ochre); --tss: var(--muted)";
  stage.innerHTML = `<div>
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">Touch or click to take over</p>
      <canvas tabindex="0" role="application" aria-label="Scatter plot of 11 points with a line through the mean point. The up and down arrow keys turn the line."></canvas></div>
      <div class="pid-tool__buttons"><button type="button" class="best">Least squares line</button><button type="button" class="pid-tool__play"></button></div>
    </div>
    <div class="pid-tool__side">
      <div class="meter" style="--own: var(--regss)"><b>RegSS + RSS</b><output class="both"></output>
        <span class="track"><i class="regss"></i><i class="rss" style="background: var(--rss)"></i><u></u></span>
        <small><span style="color: var(--regss)">■</span> RegSS <b class="regss-text"></b>, from the mean to the line<br>
        <span style="color: var(--rss)">■</span> RSS <b class="rss-text"></b>, from the line to the points</small></div>
      ${meter("tss", "TSS", "from the mean to the points: it does not depend on the line")}
      <p class="pid-tool__note" aria-live="polite"></p>
      <p class="pid-tool__hint">Drag the round handle, or use the arrow keys. The mark on the upper bar is TSS.</p>
    </div>`;
  const canvas = stage.querySelector("canvas"), find = (s) => stage.querySelector(s);
  let slope = BEST, stop = () => {}, plot;

  function draw() {
    const m = calculate(slope), both = m.regss + m.rss, [low, high] = RANGE.x;
    plot = frame(canvas, { ...RANGE, xTicks: [4, 6, 8, 10, 12, 14], yTicks: [4, 6, 8, 10, 12], xLabel: "x", yLabel: "y" });
    const { c, px, py, ix } = plot;
    plot.line([[low, m.my], [high, m.my]], c.fg, 1.25, [5, 4]);
    X.forEach((v, i) => {  // each point's two distances, side by side
      plot.line([[ix(px(v) - 2.5), m.my], [ix(px(v) - 2.5), m.at(v)]], c.accent, 4);
      plot.line([[ix(px(v) + 2.5), m.at(v)], [ix(px(v) + 2.5), Y[i]]], c.ochre, 4);
    });
    plot.line([[low, m.at(low)], [high, m.at(high)]], c.fg, 2.25);
    X.forEach((v, i) => plot.dot(v, Y[i], c.fg, 4));
    plot.text(low, m.my, "mean of y", c.muted, "left", [4, -6]);
    plot.ring(HANDLE, m.at(HANDLE), c.fg, 9);
    plot.dot(m.mx, m.my, c.fg, 5);

    find("i.regss").style.width = `${(100 * m.regss) / MOST}%`;
    Object.assign(find("i.rss").style, { left: `${(100 * m.regss) / MOST}%`, width: `${(100 * m.rss) / MOST}%` });
    find("u").style.left = `${(100 * m.tss) / MOST}%`;
    find(".both").textContent = both.toFixed(2);
    find(".regss-text").textContent = m.regss.toFixed(2);
    find(".rss-text").textContent = m.rss.toFixed(2);
    measure(stage, "tss", m.tss.toFixed(2), m.tss / MOST);
    const gap = both - m.tss;
    find(".pid-tool__note").textContent = `Slope ${written(slope)}: the two parts ${Math.abs(gap) < 0.05 ? "add up to TSS." : `come to ${Math.abs(gap).toFixed(2)} ${gap > 0 ? "more" : "less"} than TSS.`}`;
  }
  function put([v]) { slope = clamp(v, ...LIMITS); draw(); }
  const settle = (v) => put([[BEST, 0].find((s) => Math.abs(s - v) < 0.012) ?? v]);  // a finger finds the two slopes too

  find(".best").addEventListener("click", () => { stop(); stop = glide([slope], [BEST], put); });
  drag(canvas, {
    grab: (a, b) => (Math.hypot(a - plot.px(HANDLE), b - plot.py(calculate(slope).at(HANDLE))) < 28 ? "handle" : null),
    move(_, a, b) {
      play.stop();
      stop();
      const { mx, my } = calculate(slope);
      settle((plot.iy(b) - my) / (HANDLE - mx));
    },
  });
  arrows(canvas, (dx, dy) => { stop(); if (dy) settle(Math.round((slope + 0.05 * dy) * 20) / 20); });
  const play = tour(stage, [[BEST], [0.75], [-0.15]], {
    now: () => (stop(), [slope]), put, move: 3000,
    where: () => ({ x: plot.px(HANDLE), y: plot.py(Math.min(7.3, calculate(slope).at(HANDLE))), above: false }),  // below the points
  });
  draw();
  redrawOn(canvas, draw);
}
