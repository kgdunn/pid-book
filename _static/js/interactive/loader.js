// Swaps a static figure for its interactive tool as the reader gets near it. Built by
// my-extensions/interactive.py; nothing loads until then, and only from this site.
//
// A tool is a module that exports
//   default (stage): draws the tool in the element it is given, and may be async;
//   calculate(...):  returns the numbers the tool shows and touches no page, so that
//                    tests/test_interactive.py can compare them with statsmodels.
// If a tool fails to load or to start, the static figure stays.

async function swap(box) {
  const tool = document.createElement("div"), stage = document.createElement("div");
  tool.className = "pid-tool";
  if (box.dataset.ask) {
    const ask = Object.assign(document.createElement("p"), { className: "pid-tool__ask" });
    ask.textContent = box.dataset.ask;
    tool.append(ask);
  }
  tool.append(stage);
  try {
    const module = await import(new URL(box.dataset.script, import.meta.url));
    box.append(tool);
    await module.default(stage);
  } catch (error) {
    tool.remove();
    console.error(`interactive: ${box.dataset.tool} did not start, so its figure stays`, error);
    return;
  }
  // The tool and the figure differ in height. Where the figure begins above the screen, its foot
  // stays in place and the page scrolls by what the browser has not made good itself, so the text
  // being read does not move. A tool writes its notes in its first frames, and one can then take
  // another line: look again in the next two.
  let was = box.getBoundingClientRect();
  const above = was.top < 0;
  const keep = () => {
    const now = box.getBoundingClientRect(), moved = now.bottom - was.bottom;
    if (above && moved && now.height !== was.height) scrollBy({ top: moved, behavior: "instant" });
    was = box.getBoundingClientRect();
  };
  box.dataset.ready = "";
  keep();
  requestAnimationFrame(() => { keep(); requestAnimationFrame(keep); });
}

const near = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    near.unobserve(target);
    swap(target);
  }
}, { rootMargin: "400px 0px" });
document.querySelectorAll(".pid-interactive").forEach((box) => near.observe(box));
