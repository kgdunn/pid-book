// The first component of a swarm in three dimensions. A line through the center can point anywhere. Each observation has its
// score on that line, and a distance to it. The three scaled variables have a variance of 3 together, and every line
// divides it in two: what the scores have, and what is left. So the line with the largest variance of its scores is
// also the one that leaves the least. The second component is found in what is left, at right angles to the first; and
// whoever looks straight at the plane of the two sees the score plot.
//
// The end of the line that is nearer to the reader lies on a half sphere, and every direction is one place on it: so a
// drag over the screen reaches them all.

import { arrows, between, result, t } from "./parts.js";
import { autoplay } from "./play.js";
import { clamp, drag, frame, redrawOn, turnable } from "./plot.js";
import { components, dot, size, spread } from "./matrix.js";

/** 24 observations of three variables, centered and scaled. */
export const SWARM = [[0.99,-0.11,0.92],[-1.24,-0.56,-1.3],[-0.77,-1.48,-1.51],[0.75,-0.61,-0.51],[-0.63,-0.16,-0.6],[1.86,1.93,0.46],[0.36,0.18,-0.48],[-0.61,-0.64,1.1],[0.18,0.51,-1.37],[-0.34,-0.5,1.31],[1.47,1.63,0.93],[-0.14,-0.9,0.16],[-0.44,-0.32,0.51],[-0.27,0.56,-0.74],[-0.06,-0.0,-1.15],[0.53,1.1,1.5],[-0.12,0.29,0.58],[-1.67,-1.7,-1.31],[0.2,0.75,0.39],[-2.07,-1.14,-0.22],[0.9,0.3,0.15],[1.95,1.89,0.4],[-0.44,0.28,-1.09],[-0.39,-1.3,1.85]];
const BEST = components(SWARM), LONG = 2.55;  // the three components, and half the length of a line
const unit = (v) => v.map((a) => a / size(v)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** How lines at right angles divide the total variance: that of the scores on each line, and what is left. */
export function divide(lines) {
  const total = SWARM[0].reduce((s, _, k) => s + spread(SWARM.map((r) => r[k])) ** 2, 0), own = lines.map((w) => spread(SWARM.map((r) => dot(r, w))) ** 2);
  return { total, own, left: total - own.reduce((s, v) => s + v, 0) };
}
/** The view: what points to the right, up, and to the reader. */
export function look(turn, tilt) {
  const [c, s, d, e] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)];
  return [[c, s, 0], [-e * s, e * c, d], [d * s, -d * c, e]];
}
const START = look(0.62, 0.36);

export default function (stage) {
  const choice = (key, name) => `<button type="button" class="choice" data-step="${key}">${name}</button>`;
  stage.innerHTML = `<div class="pid-tool__buttons">${choice("first", t("First component"))}${choice("second", t("Second component"))}${choice("plane", t("Score plot"))}</div>
    <div class="pid-tool__grid">
      <div class="pid-tool__plot"><p class="pid-tool__invite" aria-hidden="true">${t("Touch or click to take over")}</p>
        <canvas class="space" data-main tabindex="0" role="application" style="aspect-ratio: 0.94; touch-action: pan-y pinch-zoom" aria-label="${t("A swarm of 24 observations in three dimensions, with a line through its center. The arrow keys turn the line.")}"></canvas></div>
      <div class="pid-tool__side">
        <p class="scores-name"></p>
        <canvas class="line" role="img" style="aspect-ratio: 3.6" aria-label="${t("The scores: the place of each observation along the line")}"></canvas>
        <p>${t("Variance of the three variables, divided")}</p>
        <div class="pid-tool__parts" role="img" aria-label="${t("The variance of the scores and what is left, as parts of one bar")}"><i data-part="0"><b>t₁</b></i><i data-part="1"><b>t₂</b></i><i data-part="2"><b></b></i></div>
        ${result("v1", `<b style="color: var(--accent)">${t("Scores t₁")}</b>`, "")}
        ${result("v2", `<b style="color: var(--third)">${t("Scores t₂")}</b>`, "")}
        ${result("left", `<b style="color: var(--ochre)">${t("Left over, as residuals")}</b>`, "")}
        ${result("total", t("Their sum"), '<span class="sum"></span>')}
        <div class="pid-tool__buttons"><button type="button" class="reveal" aria-pressed="false">${t("Reveal best line")}</button><button type="button" class="pid-tool__play"></button></div>
      </div>
    </div>
    <div class="pid-tool__stack">${[t("Drag the end of the line to turn it. Drag beside it to look from another side."), t("Seen from the front, the plane is the score plot: t₁ across and t₂ up. Drag to look from another side.")].map((s) => `<p class="pid-tool__hint">${s}</p>`).join("")}</div>`;
  const find = (s) => stage.querySelector(s), canvas = find(".space"), strip = find("canvas.line");
  let view = START, step = "first", line = unit([0.15, -0.55, 0.8]), second = null, open = false, flat = 0, plot, moving = 0;
  const lines = () => (second ? [line, second] : [line]), turned = () => lines().at(-1);
  const seen = (p) => [dot(p, view[0]), dot(p, view[1])], depth = (p) => dot(p, view[2]);
  const along = (w, s) => w.map((v) => v * s), front = (w) => (depth(w) < 0 ? -1 : 1);

  function draw() {
    const wide = canvas.clientWidth / canvas.clientHeight, span = 3.05;
    plot = frame(canvas, { x: [-span * wide, span * wide], y: [-span, span] });
    const { c, ctx } = plot, green = getComputedStyle(canvas).getPropertyValue("--third").trim(), colors = [c.accent, green], own = lines(), fade = 1 - flat;
    ctx.globalAlpha = Math.max(fade, 0.25);
    for (let k = 0; k < 3; k++) {
      const axis = [0, 0, 0]; axis[k] = 1;
      plot.line([seen(along(axis, -2.3)), seen(along(axis, 2.3))], c.muted, 1, [3, 4]);
      plot.text(...seen(along(axis, 2.55)), ["x₁", "x₂", "x₃"][k], c.muted, "center", [0, 4]);
    }
    ctx.globalAlpha = 1;
    if (second) {  // the plane
      const corner = (a, b) => seen(line.map((v, k) => 2.45 * a * v + 1.75 * b * second[k]));
      plot.area([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], c.soft);
    }
    const shade = (r) => 0.45 + 0.55 * clamp((depth(r) + 2.4) / 4.8, 0, 1);  // farther away is fainter
    for (const r of [...SWARM].sort((a, b) => depth(a) - depth(b))) {
      const foot = own.reduce((s, w) => s.map((v, k) => v + dot(r, w) * w[k]), [0, 0, 0]);
      ctx.globalAlpha = shade(r);
      plot.line([seen(r), seen(foot)], c.ochre, 1.5);
      if (own.length === 1) plot.dot(...seen(foot), c.accent, 3);
      plot.dot(...seen(r), c.fg, 3.6 + 1.2 * shade(r));
    }
    ctx.globalAlpha = 1;
    own.forEach((w, i) => plot.line([seen(along(w, -LONG)), seen(along(w, LONG))], colors[i], 3));
    if (open) { const w = BEST[own.length - 1].vector; plot.line([seen(along(w, -LONG)), seen(along(w, LONG))], c.fg, 2, [2, 4]); }
    if (step !== "plane") { const w = turned(), tip = along(w, front(w) * LONG); plot.ring(...seen(tip), colors[own.length - 1], 9); }
    else if (flat > 0.98) own.forEach((w, i) => plot.text(...seen(along(w, LONG)), ["t₁", "t₂"][i], colors[i], i ? "left" : "center", i ? [8, 10] : [0, -10]));

    const scores = SWARM.map((r) => dot(r, turned())), chart = frame(strip, { x: [-3.4, 3.4], y: [0, 1], xTicks: [-3, -2, -1, 0, 1, 2, 3].map((v) => [v, String(v).replace("-", "−")]) }), sd = spread(scores);
    chart.area([[-sd, 0.1], [sd, 0.1], [sd, 0.9], [-sd, 0.9]], own.length === 1 ? c.soft : `color-mix(in srgb, ${green} 20%, transparent)`);
    chart.ctx.globalAlpha = 0.75;
    for (const s of scores) chart.dot(s, 0.5, colors[own.length - 1], 5);
    chart.ctx.globalAlpha = 1;
    find(".scores-name").textContent = second ? t("Scores t₂, and one standard deviation each way") : t("Scores t₁, and one standard deviation each way");

    const { total, own: parts, left } = divide(own), shown = [parts[0], parts[1] ?? 0].map((v) => Math.round(100 * v) / 100), rest = Math.round(100 * (Math.round(100 * total) / 100 - shown[0] - shown[1])) / 100;
    [parts[0], parts[1] ?? 0, left].forEach((v, i) => { const part = find(`[data-part="${i}"]`); part.style.flexGrow = Math.max(v, 0.0001); part.style.background = [c.accent, green, c.ochre][i]; part.firstChild.hidden = v < 0.25; });
    find("output.v1").textContent = shown[0].toFixed(2);
    find("output.v2").textContent = second ? shown[1].toFixed(2) : "–";
    find("output.left").textContent = rest.toFixed(2);
    find("output.total").textContent = (shown[0] + shown[1] + rest).toFixed(2);
    find(".sum").textContent = [shown[0], ...(second ? [shown[1]] : []), rest].map((v) => v.toFixed(2)).join(" + ");
    for (const e of stage.querySelectorAll("[data-step]")) e.setAttribute("aria-pressed", e.dataset.step === step);
    find(".reveal").setAttribute("aria-pressed", open);
    find(".reveal").disabled = step === "plane";
    stage.querySelectorAll(".pid-tool__hint").forEach((e, i) => e.toggleAttribute("aria-hidden", (i === 1) !== (step === "plane")));
  }

  /** Turn the chosen line so that its front end lies below (x, y) on the screen, in the units of the plot. */
  function aim(x, y) {
    const k = Math.min(1, 0.999 * LONG / Math.hypot(x, y)) / LONG, [a, b] = [x * k, y * k], up = Math.sqrt(Math.max(0, 1 - a * a - b * b));
    let w = view[0].map((_, i) => a * view[0][i] + b * view[1][i] + up * view[2][i]);
    if (second) { const along1 = dot(w, line); w = w.map((v, i) => v - along1 * line[i]); if (size(w) < 1e-3) return; }
    w = unit(w);
    if (second) second = w; else line = w;
  }
  /** Go in `ms` from what is there to a view and to lines; the numbers on the way are made into directions again. */
  function glide(to, ms = 900, done = () => {}) {
    cancelAnimationFrame(moving);
    const target = { view, line, second, flat, ...to }, near = (a, b) => (dot(a, b) < 0 ? a.map((v) => -v) : a);
    const from = { view, line: near(line, target.line), second: second && target.second ? near(second, target.second) : target.second, flat }, began = performance.now();
    (function go(now) {
      const f = clamp((now - began) / ms, 0, 1), mix = (a, b) => unit(between(a, b, f));
      line = mix(from.line, target.line);
      if (target.second) { const near1 = mix(from.second, target.second), lean1 = dot(near1, line); second = unit(near1.map((v, i) => v - lean1 * line[i])); } else second = null;
      const right = mix(from.view[0], target.view[0]), up = from.view[1].map((_, i) => between(from.view[1], target.view[1], f)[i]), lean = dot(up, right);
      const top = unit(up.map((v, i) => v - lean * right[i]));
      view = f < 1 ? [right, top, cross(right, top)] : target.view;
      flat = between([from.flat], [target.flat], f)[0];
      draw();
      if (f < 1) moving = requestAnimationFrame(go); else done();
    })(began);
  }
  const P = BEST.map((b) => b.vector), FLAT = [P[0], P[1], cross(P[0], P[1])];
  function show(key) {
    step = key;
    if (key === "first") { open = false; glide({ second: null, view: START, flat: 0 }); }
    if (key === "second") { open = false; second ??= unit(cross(P[0], [0.3, 0.2, 1])); glide({ line: P[0], view: START, flat: 0 }); }
    if (key === "plane") { open = false; second ??= P[1]; glide({ line: P[0], second: P[1], view: FLAT, flat: 1 }, 1600); }
  }
  for (const e of stage.querySelectorAll("[data-step]")) e.addEventListener("click", () => show(e.dataset.step));
  find(".reveal").addEventListener("click", () => { open = !open; draw(); });

  const tip = () => { const w = turned(); return seen(along(w, front(w) * LONG)); }, rotate = (dx, dy) => {
    cancelAnimationFrame(moving); flat = 0;
    const [r, u, n] = view, spin = (a, b, angle) => [a.map((v, i) => Math.cos(angle) * v + Math.sin(angle) * b[i]), a.map((v, i) => -Math.sin(angle) * v + Math.cos(angle) * b[i])];
    const [r1, n1] = spin(r, n, dx), [u1, n2] = spin(u, n1, dy);
    view = [r1, u1, n2]; draw();
  };
  let held = false;  // the end of the line; any other drag turns the view
  drag(canvas, {
    grab(x, y) { const [a, b] = tip(); held = step !== "plane" && Math.hypot(x - plot.px(a), y - plot.py(b)) < 34; return held ? "tip" : null; },
    move(_, x, y) { cancelAnimationFrame(moving); aim(plot.ix(x), plot.iy(y)); draw(); },
  });
  turnable(canvas, { on: () => !held, by: (dx, dy) => rotate(-0.009 * dx, 0.009 * dy) });
  arrows(canvas, (dx, dy) => { const [a, b] = tip(); cancelAnimationFrame(moving); if (step === "plane") rotate(-0.1 * dx, 0.1 * dy); else { aim(a + 0.18 * dx, b + 0.18 * dy); draw(); } });

  // By itself: the line looks around and finds its best place, the second one does the same, and the view turns to the plane.
  const places = [[1.4, 1.9], [2.3, -0.4], [0.9, 2.2], [-0.3, 2.3]];
  let time = 0, stop = 0;
  const SCRIPT = [
    ...places.map(([x, y]) => [1100, () => { const was = [line, second]; aim(x, y); const to = line; [line, second] = was; glide({ line: to }, 950); }]),
    [2600, () => glide({ line: P[0] }, 1100)], [1500, () => show("second")],
    [1300, () => { const was = second; aim(-1.6, 1.7); const to = second; second = was; glide({ second: to }, 1100); }],
    [2400, () => glide({ second: P[1] }, 1200)], [5200, () => show("plane")], [1300, () => { line = unit([0.15, -0.55, 0.8]); show("first"); }],
  ];
  autoplay(stage, {
    begin() { stop = step === "first" ? 0 : SCRIPT.length - 1; time = 0; SCRIPT[stop][1](); },
    step(ms) {
      time += ms;
      if (time > SCRIPT[stop][0]) { time = 0; stop = (stop + 1) % SCRIPT.length; SCRIPT[stop][1](); }
      const [a, b] = tip();
      return { x: plot.px(a), y: plot.py(b), above: b > 0 };
    },
    end: () => cancelAnimationFrame(moving),
  });
  draw();
  redrawOn(canvas, draw); redrawOn(strip, draw);
}
