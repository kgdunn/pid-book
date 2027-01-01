// The long-term reference set. Nothing was changed in these 300 batches, and two groups of ten next to each other still
// differ. Slide the pair of groups along the record: every place gives one difference, and the 281 of them show how
// large a difference chance alone makes. The line at 3.04, the difference seen with system B, can be moved.
// Data: openmv.net/info/batch-yields. Both sliders lie along the axis of the plot below them.

import { arrows, between, result, written } from "./parts.js";
import { atThumb, autoplay } from "./play.js";
import { clamp, frame, redrawOn, sum, turnable } from "./plot.js";

export const YIELDS = [
  79.9, 70.3, 85.6, 84.9, 78.3, 76, 89.6, 81.2, 72.7, 78.7, 84.9, 75.3, 74.8, 74.3, 77.7, 80.5, 72.2, 78.7, 80.8, 75,
  78.8, 86.6, 84, 85.9, 84, 76.8, 82.9, 78.3, 81.4, 82.8, 74.5, 69.2, 83.5, 81.5, 83.3, 73.4, 80.8, 82.1, 78.6, 75.9,
  81.8, 86.7, 72.1, 80.8, 88.7, 73.7, 83.3, 87.4, 80.4, 83.9, 74.1, 74.7, 80.5, 74.5, 80.2, 80.4, 87.7, 62.4, 88.2, 70.8,
  98.2, 68.2, 80.6, 80.9, 84.8, 83.9, 80.8, 88.6, 73.4, 77.9, 89.4, 73.9, 85.7, 85, 77.9, 81.1, 69.7, 87.4, 74.5, 81.5,
  69, 90, 71.8, 81.7, 72.4, 92.4, 79.2, 81, 77.8, 77.5, 98.6, 70.5, 83.5, 76.1, 69.2, 83.4, 68.2, 91.2, 82.7, 78.7,
  81.2, 81.3, 78.7, 82.7, 76.6, 91, 72, 92.1, 65.2, 81.2, 89.5, 71.4, 89.1, 73.2, 83.2, 80.5, 72.8, 81.4, 83.6, 75.3,
  83, 82.4, 74.4, 90.2, 71.2, 94, 77.8, 82.7, 93.6, 74.2, 80.3, 82.1, 68, 72.5, 69.6, 79.1, 77.7, 88.2, 70.9, 73.2,
  92.7, 81.1, 74.8, 88.3, 71.5, 89.5, 82.3, 74.6, 80.8, 86.4, 90.6, 78.4, 81.7, 79, 88.2, 85.7, 76.5, 81.2, 85, 72.2,
  81.3, 91.1, 85.2, 75.6, 74.4, 75, 81.2, 77.8, 84, 90.5, 73.5, 84.2, 69.7, 83.2, 84.6, 78.1, 87.3, 82.2, 91.5, 74.9,
  80.4, 90.3, 80.1, 77.6, 73.7, 78.2, 84.1, 79, 76.3, 74.3, 84.8, 78.4, 79.2, 72.8, 83.9, 85.1, 73.9, 87.1, 76.5, 81.2,
  80, 83.6, 76.6, 83.9, 83.8, 76.7, 74.8, 80.5, 83.1, 76.3, 79.6, 80.3, 70.2, 80.6, 79.9, 80.7, 97.9, 71.9, 90.5, 76.5,
  87.3, 81.5, 84.6, 85.8, 78.8, 68.6, 76.9, 88, 75, 88.3, 83.4, 73.7, 74.4, 79.9, 78.3, 88.7, 73.8, 90, 62.9, 88.9,
  85.1, 80, 82.1, 77.2, 86, 71.3, 88.6, 72.9, 79.5, 75.8, 78.2, 62.7, 82.4, 70.4, 95.5, 83.7, 81.4, 92.5, 75.5, 91.8,
  78.9, 91.5, 81.5, 88.7, 81.8, 80.4, 66.1, 85.4, 81.6, 83.4, 80.5, 78.8, 85.6, 73.7, 82.8, 77.9, 72.5, 92.8, 90.5, 83.4,
  72.9, 84.7, 80.7, 80.7, 91.1, 80.6, 80.8, 83.5, 80.9, 68.4, 92.7, 73.3, 80.5, 81.2, 87.1, 69.2, 81.9, 73.9, 78.6, 80.5,
];
export const SEEN = 3.04;
const N = 10, LAST = YIELDS.length - 2 * N, D = [-10, 10], BIN = 0.4;  // of the dots

/** The averages of both groups when the first one begins at this batch (from 0), and their difference. */
export function calculate(start) {
  const average = (from) => Math.round(10 * sum(YIELDS.slice(from, from + N))) / 100, [first, second] = [average(start), average(start + N)];
  return { first, second, difference: Math.round(100 * (second - first)) / 100 };
}
export const differences = Array.from({ length: LAST + 1 }, (_, k) => calculate(k).difference);

export default function (stage) {
  const along = (id, name, low, high) => `<label class="pid-tool__slider along"><span>${name}</span><output for="${id}"></output><input type="range" id="${id}" min="${low}" max="${high}" step="any"></label>`;
  stage.innerHTML = `<div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">Touch or click to take over</p>
      ${along("ref-start", "Compare batches", 0, YIELDS.length + 1)}
      <canvas class="record" data-main tabindex="0" role="application" style="aspect-ratio: var(--flat, 4.4); touch-action: pan-y pinch-zoom; cursor: ew-resize" aria-label="The yield of 300 batches in time order, with two groups of ten batches next to each other. The left and right arrow keys move the groups."></canvas>
      <p class="pid-tool__key"><span class="plain">Yield [%] of 300 batches, in time order, with the averages of both groups</span></p>
      ${along("ref-seen", "The difference seen with system B", ...D)}
      <canvas class="dots" role="img" style="aspect-ratio: var(--wide, 3); touch-action: pan-y pinch-zoom; cursor: ew-resize" aria-label="A dot plot of the differences between the averages of two groups, with a line at the difference seen with system B."></canvas>
      <p class="pid-tool__key"><span class="plain">One dot for each place of the two groups. Orange: as large as the difference seen, or larger</span></p></div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        ${result("difference", "This difference", '<span class="difference-sum"></span>')}
        <div class="pid-tool__buttons"><button type="button" class="back">Back to 3.04</button><button type="button" class="pid-tool__play"></button></div>
      </div>
      <div class="pid-tool__side">
        ${result("large", "As large, or larger", '<span class="large-sum"></span>')}
        <p class="pid-tool__hint">Nothing was changed in this period: every difference is chance.</p>
      </div>
    </div>`;
  const find = (s) => stage.querySelector(s), [top, bottom] = ["canvas.record", "canvas.dots"].map(find), [starting, seeing] = ["#ref-start", "#ref-seen"].map(find);
  let start = 0, seen = SEEN, count = 1, record, dots, time = 0;  // count: the places done so far

  function draw() {
    const m = calculate(start), edge = start + N + 0.5;
    record = frame(top, { x: [0, YIELDS.length + 1], y: [58, 102], xTicks: [50, 100, 150, 200, 250, 300], yTicks: [60, 80, 100] });
    const { c, ctx } = record, pink = getComputedStyle(top).getPropertyValue("--mean").trim(), wide = top.clientWidth;
    for (const [from, colour] of [[start, c.fg], [start + N, pink]]) { ctx.globalAlpha = 0.18; record.area([[from + 0.5, 58], [from + 0.5, 102], [from + N + 0.5, 102], [from + N + 0.5, 58]], colour); ctx.globalAlpha = 1; }
    YIELDS.forEach((v, i) => record.dot(i + 1, v, c.accent, wide > 500 ? 2.2 : 1.4));
    record.line([[start + 0.5, m.first], [edge, m.first]], c.fg, 3.5);
    record.line([[edge, m.second], [edge + N, m.second]], pink, 3.5);

    dots = frame(bottom, { x: D, y: [0, 1], xTicks: [-10, -5, 0, 5, 10] });
    const columns = new Map(), places = [];
    differences.slice(0, count).forEach((d, k) => { const b = Math.floor(d / BIN); columns.set(b, [...(columns.get(b) ?? []), [d, k]]); });
    const radius = Math.max(0.5, Math.min(0.46 * (dots.px(BIN) - dots.px(0)), (dots.py(0) - dots.py(1)) / 2 / 27)), each = (2 * radius) / (dots.py(0) - dots.py(1));
    for (const [b, column] of columns) column.sort(([p], [q]) => p - q).forEach(([d, k], row) => places.push([(b + 0.5) * BIN, (row + 0.5) * each, d, k]));
    for (const [x, y, d] of places) dots.dot(x, y, d >= seen - 1e-9 ? dots.c.ochre : dots.c.accent, radius * 0.92);
    const own = places.find(([, , , k]) => k === start);
    if (own) dots.ring(own[0], own[1], dots.c.fg, Math.max(radius + 1, 4));
    dots.line([[seen, 0], [seen, 1]], pink, 2);

    const large = differences.slice(0, count).filter((d) => d >= seen - 1e-9).length;
    find("output.difference").textContent = written(m.difference, 2, true);
    find(".difference-sum").textContent = `${m.second.toFixed(2)} − ${m.first.toFixed(2)}`;
    find("output.large").textContent = `${((100 * large) / count).toFixed(0)}%`;
    find(".large-sum").textContent = `${large} of ${count} are ${written(seen)} or more`;
    find('[for="ref-start"]').textContent = `${start + 1}–${start + N} with ${start + N + 1}–${start + 2 * N}`;
    find('[for="ref-seen"]').textContent = written(seen);
    starting.value = edge; seeing.value = seen;
    starting.setAttribute("aria-valuetext", `from batch ${start + 1}`); seeing.setAttribute("aria-valuetext", seen.toFixed(2));
  }
  const all = () => (count = differences.length);
  const place = (v) => { start = clamp(Math.round(v - N - 0.5), 0, LAST); all(); draw(); };
  const line = (v) => { seen = Math.round(100 * clamp(v, -9.5, 9.5)) / 100; all(); draw(); };
  starting.addEventListener("input", () => place(Number(starting.value)));
  seeing.addEventListener("input", () => line(Number(seeing.value)));
  find(".back").addEventListener("click", () => line(SEEN));
  arrows(top, (dx, dy) => place(start + N + 0.5 + dx + 10 * dy));
  // On both plots a drag to the side moves the thing to the pointer, and a swipe up or down scrolls the page.
  const follow = (canvas, to) => turnable(canvas, { by: (dx, dy, at) => { play.stop(); to(at.clientX - canvas.getBoundingClientRect().left); } });
  follow(top, (x) => place(record.ix(x)));
  follow(bottom, (x) => line(dots.ix(x)));
  // By itself: the groups go along the record, slowly at first, and then the line of the difference moves out and back.
  const lines = [SEEN, 5, SEEN];
  let stop = 0, moved = 0;
  const play = autoplay(stage, {
    begin() { if (count === differences.length) { start = 0; count = 1; } seen = SEEN; stop = 0; time = 0; draw(); },
    step(ms) {
      time += ms;
      if (count < differences.length) {
        const pace = count < 8 ? 420 : count < 30 ? 130 : 28;
        while (time > pace && count < differences.length) { time -= pace; start = count; count += 1; }
        draw();
        if (count === differences.length) moved = -2200;
        return atThumb(starting);
      }
      moved += ms;
      [seen] = between([lines[stop]], [lines[stop + 1]], clamp(moved / 1500, 0, 1)).map((v) => Math.round(100 * v) / 100);
      if (moved > 3600) { moved = 0; if (++stop === lines.length - 1) { stop = 0; start = 0; count = 1; time = 0; } }
      draw();
      return atThumb(count === 1 ? starting : seeing);
    },
    end() { all(); requestAnimationFrame(draw); },  // later: the slider that the reader moved is read first
  });
  draw();
  redrawOn(top, draw); redrawOn(bottom, draw);
}
