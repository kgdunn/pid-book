// Plays a tool by itself until the reader takes over. It plays only while the tool is on the
// screen, and stops for good at the reader's first touch, click or key: what moves then is theirs.
// The button gives the control back, and also pauses the play for a reader who finds it in the way.
//
//   autoplay(stage, { begin, step, end })
//     begin()   the play starts, or starts again: move at once, from where the reader left the tool
//     step(ms)  that much time has passed; returns { x, y, above }: where the thing that moves is now,
//               in px on the plot, and whether the plot is free above it (or else below it). For a slider
//               that moves, return atThumb(slider): the invitation then lies on its track, beside the thumb
//     end()     the reader takes over (optional): finish what was half done
//   In the stage: a button with the class pid-tool__play, and, in the element that holds the plot, one
//   with the class pid-tool__invite. It is shown while the tool plays, and travels with what moves.

import { between, t } from "./parts.js";
import { clamp } from "./plot.js";

const LONGEST = 50;  // ms: after a pause of the page, the play goes on from where it was
const APART = 12, ASIDE = 4;  // px: between the invitation and the point, and how far it reaches past it
const FADE = 140;  // ms

/** A text keeps the height that it once needed, and a button the width. Otherwise a note that goes from two lines to one
 *  moves the page under the reader's finger, above all on a tablet with enlarged text. Turning the tablet starts anew. */
function steady(stage) {
  const parts = stage.querySelectorAll("p, small, button, .result, .meter, :is(label, .result, .meter) > span"), room = new Map();
  let width = stage.clientWidth;
  const watch = new ResizeObserver((changes) => {
    if (stage.clientWidth !== width) { width = stage.clientWidth; room.clear(); for (const part of parts) part.style.minHeight = part.style.minWidth = ""; return; }
    for (const { target } of changes) {
      const [size, least] = target.tagName === "BUTTON" ? [target.offsetWidth, "minWidth"] : [target.offsetHeight, "minHeight"];
      if (size > (room.get(target) ?? 0)) { room.set(target, size); target.style[least] = `${size}px`; }
    }
  });
  for (const part of parts) watch.observe(part);
}

/** A finger that lands anywhere on a slider, its name or its notches takes the thumb along. Left to itself, a tablet
 *  moves the thumb only if the finger lands right on it, and drags the page otherwise. A swipe up or down still scrolls. */
function hold(slider) {
  let down = null, ours;  // where the finger landed, and whether its drag is the slider's, judged once
  const set = (value) => { const was = slider.value; slider.value = value; if (slider.value !== was) slider.dispatchEvent(new Event("input", { bubbles: true })); };
  const to = (x) => {
    const own = slider.getBoundingClientRect(), half = 0.625 * parseFloat(getComputedStyle(document.documentElement).fontSize);  // half a thumb
    set(Number(slider.min) + clamp((x - own.left - half) / (own.width - 2 * half), 0, 1) * (slider.max - slider.min));
  };
  const back = () => { if (down && !ours) set(down.value); down = null; };  // it was a swipe of the page, and some browsers have moved the thumb already
  const row = slider.closest("label");
  row.addEventListener("touchstart", ({ touches }) => { down = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY, value: slider.value } : null; ours = undefined; }, { passive: true });
  row.addEventListener("touchmove", (event) => {
    const [finger] = event.touches;
    if (!down || event.touches.length > 1) return;
    ours ??= Math.abs(finger.clientY - down.y) < 2 * Math.abs(finger.clientX - down.x);
    if (!ours) return back();
    if (event.cancelable) event.preventDefault();
    to(finger.clientX);
  }, { passive: false });
  row.addEventListener("touchcancel", back);
  row.addEventListener("touchend", () => {  // a tap on the track
    const { top, bottom } = slider.getBoundingClientRect();
    if (down && ours === undefined && down.y >= top && down.y <= bottom) to(down.x);
    down = null;
  });
}

export function autoplay(stage, { begin, step, end = () => {} }) {
  stage.querySelectorAll("input[type=range]").forEach(hold);
  steady(stage);
  const button = stage.querySelector(".pid-tool__play"), invite = stage.querySelector(".pid-tool__invite");
  const spoken = stage.querySelector("[aria-live]");
  let playing = false, visible = false, last = 0, request = 0, side = null, shown = 0;

  // Above the point the invitation leans to the left, and below it to the right, always on the plot. To change
  // sides it fades out and in again, since on its way it would pass over the point.
  function follow({ x, y, above, beside = 0 }, ms) {
    const { offsetWidth: w, offsetHeight: h } = invite, room = invite.parentNode, want = above && (beside > 0 || y - APART - h > 0);
    side ??= want;
    shown = Math.min(1, shown + (want === side ? ms : -ms) / FADE);
    if (shown <= 0) [side, shown] = [want, 0];
    const reach = beside ? -beside : ASIDE, left = Math.min(Math.max(side ? x + reach - w : x - reach, 0), room.clientWidth - w);
    invite.style.transform = `translate(${left}px, ${beside ? y - h / 2 : side ? y - APART - h : y + APART}px)`;
    invite.style.opacity = shown;
  }

  function tick(now) {
    request = 0;
    if (!playing || !visible) return;
    const ms = Math.min(Math.max(now - last, 0), LONGEST);
    follow(step(ms), ms);
    last = now;
    request = requestAnimationFrame(tick);
  }
  function go() {
    if (request || !playing || !visible) return;
    last = performance.now();
    request = requestAnimationFrame(tick);
  }
  function set(on) {
    if (on && !playing) begin();
    if (!on && playing) end();
    playing = on;
    invite.hidden = !on;
    invite.style.opacity = shown = 0;  // not before it has its place
    side = null;
    button.textContent = on ? "❚❚" : "▶";
    button.title = on ? t("Pause") : t("Play");
    button.setAttribute("aria-label", button.title);
    spoken?.setAttribute("aria-live", on ? "off" : "polite");  // a screen reader hears only what its reader did
    go();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    go();
  }, { threshold: 0.35 }).observe(stage);

  const takeOver = (event) => playing && !button.contains(event.target) && set(false);
  // A mouse or a pen takes over when it goes down. A finger may only be scrolling past, and the browser
  // then ends its touch with pointercancel: so a finger takes over when it lifts, or when it drags (below).
  stage.addEventListener("pointerdown", (event) => event.pointerType !== "touch" && takeOver(event), true);
  stage.addEventListener("pointerup", takeOver, true);
  for (const type of ["click", "input"]) stage.addEventListener(type, takeOver, true);  // from assistive software, which sends no pointer
  stage.addEventListener("keydown", (event) => /^(Arrow|Page|Home|End|Enter| )/.test(event.key) && takeOver(event), true);
  button.addEventListener("click", () => set(!playing));
  set(true);
  return { stop: () => playing && set(false) };  // for a drag that a finger has begun
}

/** The place for the invitation beside the thumb of a slider, on the side where the track is longer. The slider is in
 *  the element that holds the plot, and the invitation has the class `line`. */
export function atThumb(slider) {
  const own = slider.getBoundingClientRect(), plot = slider.closest(".pid-tool__plot").getBoundingClientRect();
  const thumb = 1.25 * parseFloat(getComputedStyle(document.documentElement).fontSize), along = (slider.value - slider.min) / (slider.max - slider.min);
  return { x: own.left - plot.left + thumb / 2 + along * (own.width - thumb), y: own.top - plot.top + own.height / 2, above: along > 0.5, beside: thumb / 2 + 8 };
}

/** A play that goes round `stops`, each a list of numbers, and rests at each of them.
 *    now()         the numbers where the tool is, which the reader may have changed
 *    put(numbers)  draw the tool there; `where()` then says where the invitation goes, as step() above
 */
export function tour(stage, stops, { now, put, where, end, move = 2200, hold = 2800 }) {
  const range = stops[0].map((_, i) => Math.max(...stops.map((s) => s[i])) - Math.min(...stops.map((s) => s[i])) || 1);
  let from = stops[0], next = 1, time = 0;
  const onwards = (stop) => ([from, next, time] = [now(), stop % stops.length, 0]);
  return autoplay(stage, {
    begin() {  // it never begins with a rest: where it is already close to the next stop, it goes to the one after
      const here = now(), there = stops[next].every((v, i) => Math.abs(v - here[i]) < 0.1 * range[i]);
      onwards(there ? next + 1 : next);
    },
    step(ms) {
      time += ms;
      if (time > move + hold) onwards(next + 1);
      put(between(from, stops[next], Math.min(time / move, 1)));
      return where();
    },
    end: () => end?.(stops[next]),
  });
}
