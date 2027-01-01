// Helpers for interactive figures. The same file serves two sites, so a change to one copy goes to the other:
//   kgdunn/learnche-site  static/js/plot.js               (content/posts/<slug>/<name>.js import it)
//   kgdunn/pid-book       _static/js/interactive/plot.js  (the tools beside it import it)
// frame() clears a canvas, draws the grid and returns scales and pens; fit() is least squares;
// drag() lets the reader move things, and turnable() lets the reader turn one.

export const sum = (values) => values.reduce((a, b) => a + b, 0);
export const mean = (values) => sum(values) / values.length;
export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// A repeatable random stream, and standard normal values drawn from it.
export function seeded(seed) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}
export const normal = (uniform) => Math.sqrt(-2 * Math.log(uniform() + 1e-12)) * Math.cos(2 * Math.PI * uniform());

// The straight line that predicts y from x, by least squares, and how the variation splits.
export function fit(x, y) {
  const n = x.length, mx = mean(x), my = mean(y);
  const sxx = sum(x.map((v) => (v - mx) ** 2)), tss = sum(y.map((v) => (v - my) ** 2));
  const slope = sum(x.map((v, i) => (v - mx) * (y[i] - my))) / sxx, intercept = my - slope * mx;
  const rss = sum(y.map((v, i) => (v - intercept - slope * x[i]) ** 2));
  const se = Math.sqrt(rss / (n - 2)), t = t95(n - 2);
  return {
    n, mx, my, sxx, tss, rss, regss: tss - rss, slope, intercept, se, r2: 1 - rss / tss,
    at: (v) => intercept + slope * v,
    slopeInterval: [-1, 1].map((sign) => slope + (sign * t * se) / Math.sqrt(sxx)),
    // Half-widths of the 95% intervals at v: for the line itself, and for one new observation.
    confidence: (v) => t * se * Math.sqrt(1 / n + (v - mx) ** 2 / sxx),
    prediction: (v) => t * se * Math.sqrt(1 + 1 / n + (v - mx) ** 2 / sxx),
  };
}

// The t value of a 95% interval with df degrees of freedom: the Cornish-Fisher series about the
// normal value 1.96. Within 0.005 of the exact value from df = 3 upwards.
export function t95(df) {
  const z = 1.959964, p = (k) => z ** k;
  return z + (p(3) + z) / (4 * df) + (5 * p(5) + 16 * p(3) + 3 * z) / (96 * df ** 2)
    + (3 * p(7) + 19 * p(5) + 17 * p(3) - 15 * z) / (384 * df ** 3)
    + (79 * p(9) + 776 * p(7) + 1482 * p(5) - 1920 * p(3) - 945 * z) / (92160 * df ** 4);
}

// The site's colours, as the stylesheet has them now (light or dark), at this element.
export function colours(element = document.documentElement) {
  const css = getComputedStyle(element);
  const read = (name) => css.getPropertyValue(`--${name}`).trim();
  return { fg: read("fg"), muted: read("muted"), accent: read("accent"), soft: read("accent-soft"),
    ochre: read("ochre"), line: read("line"), card: read("card") };
}

// The scales of a plot on this canvas: px, py map data to pixels and ix, iy map back.
// x and y are [low, high].
export function scales(canvas, { x, y }) {
  const w = canvas.clientWidth, h = canvas.clientHeight, pad = { left: 34, right: 10, top: 10, bottom: 26 };
  return {
    w, h, pad,
    px: (v) => pad.left + ((v - x[0]) / (x[1] - x[0])) * (w - pad.left - pad.right),
    py: (v) => h - pad.bottom - ((v - y[0]) / (y[1] - y[0])) * (h - pad.top - pad.bottom),
    ix: (p) => x[0] + ((p - pad.left) / (w - pad.left - pad.right)) * (x[1] - x[0]),
    iy: (p) => y[0] + ((h - pad.bottom - p) / (h - pad.top - pad.bottom)) * (y[1] - y[0]),
  };
}

// Clear the canvas, draw the grid and its numbers, and return the scales with a few pens.
// The ticks are the grid lines to draw: a number, or [number, label].
export function frame(canvas, { x, y, xTicks = [], yTicks = [], xLabel = "", yLabel = "" }) {
  const c = colours(canvas), ctx = canvas.getContext("2d"), ratio = devicePixelRatio || 1;
  const { w, h, pad, px, py, ix, iy } = scales(canvas, { x, y });
  if (canvas.width !== Math.round(w * ratio)) { canvas.width = w * ratio; canvas.height = h * ratio; }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);

  ctx.font = getComputedStyle(canvas).getPropertyValue("--axis-font").trim() || "12px system-ui, sans-serif";  // a style sheet can set it
  ctx.fillStyle = c.muted; ctx.strokeStyle = c.line; ctx.lineWidth = 1;
  for (const [v, label = v] of xTicks.map((tick) => [tick].flat())) {
    ctx.beginPath(); ctx.moveTo(px(v), py(y[0])); ctx.lineTo(px(v), py(y[1])); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillText(label, px(v), h - 8);
  }
  for (const [v, label = v] of yTicks.map((tick) => [tick].flat())) {
    ctx.beginPath(); ctx.moveTo(px(x[0]), py(v)); ctx.lineTo(px(x[1]), py(v)); ctx.stroke();
    ctx.textAlign = "right"; ctx.fillText(label, Math.max(pad.left - 6, ctx.measureText(label).width), py(v) + 4);  // a long number keeps its first digit
  }
  ctx.textAlign = "right"; ctx.fillText(xLabel, w - pad.right - 4, h - pad.bottom - 6);
  ctx.textAlign = "left"; ctx.fillText(yLabel, pad.left + 6, pad.top + 12);

  const path = (points) => { ctx.beginPath(); points.forEach(([a, b], i) => (i ? ctx.lineTo(px(a), py(b)) : ctx.moveTo(px(a), py(b)))); };
  return {
    ctx, c, w, h, px, py, ix, iy,
    line(points, colour, width = 2, dash = []) {
      path(points); ctx.setLineDash(dash); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]);
    },
    area(points, colour) { path(points); ctx.closePath(); ctx.fillStyle = colour; ctx.fill(); },
    dot(a, b, colour = c.fg, radius = 3.5) { ctx.beginPath(); ctx.arc(px(a), py(b), radius, 0, 2 * Math.PI); ctx.fillStyle = colour; ctx.fill(); },
    ring(a, b, colour = c.fg, radius = 6) {  // an open circle: a value not yet measured
      ctx.beginPath(); ctx.arc(px(a), py(b), radius, 0, 2 * Math.PI);
      ctx.fillStyle = c.card; ctx.fill(); ctx.strokeStyle = colour; ctx.lineWidth = 2; ctx.stroke();
    },
    text(a, b, words, colour = c.fg, align = "left", [dx, dy] = [8, 4]) {
      ctx.fillStyle = colour; ctx.textAlign = align; ctx.fillText(words, px(a) + dx, py(b) + dy);
    },
  };
}

// Draw again when the canvas changes size or the colours change: the system's scheme flips, or
// the reader uses the light/dark switch (which sets data-theme on <html>).
export function redrawOn(canvas, draw) {
  new ResizeObserver(draw).observe(canvas);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
  new MutationObserver(draw).observe(document.documentElement, { attributeFilter: ["data-theme"] });
}

// Let the reader drag things on a canvas with a mouse, pen or finger. grab(x, y) returns what is
// under the pointer, or null; move(thing, x, y) follows it; tap(x, y) is a click on nothing.
// A finger that lands on nothing still scrolls the page: only a grabbed thing holds the touch,
// and a tap counts when the pointer lifts where it landed, not when a scroll passes over.
export function drag(canvas, { grab, move, tap = () => {}, drop = () => {} }) {
  let held = null, down = null;
  const at = (event) => { const box = canvas.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; };
  canvas.addEventListener("touchstart", (event) => { if (grab(...at(event.touches[0])) !== null) event.preventDefault(); }, { passive: false });
  canvas.addEventListener("pointerdown", (event) => {
    held = grab(...at(event));
    down = at(event);
    if (held === null) return;
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (event) => {
    if (held !== null) return move(held, ...at(event));
    canvas.style.cursor = grab(...at(event)) === null ? "" : "grab";
  });
  canvas.addEventListener("pointerup", (event) => {
    const [x, y] = at(event);
    if (held !== null) drop(held);
    else if (down && Math.hypot(x - down[0], y - down[1]) < 8) tap(x, y);
    held = down = null;
    canvas.style.cursor = "";
  });
  canvas.addEventListener("pointercancel", () => { if (held !== null) drop(held); held = down = null; });
}

// Let the reader turn a thing by dragging it: by(dx, dy) gets each step of the drag, in px. A mouse turns it any
// way. A finger turns it if the drag sets off within 70 degrees of sideways, and from then on any way; a steeper
// swipe stays the page's, which scrolls. The element's style must say `touch-action: pan-y pinch-zoom`. Left to
// itself, a browser then draws the line at 45 degrees, and lets the thing twitch before it takes a steeper drag
// away: a reader meets that as a figure that sticks.
// A finger's drag is judged once, at the moment the browser asks whether it may scroll (the first touchmove, which
// comes when the finger has travelled some 15 px). That answer cannot be changed: a browser that has begun to scroll
// goes on, and one that was told no does not start. So nothing turns before it, and a drag that sets off steeply
// and then bends sideways stays the page's. One pointer turns the thing: a second finger zooms the page.
// on() says whether it may turn now; begin() and end() frame a turn; tap(event) is a press that never moved.
// A thing that follows the pointer itself, and not the steps of the drag, reads where the pointer is: begin(at) and
// by(dx, dy, at) get it, with clientX and clientY. The heatmap of the article on similarity reads its cells so.
// every() says whether every drag of a finger is ours, a steep one too. Then a swipe that starts on the thing no
// longer scrolls the page, so it is only for a thing that the reader has taken up (pressed its button, or touched
// it) and can leave again; its style then says `touch-action: pinch-zoom`, and its words say where to swipe to scroll.
export function turnable(element, { by, on = () => true, every = () => false, begin = () => {}, end = () => {}, tap = () => {} }) {
  const STEEPEST = Math.tan(70 * Math.PI / 180);  // the slope of the steepest drag of a finger that is ours
  const SETS_OFF = 5, NEVER_ASKED = 30;  // px: where a mouse's drag has a direction, and where a finger's is ours unasked
  let held = null, turned = false;  // the pointer that is down, and whether the last press became a turn
  const judge = (x, y, ours) => {  // once for each press; held.ours is undefined until then
    held.ours = ours ?? (every() || Math.abs(y - held.y) <= STEEPEST * Math.abs(x - held.x));
    if (!held.ours) return;
    Object.assign(held, { x, y });  // the turn counts from here, so the thing does not jump
    turned = true;
    begin({ clientX: x, clientY: y });
  };
  const drop = (event) => {
    if (event.pointerId !== held?.id) return;
    const was = held;
    held = null;
    if (was.ours) end();
    else if (event.type === "pointerup" && !was.moved) tap(event);
  };
  element.addEventListener("pointerdown", (event) => {
    turned = false;
    if (held) return drop({ pointerId: held.id });  // a second finger: the two of them zoom the page
    if (!on() || (event.pointerType === "mouse" && event.button)) return;
    held = { id: event.pointerId, x: event.clientX, y: event.clientY, finger: event.pointerType === "touch" };
    if (!held.finger) element.setPointerCapture(event.pointerId);  // a mouse may leave the element; a finger is followed anyway
  });
  element.addEventListener("pointermove", (event) => {
    if (event.pointerId !== held?.id) return;
    if (!held.finger && !event.buttons) return drop(event);  // the button came up where no event told of it
    const dx = event.clientX - held.x, dy = event.clientY - held.y;
    if (held.ours === undefined) {
      const far = Math.hypot(dx, dy);
      held.moved ||= far >= SETS_OFF;
      // A browser that sends no touchmove has by now taken a steep drag away by itself: what is left is ours.
      // It takes two moves this far out to know that: on a fast flick the first of them comes just before the touchmove.
      const unasked = held.finger && far >= NEVER_ASKED && held.far >= NEVER_ASKED;
      held.far = far;
      if (held.finger ? unasked : held.moved) judge(event.clientX, event.clientY, true);
      return;
    }
    if (!held.ours) return;
    Object.assign(held, { x: event.clientX, y: event.clientY });
    if (dx || dy) by(dx, dy, event);
  });
  element.addEventListener("touchmove", (event) => {
    if (!held?.finger || event.touches.length > 1) return;
    if (held.ours === undefined) judge(event.touches[0].clientX, event.touches[0].clientY);
    if (held.ours && event.cancelable) event.preventDefault();
  }, { passive: false });
  for (const type of ["pointerup", "pointercancel"]) element.addEventListener(type, drop);
  // A drag with a mouse ends in a click: that click is not a tap on the thing.
  element.addEventListener("click", (event) => { if (turned) event.stopImmediatePropagation(); turned = false; }, { capture: true });
}
