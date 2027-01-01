// Plays a tool by itself until the reader takes over. It plays only while the tool is on the
// screen, and stops for good at the reader's first touch, click or key: what moves then is theirs.
// The button gives the control back, and also pauses the play for a reader who finds it in the way.
//
//   autoplay(stage, { begin, step })
//     begin()   the play starts, or starts again: take up the tool from where the reader left it
//     step(ms)  that much time has passed
//   In the stage: a button with the class pid-tool__play, and, over the plot, an element with the
//   class pid-tool__invite that is shown while it plays.

const LONGEST = 50;  // ms: after a pause of the page, the play goes on from where it was

export function autoplay(stage, { begin, step }) {
  const button = stage.querySelector(".pid-tool__play"), invite = stage.querySelector(".pid-tool__invite");
  const spoken = stage.querySelector("[aria-live]");
  let playing = false, visible = false, last = 0, request = 0;

  function tick(now) {
    request = 0;
    if (!playing || !visible) return;
    step(Math.min(now - last, LONGEST));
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
    playing = on;
    invite.hidden = !on;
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
  stage.addEventListener("keydown", (event) => /^(Arrow|Page|Home|End|Enter| )/.test(event.key) && takeOver(event), true);
  button.addEventListener("click", () => set(!playing));
  set(true);
  return { stop: () => playing && set(false) };  // for a drag that a finger has begun
}
