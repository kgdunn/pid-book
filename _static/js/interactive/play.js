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

import { between } from "./parts.js";

const LONGEST = 50;  // ms: after a pause of the page, the play goes on from where it was
const APART = 12, ASIDE = 4;  // px: between the invitation and the point, and how far it reaches past it
const FADE = 140;  // ms

export function autoplay(stage, { begin, step, end = () => {} }) {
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
    button.title = on ? "Pause" : "Play";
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
