// The parts that the tools beside this file share: numbers, bars, sliders, and the keys that move a point.
import { clamp } from "./plot.js";

/** A number with a true minus sign, and no sign for zero; `plus` also writes the sign of a positive one. */
export function written(v, digits = 2, plus = false) {
  const text = v.toFixed(digits), sign = Number(text);
  return (sign > 0 && plus ? "+" : sign < 0 ? "−" : "") + text.replace("-", "");
}

/** A named number with its bar; `meaning` says what it is. Its colour is the CSS variable --<key>. */
export const meter = (key, name, meaning = "") => `
  <div class="meter" data-meter="${key}" style="--own: var(--${key})"><b>${name}</b><output></output>
    <span class="track"><i></i><u hidden></u></span>${meaning && `<small>${meaning}</small>`}</div>`;

/** A named number without a bar, and the formula it comes from. Its output has the class `key`. */
export const result = (key, name, formula) => `
  <p class="result"><span>${name}</span><output class="${key}"></output><small>${formula}</small></p>`;

/** Set a meter: its text, the length of its bar (0 to 1), and the place of its mark, if it has one. */
export function measure(stage, key, text, length, mark = null) {
  const row = stage.querySelector(`[data-meter="${key}"]`), line = row.querySelector("u");
  row.querySelector("output").textContent = text;
  row.querySelector("i").style.width = `${100 * clamp(length, 0.004, 1)}%`;
  line.hidden = mark === null;
  if (mark !== null) line.style.left = `${100 * clamp(mark, 0, 1)}%`;
}

const sets = new Map();  // what MathJax made of each piece
/** Write a formula in LaTeX into `place`, in pieces between which it may break on a phone. The MathJax of the page sets it, and
 *  each piece once, so that the formula can follow a drag. Until MathJax is there, `plain` stands in its place (HTML). */
export function formula(place, pieces, plain) {
  const maths = window.MathJax;
  place.dataset.tex = pieces.join(" ");
  if (!maths?.tex2chtml) { place.innerHTML = plain; return; }
  let fresh = false;
  place.replaceChildren(...pieces.flatMap((tex) => {
    if (!sets.has(tex)) { sets.set(tex, maths.tex2chtml(tex, { display: false })); fresh = true; }
    return [sets.get(tex).cloneNode(true), " "];
  }));
  if (fresh) { maths.startup.document.clear(); maths.startup.document.updateDocument(); }  // the styles of new characters
}
/** Call draw() once MathJax has loaded, if it had not yet. */
export async function whenMaths(draw) {
  if (window.MathJax?.tex2chtml) return;
  if (document.readyState !== "complete") await new Promise((done) => addEventListener("load", done, { once: true }));
  await window.MathJax?.startup?.promise;
  if (window.MathJax?.tex2chtml) draw();
}

/** A slider with its name and value. Read it with `stage.querySelector("#" + id)`. */
export const slider = (id, name, { min, max, step, value }) => `
  <label class="pid-tool__slider"><span>${name}</span><output for="${id}"></output>
    <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;

/** A slider that stops at named places only, with a notch and a name for each. Its value is the number of the place. */
export const notches = (id, name, places, value) => `
  <label class="pid-tool__slider notched"><span>${name}</span><output for="${id}"></output>
    <input type="range" id="${id}" min="0" max="${places.length - 1}" step="1" value="${value}">
    <span class="pid-tool__notches" aria-hidden="true">${places.map((p) => `<i${isNaN(String(p).replace("−", "-")) ? ' class="word"' : ""}>${p}</i>`).join("")}</span></label>`;

/** The arrow keys on a canvas: move(dx, dy) in steps, up being +1; turn(-1 or 1) for Page Up and Page Down. */
export function arrows(canvas, move, turn = null) {
  canvas.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    const page = turn && { PageUp: -1, PageDown: 1 }[event.key];
    if (!step && !page) return;
    event.preventDefault();
    step ? move(...step) : turn(page);
  });
}

/** From one list of numbers to another, at a fraction t of the time it takes; at t = 1 exactly the second. */
export function between(from, to, t) {
  const s = t * t * (3 - 2 * t);
  return t < 1 ? to.map((v, i) => from[i] + s * (v - from[i])) : [...to];
}

/** Glide there in 0.6 s, calling put(numbers) on the way; returns a function that stops it. */
export function glide(from, to, put) {
  const start = performance.now();
  let request = 0;
  (function step(now) {
    const t = clamp((now - start) / 600, 0, 1);
    put(between(from, to, t));
    if (t < 1) request = requestAnimationFrame(step);
  })(start);
  return () => cancelAnimationFrame(request);
}
