#!/usr/bin/env node
// Use every interactive tool of the built book in headless Chromium, as a reader would, and
// fail when one does not start, does not play by itself or goes on after the reader has taken over,
// cannot be used from the keyboard, is wider than a phone,
// keeps the old colours after a switch to dark mode, asks another site for anything, or
// leaves a reader without JavaScript, or with a printed page, without the static figure.
// TOOLS below adds what each tool must do. Its numbers are checked in tests/test_interactive.py.
//
// Usage, after `make html`:  node tools/check_interactive.mjs [--site _build/html]
// Needs Playwright and its Chromium: see tools/check_browser.mjs.
import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { launch, serve } from "./site.mjs";

const { values: args } = parseArgs({ options: { site: { type: "string", default: "_build/html" } } });
const SITE = resolve(args.site);
const pages = readdirSync(SITE, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && !extname(f.name))
  .map((f) => relative(SITE, join(f.parentPath, f.name)))
  .filter((path) => readFileSync(join(SITE, path), "utf-8").includes('class="pid-interactive"'));
if (!pages.length) throw new Error(`no interactive tool in ${SITE}: build the book first (make html)`);

const { server, base } = await serve(SITE);
const browser = await launch();
const problems = [];

/** Open a page; `use` gets it with each tool on it, once the reader is there. */
async function open(path, { offline, ...options }, use, before = () => {}) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 }, ...options });
  const page = await context.newPage();
  const check = (ok, what) => ok || problems.push(`${path}: ${what}`);
  page.on("pageerror", (e) => check(e.message.includes("PagefindUI"), `page error: ${e.message}`));
  page.on("console", (m) => check(offline || !m.text().startsWith("interactive:"), m.text()));
  await before(page);
  await page.goto(`${base}/${path}`, { waitUntil: "load" });
  for (const box of await page.locator(".pid-interactive").all()) {
    await use({ page, box, check, name: await box.getAttribute("data-tool"), tool: box.locator(".pid-tool") });
  }
  await context.close();
}
const arrive = async ({ page, box }) => {
  await box.scrollIntoViewIfNeeded();
  await page.waitForFunction((b) => "ready" in b.dataset, await box.elementHandle(), { timeout: 15000 });
};
const moves = async (page, tool, ms) => {  // does anything change by itself in that time?
  const was = await tool.textContent();
  return page.waitForFunction(([t, w]) => t.textContent !== w, [await tool.elementHandle(), was], { timeout: ms }).then(() => true, () => false);
};
/** A finger on the page: down at the first place, along the others, and up. */
async function swipe(page, places) {
  const finger = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) => finger.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", [places[0]]);
  for (const place of places.slice(1)) await touch("touchMove", [place]).then(() => page.waitForTimeout(16));
  await touch("touchEnd", []);
}
const scrolled = (page) => page.evaluate(() => Math.round(scrollY));
const pixels = (canvas) => canvas.evaluate((c) => c.toDataURL());

// ------------------------------------------------------------ what each tool must do
const TOOLS = {
  async influence({ page, tool, check }) {
    const canvas = tool.locator("canvas");
    const read = () => tool.locator("output").allTextContents();
    const press = async (model) => {
      await tool.locator(`[data-model=${model}]`).click();
      await page.waitForFunction((b) => b.getAttribute("aria-pressed") === "true", await tool.locator(`[data-model=${model}]`).elementHandle());
      return read();
    };
    const same = (got, want, what) => check(String(got) === String(want), `${what}: ${got}, not ${want}`);
    same(await press("A"), ["0.038", "+10.07", "0.39"], "model A");
    same(await press("C"), ["0.456", "+0.36", "0.06"], "model C");
    same(await press("B"), ["0.456", "−15.94", "9.24"], "model B");

    await canvas.press("ArrowUp");  // y alone changes, so the leverage does not
    const [leverage, discrepancy] = await read();
    check(leverage === "0.456" && discrepancy !== "−15.94", `an arrow up gave leverage ${leverage}, discrepancy ${discrepancy}`);

    await press("B");
    await canvas.scrollIntoViewIfNeeded();
    const at = await canvas.boundingBox(), px = (x) => at.x + 34 + (x / 28) * (at.width - 44);
    const py = (y) => at.y + at.height - 26 - ((y + 10) / 120) * (at.height - 36);
    const before = await scrolled(page);
    await swipe(page, Array.from({ length: 11 }, (_, k) => ({ x: px(25) + k, y: py(35.98) - 10 * k })));  // a finger is never quite straight
    const dragged = await read();
    check(dragged[0] === "0.456" && dragged[2] !== "9.24", `a finger's drag straight up gave ${dragged}`);
    check((await scrolled(page)) === before, "the page scrolled while a finger dragged the point");

    // The invitation travels beside the point and never lies on it; a finger that takes the point takes over.
    await tool.locator(".pid-tool__play").click();
    for (const [model, x, y] of [["A", 9.71, 65.98], ["B", 25, 35.98], ["C", 25, 100.54]]) {
      await page.waitForFunction((t) => t.getAttribute("aria-pressed") === "true", await tool.locator(`[data-model=${model}]`).elementHandle(), { timeout: 8000 });
      await page.waitForTimeout(500);
      const box = await tool.locator(".pid-tool__invite").boundingBox(), dx = Math.max(box.x - px(x), px(x) - box.x - box.width, 0);
      const dy = Math.max(box.y - py(y), py(y) - box.y - box.height, 0), apart = Math.hypot(dx, dy);
      check(apart > 8 && apart < 24, `at model ${model} the invitation is ${apart.toFixed(0)} px from the point`);
      check(box.x >= at.x - 1 && box.x + box.width <= at.x + at.width + 1 && box.y >= at.y - 1, `at model ${model} the invitation leaves the plot`);
    }
    await swipe(page, Array.from({ length: 6 }, (_, k) => ({ x: px(25), y: py(100.54) + 6 * k })));
    check((await tool.locator(".pid-tool__play").getAttribute("aria-label")) === "Play", "a drag of the point does not stop the play");

    await press("C");
    await canvas.click({ position: { x: px(0.7) - at.x, y: py(-3.95) - at.y } });
    same((await read())[2], "0.12", "the other point of model C, at x = 0.70");
    check((await tool.locator("[aria-live]").textContent()).startsWith("The point at x = 0.70."), "the note does not name the point that was tapped");
  },
};

// ------------------------------------------------------------ every tool
const jobs = pages.flatMap((path) => [
  open(path, { hasTouch: true }, async (at) => {
    const { page, tool, check, name, box } = at, outside = [];
    await page.waitForTimeout(1000);  // the page's own requests are over (MathJax comes from a CDN)
    page.on("request", (r) => r.url().startsWith(base) || /^(data|blob):/.test(r.url()) || outside.push(r.url()));
    await arrive(at);
    check(await tool.isVisible(), `${name}: not visible`);
    check(!(await box.locator("img").first().isVisible()), `${name}: the static figure is still there`);
    const canvas = tool.locator("canvas").first();
    const button = tool.locator(".pid-tool__play"), playing = async () => (await button.getAttribute("aria-label")) === "Pause";
    check((await playing()) && (await moves(page, tool, 1000)), `${name}: does not play by itself at once`);
    const { x, y } = await canvas.boundingBox(), from = await scrolled(page);
    await swipe(page, Array.from({ length: 11 }, (_, k) => ({ x: x + 60, y: y + 130 - 10 * k })));
    check((await scrolled(page)) > from + 20, `${name}: a swipe over the plot does not scroll the page`);
    check(await playing(), `${name}: a swipe that scrolls past stops the play`);
    await canvas.tap({ position: { x: 60, y: 60 } });
    check(!(await playing()) && !(await moves(page, tool, 4000)), `${name}: goes on after a touch`);
    await button.click();
    check((await playing()) && (await moves(page, tool, 1000)), `${name}: does not play again at once at its button`);
    await canvas.click({ position: { x: 60, y: 60 } });
    check(!(await playing()), `${name}: goes on after a click`);
    await button.click();
    await canvas.focus();
    await page.keyboard.press("Tab");
    check(await playing(), `${name}: moving the focus stops the play`);
    await canvas.press("ArrowUp");
    check(!(await playing()), `${name}: goes on after an arrow key`);
    const text = await tool.textContent();
    await canvas.press("ArrowUp");
    check((await tool.textContent()) !== text, `${name}: the arrow keys change nothing`);
    await canvas.press("ArrowDown");
    const light = await pixels(canvas);
    await page.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    await page.waitForTimeout(200);
    check((await pixels(canvas)) !== light, `${name}: not drawn again in dark mode`);
    await page.evaluate(() => (document.documentElement.dataset.theme = "light"));
    await page.emulateMedia({ media: "print" });
    check((await box.locator("img").first().isVisible()) && !(await tool.isVisible()), `${name}: a printed page does not show the static figure`);
    await page.emulateMedia({ media: "screen" });
    check(!outside.length, `${name}: asked another site for ${outside}`);
    if (TOOLS[name]) await page.reload().then(() => arrive(at)).then(() => TOOLS[name](at));
    else check(false, `${name}: TOOLS in tools/check_interactive.mjs does not say what it must do`);
  }),
  open(path, { viewport: { width: 375, height: 700 } }, async (at) => {
    await arrive(at);
    const wide = await at.tool.evaluate((t) => [t, ...t.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > innerWidth || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map((e) => e.className || e.tagName));
    at.check(!wide.length, `${at.name}: wider than a 375 px phone: ${wide}`);
  }),
  open(path, { javaScriptEnabled: false }, async ({ box, tool, check, name }) => {
    check((await box.locator("img").first().isVisible()) && !(await tool.count()), `${name}: without JavaScript the static figure is not shown`);
  }),
  // A tool that cannot be downloaded: the static figure stays, and the page says so in the console only.
  open(path, { offline: "tool" }, async ({ page, box, tool, check, name }) => {
    await box.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    check((await box.locator("img").first().isVisible()) && !(await tool.count()), `${name}: a failed download does not leave the static figure`);
  }, (page) => page.route(/\/js\/interactive\/(?!loader)/, (route) => route.abort())),
  // On a slow connection a tool can come after the reader has passed its figure: the text must not move.
  (() => {
    let release;
    const passed = new Promise((ok) => (release = ok));
    const slow = (page) => page.route(/\/js\/interactive\/(?!loader)/, (route) => passed.then(() => route.continue()));
    return open(path, {}, async ({ page, box, check, name }) => {
      const text = box.locator("xpath=following::p[1]"), top = () => text.evaluate((p) => Math.round(p.getBoundingClientRect().top));
      await page.waitForTimeout(1500);  // the equations have their height
      await text.evaluate((p) => scrollTo({ top: p.getBoundingClientRect().top + scrollY - 100, behavior: "instant" }));
      const was = await top(), height = (await box.boundingBox()).height;
      check(!(await box.evaluate((b) => "ready" in b.dataset)), `${name}: this check did not hold the tool back`);
      release();
      await page.waitForFunction((b) => "ready" in b.dataset, await box.elementHandle(), { timeout: 15000 });
      await page.waitForTimeout(300);
      check((await box.boundingBox()).height !== height, `${name}: the heights are equal, so this check shows nothing`);
      check(Math.abs((await top()) - was) <= 2, `${name}: the text below moved from ${was} to ${await top()} px when the tool came`);
    }, slow);
  })(),
]);
await Promise.all(jobs.map((job) => job.catch((e) => problems.push(String(e).slice(0, 400)))));
await browser.close();
server.close();
for (const problem of problems) console.log(`FAIL ${problem}`);
console.log(`${pages.length} page(s) with interactive tools, ${problems.length} problem(s)`);
process.exit(problems.length ? 1 : 0);
