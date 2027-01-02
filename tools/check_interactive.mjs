#!/usr/bin/env node
// Use every interactive tool of the built book in headless Chromium, as a reader would, and
// fail when one does not start, does not play by itself or goes on after the reader has taken over,
// cannot be used from the keyboard, is wider than a phone,
// keeps the old colours after a switch to dark mode, asks another site for anything, or
// leaves a reader without JavaScript, or with a printed page, without the static figure, or
// shows a text that cannot be translated, because it does not go through t() of parts.js.
// TOOLS below adds what each tool must do. Its numbers are checked in tests/test_interactive.py.
//
// Usage, after `make html`:  node tools/check_interactive.mjs [--site _build/html] [<tool> ...]
// Needs Playwright and its Chromium: see tools/check_browser.mjs.
import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { launch, serve } from "./site.mjs";

const { values: args, positionals: only } = parseArgs({ allowPositionals: true, options: { site: { type: "string", default: "_build/html" } } });
const SITE = resolve(args.site);
const all = readdirSync(SITE, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && !extname(f.name))
  .map((f) => relative(SITE, join(f.parentPath, f.name)))
  .flatMap((path) => [...readFileSync(join(SITE, path), "utf-8").matchAll(/<div class="pid-interactive"[^>]*data-tool="([\w-]+)"/g)].map(([, name]) => ({ path, name })))
  .filter(({ name }) => !only.length || only.includes(name));
// The same page in another language has the same tools (`make html` builds those editions): there they only have to start.
const translated = ({ path }) => /^[a-z]{2}(-[a-z]{2})?\//.test(path), found = all.filter((where) => !translated(where)), editions = all.filter(translated);
if (!found.length) throw new Error(`no interactive tool in ${SITE}: build the book first (make html)`);

const { server, base } = await serve(SITE);
const browser = await launch();
const problems = [];

/** Open the page of a tool, and let `use` work with both. */
async function open({ path, name }, { offline, ...options }, use, before = () => {}) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 }, ...options });
  const page = await context.newPage();
  const check = (ok, what) => ok || problems.push(`${name}: ${what}`);
  page.on("pageerror", (e) => check(e.message.includes("PagefindUI") || !e.stack?.includes(base), `page error: ${e.message}`));  // not those of an embedded video
  page.on("request", (r) => check(!/\/js\/interactive\/[\w-]+\.js$/.test(r.url()), `${r.url().split("/").pop()} is asked for without its version, so a cache can give an old one`));
  page.on("console", (m) => check(offline || !m.text().startsWith("interactive:"), m.text()));
  await before(page);
  await page.goto(`${base}/${path}`, { waitUntil: "load" });
  const box = page.locator(`.pid-interactive[data-tool="${name}"]`);
  await use({ page, box, check, name, tool: box.locator(".pid-tool"), keep: (await box.getAttribute("data-keep")) !== null });
  await context.close();
}
const arrive = async ({ page, box }) => {
  await box.scrollIntoViewIfNeeded();
  await page.waitForFunction((b) => "ready" in b.dataset, await box.elementHandle(), { timeout: 15000 });
};
const words = (tool) => tool.evaluate((t) => t.textContent.replace(/[▶❚]/g, ""));  // all but the sign on the play button
const moves = async (page, tool, ms, was = null) => {  // does anything change by itself in that time?
  return page.waitForFunction(([t, w]) => t.textContent.replace(/[▶❚]/g, "") !== w, [await tool.elementHandle(), was ?? (await words(tool))], { timeout: ms }).then(() => true, () => false);
};
/** Does a picture change by itself? The rows of the heat map slide for a while before its words change. */
const draws = async (page, canvas) => { const was = await pixels(canvas); await page.waitForTimeout(400); return (await pixels(canvas)) !== was; };
/** A finger on the page: down at the first place, along the others, and up. */
async function swipe(page, places) {
  const finger = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) => finger.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", [places[0]]);
  for (const place of places.slice(1)) await touch("touchMove", [place]).then(() => page.waitForTimeout(16));
  await touch("touchEnd", []);
}
/** Names, units and the columns of a data file, which are the same in every language. */
const NAMES = /\b((Inv)?Temp(C)?\d+|FlowC\d|(Inv)?PressureC?\d|OC1|VapourPressure|LSL|USL|LCL|UCL|PCR|Cpk|pk|EWMA|CUSUM|Shewhart|TSS|RSS|RegSS|SPE|PCA|PLS|AB|AC|BC|cP|ppm|kPa|kg|min|log)\b/g;
const scrolled = (page) => page.evaluate(() => Math.round(scrollY));
/** The model that a tool shows as a formula, and where each of its terms and names stands. */
const tex = (tool) => tool.locator(".model").getAttribute("aria-label"), standing = (tool) => tool.locator(".model").evaluate((e) => [...e.querySelectorAll(".term, .term > *")].map((t) => { const { left, top, right } = t.getBoundingClientRect(), own = e.getBoundingClientRect(); return [left - own.left, right - own.left, top - own.top].map((v) => v.toFixed(1)); }).join());
const pixels = (canvas) => canvas.evaluate((c) => c.toDataURL());

// ------------------------------------------------------------ what each tool must do
const says = ({ tool, check }) => ({
  read: () => tool.locator("output").allTextContents(),
  text: (selector) => tool.locator(selector).first().textContent(),
  same: (got, want, what) => check(String(got) === String(want), `${what}: ${got}, not ${want}`),
});
/** Press a button that shows its own state, and wait until the tool has got there. */
async function choose({ page, tool }, selector) {
  const button = tool.locator(selector);
  await button.click();
  await page.waitForFunction((b) => b.getAttribute("aria-pressed") === "true", await button.elementHandle(), { timeout: 5000 });
}
/** Redo the calculation that a tool prints, "= (a − b) / c", as a reader would: it must give the result beside it. */
async function adds({ tool, check }, result, calculation) {
  const numbers = async (selector) => (await tool.locator(selector).textContent()).replace(/\u202f/g, "").replace(/−(?=\d)/g, "-").match(/-?\d+(\.\d+)?/g);
  const [shown] = await numbers(result), [a, b, c] = (await numbers(calculation)).map(Number), rounding = 0.5 / 10 ** (shown.split(".")[1]?.length ?? 0);
  check(Math.abs((a - b) / c - Number(shown)) <= rounding + 1 / c, `(${a} - ${b}) / ${c} does not give the ${shown} shown`);
}
/** Set a slider as a reader's hand does. */
const slide = (tool, id, value) => tool.locator(`#${id}`).evaluate((s, v) => { s.value = v; s.dispatchEvent(new Event("input", { bubbles: true })); }, value);
const TOOLS = {
  async influence(at) {
    const { page, tool, check } = at, { same, read } = says(at), canvas = tool.locator("canvas");
    const press = (model) => choose(at, `[data-model=${model}]`).then(read);
    same(await press("A"), ["0.038", "+10.07", "0.39"], "model A");
    same(await press("C"), ["0.456", "+0.36", "0.06"], "model C");
    same(await press("B"), ["0.456", "−15.94", "9.24"], "model B");

    await canvas.press("ArrowUp");  // y alone changes, so the leverage does not
    const [leverage, discrepancy] = await read();
    check(leverage === "0.456" && discrepancy !== "−15.94", `an arrow up gave leverage ${leverage}, discrepancy ${discrepancy}`);

    await press("B");
    await canvas.scrollIntoViewIfNeeded();
    const plot = await canvas.boundingBox(), px = (x) => plot.x + 34 + (x / 28) * (plot.width - 44);
    const py = (y) => plot.y + plot.height - 26 - ((y + 10) / 120) * (plot.height - 36);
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
      check(box.x >= plot.x - 1 && box.x + box.width <= plot.x + plot.width + 1 && box.y >= plot.y - 1, `at model ${model} the invitation leaves the plot`);
    }
    await swipe(page, Array.from({ length: 6 }, (_, k) => ({ x: px(25), y: py(100.54) + 6 * k })));
    check((await tool.locator(".pid-tool__play").getAttribute("aria-label")) === "Play", "a drag of the point does not stop the play");

    await press("C");
    await canvas.click({ position: { x: px(0.7) - plot.x, y: py(-3.95) - plot.y } });
    same((await read())[2], "0.12", "the other point of model C, at x = 0.70");
    check((await tool.locator("[aria-live]").textContent()).startsWith("The point at x = 0.70."), "the note does not name the point that was tapped");
  },

  async covariance(at) {
    const { tool, check } = at, { same, text } = says(at);
    await choose(at, "[data-set=pressure]");
    for (const [unit, covariance] of [["K", "7\u202f533"], ["°C", "7\u202f533"], ["°F", "13\u202f560"]]) {
      await choose(at, `[data-unit="${unit}"]`);
      same(await text(".covariance"), `${covariance}\u00a0${unit}·kPa`, `pressure, in ${unit}`);
      await adds(at, ".covariance", ".sum");
    }
    await choose(at, '[data-unit="K"]');
    await choose(at, "[data-set=humidity]");
    same([await text(".covariance"), await text(".sum"), await text(".n")], ["39.3\u00a0K·%", "= (533 − 179) / 9", "10"], "humidity");
    await adds(at, ".covariance", ".sum");
    check(!(await tool.locator(".r").count()), "shows a correlation, which the text defines only later");
    const canvas = tool.locator("canvas"), { width, height } = await canvas.boundingBox();  // the second reading, at 285 K and 48%
    await canvas.click({ position: { x: 34 + (21 / 126) * (width - 44), y: 10 + (3 / 12) * (height - 36) } });
    same(await text(".one"), "Length −42\u00a0K × height +1.9% = −79.8: one positive and one negative, so orange.", "one rectangle");
  },

  async correlation(at) {
    const { same, text } = says(at);
    for (const [i, r] of ["−0.912", "−0.144", "0.523", "−0.050"].entries()) {
      await choose(at, `[data-set="${i}"]`);
      same([await text(".r"), await text(".n")], [r, "30"], `plot ${i + 1}`);
      await adds(at, ".covariance", ".sum");
      await adds(at, ".r", ".ratio");
    }
  },

  async "r-squared"(at) {
    const { tool, check } = at, { same, read } = says(at);
    await tool.locator("canvas").press("ArrowUp");  // stops the play
    await slide(tool, "r2-range", 20); await slide(tool, "r2-error", 1);
    same((await read()).slice(2), ["0.97", "1.00 kg"], "the first panel of the book");
    await slide(tool, "r2-range", 10.8);
    same((await read())[0], "10.8", "the range of x");
    await slide(tool, "r2-range", 10.6);
    const closer = (await read()).slice(2);
    await slide(tool, "r2-range", 20); await slide(tool, "r2-error", 1.9);
    const noisier = (await read()).slice(2);
    check(closer[0] === "0.90" && closer[1] === "1.00 kg" && noisier[0] === "0.90" && noisier[1] === "1.90 kg", `two ways to 0.90: ${closer} and ${noisier}`);
  },

  async bowl(at) {
    const { page, tool, check } = at, { same, text } = says(at), shown = () => text('[data-meter="value"] output'), rest = () => page.waitForTimeout(950);
    const lowest = { squares: "13.76", quartic: "38.44", perpendicular: "8.20", absolute: "9.15", median: "0.18" }, bowl = tool.locator("canvas.bowl");
    await choose(at, "button.best");
    await rest();
    const pictures = new Set();
    for (const [objective, value] of Object.entries(lowest)) {  // the line keeps to the best one
      await choose(at, `[data-objective=${objective}]`);
      await rest();
      same(await shown(), value, `the best line for ${objective}`);
      pictures.add(await pixels(bowl));
    }
    check(pictures.size === 5, "the contours do not change with the objective");
    await choose(at, ".outlier");
    await rest();
    same(await shown(), "0.18", "the median, with the outlier");
    await choose(at, "[data-objective=squares]");
    await rest();
    same([await shown(), await text(".outlier")], ["58.98", "Put the data back"], "least squares, with the outlier");
    // The least squares line in deviation form goes through the origin, also with the outlier; the others need not.
    const equation = () => text(".pid-tool__equation");
    await choose(at, ".level");
    await choose(at, ".centre");
    await rest();
    same([await shown(), await equation()], ["58.98", "y − ȳ = 0.00 + 0.30 (x − x̄)"], "both deviation forms, with the outlier");
    await tool.locator(".outlier").click();
    await rest();
    same([await shown(), await equation()], ["13.76", "y − ȳ = 0.00 + 0.50 (x − x̄)"], "both deviation forms");
    await choose(at, "[data-objective=median]");
    await rest();
    same(await equation(), "y − ȳ = 0.03 + 0.57 (x − x̄)", "the median in both deviation forms");
    await choose(at, "[data-objective=squares]");
    await tool.locator(".centre").click();
    await rest();
    same(await equation(), "y − ȳ = −4.50 + 0.50 x", "y alone in deviation form");
    await tool.locator(".level").click();
    await rest();
    same(await equation(), "y = 3.00 + 0.50 x", "neither");
    await choose(at, ".centre");
    await rest();
    same([await shown(), await equation()], ["13.76", "y = 7.50 + 0.50 (x − x̄)"], "x alone in deviation form");
    const { width, height } = await bowl.boundingBox();  // drag the ring, now in the middle
    await bowl.dragTo(bowl, { sourcePosition: { x: 34 + (width - 44) / 2, y: 10 + (height - 36) / 2 }, targetPosition: { x: width * 0.8, y: height / 2 } });
    check(Number(await shown()) > 30, `dragging the ring up the side of the bowl gave ${await shown()}`);
    const line = tool.locator("canvas.line"), box = await line.boundingBox(), at9 = { x: 34 + (7 / 14) * (box.width - 44), y: 10 + ((15.4 - 8.81) / 14.4) * (box.height - 36) };
    await line.dragTo(line, { sourcePosition: at9, targetPosition: { x: at9.x, y: 40 } });
    same(await text(".outlier"), "Put the data back", "a data point that the reader dragged");
  },

  async repeats(at) {
    const { tool, check } = at, { text } = says(at), width = async () => Number((await text('[data-meter="width"] output')).slice(2));
    const before = [];
    for (const [id, value] of [["repeat-n", 11], ["repeat-n", 40], ["repeat-range", 15]]) {  // each plan is narrower, and misses as often
      await slide(tool, id, value);
      const [missed, all] = (await text('[data-meter="missed"] output')).split(" of ").map(Number), rate = await text(".rate"), half = await width();
      check(all === 1000 && Math.abs(missed / all - 0.05) < 0.02, `${missed} of ${all} intervals miss the true slope, with ${id} at ${value}`);
      check(rate.startsWith(`${(missed / 10).toFixed(1)}% `), `${missed} of 1000 is given as ${rate}`);
      if (before.length) check(half < 0.8 * before.at(-1), `a half-width of ${half} with ${id} at ${value}, after ${before.at(-1)}`);
      before.push(half);
    }
    await tool.locator('[data-times="1"]').click();
    check((await text('[data-meter="missed"] output')).endsWith(" of 1001"), "the button does not repeat the experiment once");
  },

  async prediction(at) {
    const { tool, check } = at, { same, text } = says(at), canvas = tool.locator("canvas"), tall = (key) => tool.locator(`.${key} i`).evaluate((i) => i.getBoundingClientRect().height);
    const go = async (x) => { for (let k = 0; k < 45; k++) await canvas.press("ArrowLeft"); for (let k = 0; k < 2 * x - 1; k++) await canvas.press("ArrowRight"); };
    await go(9);
    same([await text(".where"), await text("output.proper"), await text("output.naive")], ["At x = 9.0, the mean of x", "± 2.92", "± 2.47"], "at the mean");
    const was = [await tall("own"), await tall("level")];
    same(await tall("tilt"), 0, "the third bar at the mean");
    for (const x of [1, 14, 17, 19]) {
      await go(x);
      // Repeat the calculation from the numbers on the screen.
      const [t, se, one, level, tilt] = (await text(".proper-sum")).match(/[\d.]+/g).map(Number), [away, sxx] = (await text(".tilt .sum")).match(/[\d.]+/g).map(Number);
      same(await text("output.proper"), "± " + (t * Math.sqrt(se ** 2 * (one + level + tilt))).toFixed(2), `the true half-width at x = ${x}`);
      same(tilt, Number((away ** 2 / sxx).toFixed(3)), `the third term at x = ${x}`);
      same(await text("output.naive"), "± 2.47", `the naive half-width at x = ${x}`);
      same([await tall("own"), await tall("level")], was, `the first two bars at x = ${x}`);
      check(Math.abs((await tall("tilt")) / was[0] - tilt) < 0.01, `the third bar at x = ${x} is not on the scale of the first`);
    }
  },

  async plane(at) {
    const { page, tool, check } = at, { same, text } = says(at), space = tool.locator("canvas.space"), rest = () => page.waitForTimeout(1300);
    const range = () => text('[data-meter="range"] output');
    for (const [strength, slopes, factor, without] of [[0.97, "0.73 to 1.66", "14.8", "b₁ = 1.66, b₂ = 0.99"], [0, "1.04 to 1.25", "1.0", "b₁ = 1.22, b₂ = 0.65"]]) {
      await slide(tool, "plane-r", strength);
      await slide(tool, "plane-out", 8);
      await rest();
      same([await range(), await text("output.factor"), await text(".now")], [slopes, factor, `Without point 9: ${without}`], `a correlation of ${strength}`);
      const [, one, size] = (await text(".sum")).match(/[\d.]+/g).map(Number);
      same((1 / (one - size ** 2)).toFixed(1), factor, `its printed sum at ${strength}`);
    }
    await slide(tool, "plane-out", 10);
    same(await text('[for="plane-out"]'), "none", "the last notch");
    await rest();
    same(await text(".now"), "All ten points: b₁ = 1.15, b₂ = 0.53", "the fit with every point");
    const before = await pixels(space);
    await space.press("ArrowLeft");
    check((await pixels(space)) !== before, "the arrow keys do not turn the view");
  },

  async shewhart(at) {
    const { page, tool, check } = at, { same, text } = says(at), calculated = async () => [await text('[data-meter="beta"] output'), await text("output.length")];
    for (const [place, n, beta, length] of [[20, 4, "0.8413", "6.3"], [15, 4, "0.9332", "15"], [10, 4, "0.9772", "44"], [5, 4, "0.9936", "156"], [0, 4, "0.9973", "370"], [20, 9, "0.5000", "2.0"]]) {
      await slide(tool, "shewhart-shift", place); await slide(tool, "shewhart-n", n);
      same(await calculated(), [beta, length], `place ${place} of the shift, n = ${n}`);
    }
    for (const sign of ["Signal detected after", "Last runs:"]) check((await page.waitForFunction(([t, s]) => t.querySelector(".now").textContent.includes(s), [await tool.elementHandle(), sign], { timeout: 15000 })) !== null, sign);
    await slide(tool, "shewhart-shift", 0);
    check((await text(".now")).includes("a signal is a false alarm"), "without a shift, a signal is not called a false alarm");
  },

  async capability(at) {
    const { tool, check } = at, { same, text } = says(at), canvas = tool.locator("canvas"), go = async (m, s) => { await slide(tool, "cap-mean", m); await slide(tool, "cap-sigma", s); };
    for (const [m, s, pcr, cpk, outside] of [[80, 10, "0.50", "0.50", "13.4%"], [80, 2.5, "2.00", "2.00", "0.002 ppm"], [83.75, 2.5, "2.00", "1.50", "3.4 ppm"], [87, 5, "1.00", "0.53", "5.5%"]]) {
      await go(m, s);
      same([await text(".pcr output"), await text("output.cpk"), await text("output.outside")], [pcr, cpk, outside], `mean ${m}, sigma ${s}`);
      for (const key of ["lower", "pcr", "upper"]) {
        const [a, b, below] = (await text(`.${key} .sum`)).match(/[\d.]+/g).map(Number);
        same(((a - b) / below).toFixed(2), await text(`.${key} output`), `the printed sum of ${key} at mean ${m}, sigma ${s}`);
      }
    }
    const { width, height } = await canvas.boundingBox(), px = (v) => 34 + ((v - 48) / 64) * (width - 44);
    await canvas.dragTo(canvas, { sourcePosition: { x: px(87), y: height / 2 }, targetPosition: { x: px(75), y: height / 2 } });
    check(Math.abs(Number.parseFloat(await text('[for="cap-mean"]')) - 75) < 0.6, `a drag of the curve to 75 gave ${await text('[for="cap-mean"]')}`);
    await tool.locator(".center").click();
    await at.page.waitForTimeout(900);
    same(await text('[for="cap-mean"]'), "80 cP", "the button that centers the mean");
  },

  async "three-charts"(at) {
    const { page, tool, check } = at, { same, text } = says(at), averages = () => tool.locator("tbody td").allTextContents(), when = () => text('[for="three-when"]');
    const signals = () => tool.locator(".pid-tool__row output").allTextContents(), chart = tool.locator("canvas.cusum");
    await slide(tool, "three-lambda", 1);
    for (const [place, want] of [[20, ["44", "370", "11", "842", "10", "465"]], [10, ["155", "370", "37", "842", "38", "465"]]]) {
      await slide(tool, "three-shift", place);
      same(await averages(), want, `the averages at a shift of ${place / 20} σ`);
      check((await tool.locator("tr.cusum .best").count()) === 1 && !(await tool.locator("tr.shewhart .best").count()), `the shortest delay at ${place / 20} σ is not marked`);
    }
    check(!(await signals()).some((s) => s.includes("yet")), `samples are still missing after the reader changed the shift: ${await signals()}`);
    // The slider for the time of the shift lies along the axis of the charts, and the line itself can be dragged on each.
    await slide(tool, "three-when", 60.5);
    same(await when(), "60", "the time of the shift");
    const { width } = await chart.boundingBox(), px = (k) => 34 + ((k + 0.5) / 101) * (width - 44);
    const off = await tool.locator("#three-when").evaluate((e) => { const own = e.getBoundingClientRect(), plot = e.closest(".pid-tool").querySelector("canvas.cusum").getBoundingClientRect(); return own.left - plot.left + 10 + (e.value / e.max) * (own.width - 20); });
    check(Math.abs(off - px(60)) < 1, `the thumb is ${(off - px(60)).toFixed(1)} px beside the line of the shift`);
    await chart.dragTo(chart, { sourcePosition: { x: px(60), y: 30 }, targetPosition: { x: px(35), y: 40 } });
    same(await when(), "35", "the line of the shift, dragged on the CUSUM chart");
    await tool.locator("canvas.shewhart").press("ArrowRight");
    same(await when(), "36", "the time of the shift, after an arrow key");
    // Each chart stops at its signal: repeat its calculation there from the numbers on the screen.
    const numbers = async (key) => (await text(`.${key} .sum`)).replace("C⁺", "").match(/[\d.]+/g).map(Number), [weight, x, rest, last, estimate] = await numbers("ewma");
    same((weight * x + rest * last).toFixed(2), estimate.toFixed(2), "the EWMA's printed sum");
    const [was, newest, , , now = 0] = await numbers("cusum"), signalled = (await signals()).map((s) => s.startsWith("signal detected after"));
    same(Math.max(0, was + newest - 20 - 1.5).toFixed(1), now.toFixed(1), "the CUSUM's printed sum");
    same([estimate > 22.06, now > 15], signalled.slice(1), `outside the limits, for an EWMA of ${estimate} and a CUSUM of ${now}`);
    await slide(tool, "three-lambda", 7);  // the same samples: with lambda = 1 the EWMA is the Shewhart chart
    same([(await signals())[1], (await averages()).slice(2, 4)], [(await signals())[0], (await averages()).slice(0, 2)], "λ = 1");
    await tool.locator(".again").click();
    check((await signals()).every((s) => s.endsWith("yet")), `new samples begin with a signal: ${await signals()}`);
    await page.waitForFunction((t) => ![...t.querySelectorAll(".pid-tool__row output")].some((o) => o.textContent.includes("yet")), await tool.elementHandle(), { timeout: 20000 });
  },

  async autocorrelation(at) {
    const { tool, check } = at, { same, text } = says(at);
    for (const [phi, outside] of [[0, "0.3%"], [0.5, "10%"], [0.9, "54%"], [-0.5, "0.0%"], [-0.9, "0.0%"]]) {
      await slide(tool, "auto-phi", 18 + 20 * phi);
      same(await text('[for="auto-phi"]'), String(phi).replace("-", "−"), "φ");
      same(await text('[data-meter="outside"] output'), outside, `outside at φ = ${phi}`);
      const [within, , n] = (await text(".assumed-sum")).match(/[\d.]+/g).map(Number);
      same((within / (0.94 * Math.sqrt(n))).toFixed(2), await text('[data-meter="assumed"] output'), `the printed sum at φ = ${phi}`);
      const here = Number((await text(".count")).match(/here (\d+) of 60/)[1]);
      check(Math.abs(here / 60 - Number.parseFloat(outside) / 100) < 0.12, `${here} of the 60 means shown are outside at φ = ${phi}`);
    }
  },

  async histogram(at) {
    const { tool, check } = at, { same, text } = says(at);
    for (const [place, width] of [[12, 100], [5, 20], [0, 2]]) {
      await slide(tool, "bin-width", place);
      const count = Number(await text("output.count")), relative = await text("output.relative");
      same(relative, (count / 500).toFixed(3), `the relative frequency in bins of ${width} g`);
      same(await text("output.density"), (Number(relative) / width).toFixed(4), `the density in bins of ${width} g`);
    }
    await slide(tool, "bin-width", 5);
    const line = tool.locator('[data-line="0"]'), { width, height } = await line.boundingBox();
    await line.click({ position: { x: 34 + ((1110 - 925) / 350) * (width - 44), y: height * 0.8 } });
    same([await text("output.count"), await text(".where")], ["83", "line A, from 1100 up to 1120 g"], "the bar that was tapped");
    check((await tool.locator('[for="bin-width"]').textContent()) === "20 g", "a tap on a bar changes the width of the bins");
  },

  async "one-at-a-time"(at) {
    const { page, tool, check } = at, { same, text } = says(at), map = tool.locator("canvas.map");
    await choose(at, "[data-process=simple]");
    await choose(at, "[data-first=T]");
    if ((await tool.locator(".reveal").getAttribute("aria-pressed")) === "false") await tool.locator(".reveal").click();  // the play may have revealed it
    same([await text("output.found"), await text(".found-at"), await text("output.any")], ["93.4%", "at 330 K and 1.00 g/L", "91.7%"], "the simple process");
    await tool.locator(".reveal").click();
    await choose(at, "[data-process=curved]");
    same([await text("output.found"), await text(".found-at"), await text("output.top")], ["69.7%", "at 330 K and 0.75 g/L", "?"], "the eight runs of the text");
    for (const [runs, best] of [[0, "62.9%"], [4, "67.6%"]]) { await slide(tool, "ofat-runs", runs); same(await text("output.found"), best, `the best of ${runs} runs`); }
    const hidden = await pixels(map);
    await tool.locator(".reveal").click();
    await page.waitForTimeout(50);
    check((await pixels(map)) !== hidden, "the true surface is not revealed");
    same([await text("output.top"), await text("output.any")], ["93.4%", "81.1%"], "the highest conversion, and the luckiest start");
    await choose(at, "[data-first=S]");
    same(await text("output.found"), "71.1%", "the substrate first");
    const { width, height } = await map.boundingBox(), spot = (T, S) => ({ x: 34 + ((T - 317) / 58) * (width - 44), y: 10 + (1 - S / 2) * (height - 36) });
    await map.dragTo(map, { sourcePosition: spot(346, 1.5), targetPosition: spot(330, 1.1) });
    const [T, S] = (await tool.evaluate((t) => { const s = t.querySelector("#ofat-runs"); s.value = 0; s.dispatchEvent(new Event("input", { bubbles: true })); return t.querySelector(".found-at").textContent; })).match(/[\d.]+/g).map(Number);
    check(Math.abs(T - 330) < 2 && Math.abs(S - 1.1) < 0.08, `the base case, dragged to 330 K and 1.1 g/L, is at ${T} K and ${S} g/L`);
  },

  async interaction(at) {
    const { tool, check } = at, { same, text } = says(at), lines = tool.locator("canvas.lines"), all = () => Promise.all(["low", "high", "main", "interaction"].map((k) => text(`output.${k}`)));
    let places = null;
    for (const [system, want] of [["large", ["−1%", "+11%", "+5%", "+6%"]], ["small", ["+2%", "+8%", "+5%", "+3%"]], ["flat", ["0%", "0%", "0%", "0%"]], ["none", ["+5%", "+5%", "+5%", "0%"]]]) {
      await choose(at, `[data-system=${system}]`);
      await at.page.waitForTimeout(800);
      same(await all(), want, `the effects of the system "${system}"`);
      const [, constant, ...signed] = (await tex(tool)).match(/^ŷ = ([\d.]+) ([+-]) ([\d.]+)x_T ([+-]) ([\d.]+)x_S ([+-]) ([\d.]+)x_T x_S$/), [t, , ts] = [0, 2, 4].map((k) => Number(signed[k] + signed[k + 1]));
      same([Number(constant), 2 * t, 2 * ts], [{ large: 81, small: 81.5, flat: 84.5, none: 82 }[system], parseFloat(want[2]), parseFloat(want[3])], `the equation of the system "${system}"`);
      places ??= await standing(tool);
      same(await standing(tool), places, `the places of the terms of the equation, in the system "${system}"`);
    }
    const { width, height } = await lines.boundingBox(), spot = (x, y) => ({ x: 34 + ((x + 0.5) / 2) * (width - 44), y: 10 + (1 - (y - 64) / 36) * (height - 36) });
    await lines.dragTo(lines, { sourcePosition: spot(1, 88), targetPosition: spot(1, 70) });
    same(await standing(tool), places, "the places of the terms of the equation, after a drag");
    const change = Number((await text("output.interaction")).replace("−", "-").replace("%", ""));
    check(Math.abs(change + 9) <= 1, `a run that is dragged down by 18 changes the interaction to ${change}%`);
    const [high, low] = [await text(".high-sum"), await text(".low-sum")].map((s) => s.match(/\d+/g).map(Number)).map(([a, b]) => a - b);
    check(Math.abs((high - low) / 2 - change) < 0.01, "the printed sums of the interaction");
  },

  async "half-fraction"(at) {
    const { page, tool, check } = at, { same, text } = says(at), canvas = tool.locator("canvas"), bars = () => Promise.all(["A", "B", "C"].map((k) => text(`[data-meter=${k}] output`)));
    for (const [design, want] of [["all", ["0.75", "6.25", "−7.25"]], ["plus", ["−6.00", "6.00", "−7.00"]], ["minus", ["7.50", "6.50", "−7.50"]]]) {
      await choose(at, `[data-design=${design}]`);
      same(await bars(), want, `the coefficients of the design "${design}"`);
      for (const factor of ["A", "B", "C"]) {
        await choose(at, `[data-factor=${factor}]`);
        const [, top, runs, got] = (await text(".sum")).match(/\((.*)\) \/ (\d) = (.*)/), sum = top.split(" ").reduce(([s, sign], v) => (v === "+" ? [s, 1] : v === "−" ? [s, -1] : [s + sign * Number(v), 1]), [0, 1])[0];
        check(Math.abs(sum / runs - Number(got.replace("−", "-"))) < 0.006, `the printed sum for ${factor}: ${await text(".sum")}`);
      }
    }
    await canvas.scrollIntoViewIfNeeded();
    const before = await pixels(canvas), { x, y, width, height } = await canvas.boundingBox();
    await page.mouse.move(x + width / 2, y + height / 2); await page.mouse.down(); await page.mouse.move(x + width / 2 + 60, y + height / 2, { steps: 5 }); await page.mouse.up();
    check((await pixels(canvas)) !== before, "a drag does not turn the cube");
  },

  async "steepest-ascent"(at) {
    const { page, tool, check } = at, { same, text } = says(at), map = tool.locator("canvas.map");
    for (const [place, steps, model, run] of [["first", 1, "$758", "$669"], ["first", 2, "$1114", "$688"], ["first", 3, "$1453", "$463"], ["second", 1, "$806", "$716"], ["axial", 2, "$736", "$738"]]) {
      await choose(at, `[data-place=${place}]`);
      await slide(tool, "rsm-steps", steps);
      same([await text("output.promised"), await text("output.gives")], [model, run], `step ${steps} from the place "${place}"`);
    }
    // Behind the later places the earlier ones stay, each in its color: run 5 of the text, in green, just beside the grid line at 330 K.
    const drawn = () => map.evaluate((c) => { const k = devicePixelRatio, w = c.clientWidth - 44, h = c.clientHeight - 36; return c.getContext("2d").getImageData((34 + (15 / 37) * w + 2.5) * k, (10 + (1 - (1.359 - 0.25) / 2.5) * h) * k, 1, 1).data; }).then(([r, g, b, a]) => a > 90 && g > 1.2 * b && g > 2 * r);
    for (const [place, shown] of [["first", false], ["second", true], ["axial", true]]) { await choose(at, `[data-place=${place}]`); await slide(tool, "rsm-steps", 0); check((await drawn()) === shown, `the place "${place}" shows the runs before it: ${!shown}`); }
    same(await tex(tool), "ŷ = 688.00 + 12.99x_T - 39.07x_S - 2.25x_T x_S - 4.19x_T^2 - 12.19x_S^2", "the quadratic model of the text");
    const hidden = await pixels(map);
    await tool.locator(".reveal").click();
    await page.waitForTimeout(50);
    check((await pixels(map)) !== hidden, "the true surface is not revealed");
    await choose(at, "[data-place=first]");
    await slide(tool, "rsm-steps", 0);
    const { width, height } = await map.boundingBox(), spot = (T, S) => ({ x: 34 + ((T - 315) / 37) * (width - 44), y: 10 + (1 - (S - 0.25) / 2.5) * (height - 36) });
    await map.dragTo(map, { sourcePosition: spot(325, 0.75), targetPosition: spot(335, 1.25) });
    const [T, S] = (await text(".gives-at")).match(/[\d.]+/g).map(Number);
    check(Math.abs(T - 335) <= 1 && Math.abs(S - 1.25) < 0.08, `the factorial, dragged to 335 K and 1.25 g/L, is at ${T} K and ${S} g/L`);
  },

  async mixture(at) {
    const { tool, check } = at, { same, text } = says(at), canvas = tool.locator("canvas"), parts = () => Promise.all([0, 1, 2].map((i) => text(`output.x${i}`)));
    // The play has moved the blend along the line through the text's (0.30, 0.30, 0.40), so its point is on the line still.
    await choose(at, '[data-which="0"]');
    await slide(tool, "mix-part", 0.5);
    const first = await parts();
    same(first[0], "0.500", "the ingredient that the slider changes");
    for (const [which, value] of [[0, 0.9], [1, 0.35], [2, 0]]) {
      await choose(at, `[data-which="${which}"]`);
      const ratio = await text("output.ratio");
      await slide(tool, "mix-part", value);
      const now = (await parts()).map(Number), [a, b] = [0, 1, 2].filter((k) => k !== which).map((k) => now[k]);
      check(Math.abs(now.reduce((s, v) => s + v, 0) - 1) < 1e-9 && Math.abs(now[which] - value) < 1e-9, `the blend ${now}`);
      check((await text("output.ratio")) === ratio && Math.abs(a / b - Number(ratio)) < 0.06 * Number(ratio), `the ratio ${ratio} of the other two in the blend ${now}`);
      if (value === 0) await slide(tool, "mix-part", 0.3);
    }
    const { width, height } = await canvas.boundingBox(), before = await parts(), wide = 0.65 * (width / height), high = Math.sqrt(3) / 2;
    const spot = ([a, , c]) => ({ x: 34 + ((c + a / 2 - 0.5 + wide) / (2 * wide)) * (width - 44), y: 10 + (1 - (a * high + 0.17) / 1.3) * (height - 36) });
    await canvas.dragTo(canvas, { sourcePosition: spot(before.map(Number)), targetPosition: spot([0.2, 0.6, 0.2]) });
    check((await parts()).map(Number).every((v, i) => Math.abs(v - [0.2, 0.6, 0.2][i]) < 0.03), `the blend, dragged to 0.2, 0.6 and 0.2, is ${await parts()}`);
  },

  async "first-component"(at) {
    const { page, tool, check } = at, { same, text } = says(at), canvas = tool.locator("canvas.space"), parts = async () => (await Promise.all(["v1", "v2", "left"].map((k) => text(`output.${k}`)))).map((v) => (v === "–" ? 0 : Number(v)));
    const sums = async () => { const [a, b, c] = await parts(); check(Math.abs(a + b + c - 3) < 0.001 && (await text("output.total")) === "3.00", `${a} + ${b} + ${c} is not 3`); };
    await choose(at, "[data-step=first]");
    await page.waitForTimeout(1100);
    const hidden = await pixels(canvas);
    await tool.locator(".reveal").click(); await page.waitForTimeout(50);
    check((await pixels(canvas)) !== hidden, "the best line is not revealed");
    for (const key of ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"]) for (let k = 0; k < 5; k++) { await canvas.press(key); await sums(); check((await parts())[0] <= 1.99, `a line has more variance than the first component: ${await parts()}`); }
    await choose(at, "[data-step=second]");
    await page.waitForTimeout(1100);
    for (let k = 0; k < 6; k++) { await canvas.press("ArrowLeft"); await sums(); }
    check((await parts())[0] === 1.99 && (await parts())[1] <= 0.82, `the second component: ${await parts()}`);
    await choose(at, "[data-step=plane]");
    await page.waitForTimeout(1900);
    same(await parts(), [1.99, 0.82, 0.19], "the variance of both components");
    check(await tool.locator(".reveal").isDisabled(), "there is still a line to reveal in the score plot");
    const before = await pixels(canvas), { x, y, width, height } = await canvas.boundingBox();
    await page.mouse.move(x + width / 2, y + height / 3); await page.mouse.down(); await page.mouse.move(x + width / 2 + 70, y + height / 3, { steps: 5 }); await page.mouse.up();
    check((await pixels(canvas)) !== before, "a drag does not turn the view");
    await choose(at, "[data-step=first]");  // the end of the line follows the mouse
    await page.waitForTimeout(1100);
    const was = await parts();
    for (const [px, py] of [[0.75, 0.3]]) { await canvas.focus(); for (let k = 0; k < 30; k++) await canvas.press("ArrowRight"); check((await parts())[0] !== was[0], `thirty arrow keys towards ${px}, ${py} left the variance at ${was[0]}`); }
  },

  async contributions(at) {
    const { page, tool, check } = at, { same, text } = says(at), canvas = tool.locator("canvas"), number = (s) => Number(s.replace("−", "-"));
    const shown = () => tool.locator("[data-term] output").allTextContents(), sums = async () => { const all = (await shown()).map(number), total = number(await text("output.total")); check(Math.abs(all.reduce((s, v) => s + v, 0) - total) < 0.001, `the contributions ${all} are not ${total}`); };
    await choose(at, '[data-score="0"]');
    await choose(at, '[data-pick="33"]');
    same(await shown(), ["−0.49", "−1.03", "−1.35", "−1.12", "−0.18"], "the contributions of the text, for observation 33");
    same([await text("output.total"), await text('[data-term="2"] small')], ["−4.17", "= 0.53 × −2.55"], "the score of observation 33");
    check(await tool.locator(".back").isDisabled(), "there is something to undo in an observation as it was measured");
    await slide(tool, "term-2", 0);
    same([await text("output.total"), (await shown())[2]], ["−2.82", "0.00"], "observation 33 with an average crispiness");
    await sums();
    await tool.locator(".back").click();
    await page.waitForTimeout(800);
    same(await text("output.total"), "−4.17", "the score after the changes are undone");
    await choose(at, '[data-pick="36"]');
    same(await text("output.total"), "3.61", "the score of observation 36");
    await choose(at, '[data-score="1"]');
    await sums();
    await choose(at, '[data-score="0"]');
    const { width, height } = await canvas.boundingBox(), spot = (a, b) => ({ x: 34 + ((a + 5.1) / 10.2) * (width - 44), y: 10 + (1 - (b + 5.1) / 10.2) * (height - 36) });
    await canvas.click({ position: spot(-4.17, -0.77) });
    same(await text("output.total"), "−4.17", "a click on observation 33");
    await canvas.dragTo(canvas, { sourcePosition: spot(-4.17, -0.77), targetPosition: spot(-2, 1) });
    check(Math.abs(number(await text("output.total")) + 2) < 0.08, `the observation, dragged to -2, has a score of ${await text("output.total")}`);
    await sums();
  },

  async "t2-and-spe"(at) {
    const { page, tool, check } = at, { same, text } = says(at), canvas = tool.locator("canvas"), both = () => Promise.all(["accent", "ochre"].map((k) => text(`[data-meter=${k}] output`)));
    for (const [name, want, deviation] of [["warm", ["4.17", "0.41"], "+2.02"], ["dip", ["0.50", "3.44"], "−2.63"], ["spike", ["0.25", "2.24"], "+1.47"]]) {
      await choose(at, `[data-case=${name}]`);
      await page.waitForTimeout(800);
      same(await both(), want, `T2 and SPE of the case "${name}"`);
      same(await text("output.largest"), deviation, `the most unusual thermometer of the case "${name}"`);
      const [score, s] = (await text(".t2-sum")).replace("−", "-").match(/-?[\d.]+/g).map(Number), e = (await text(".spe-sum")).match(/\d\.\d\d/g).map(Number);
      check(Math.abs((score / s) ** 2 - Number(want[0])) < 0.0051 && Math.abs(Math.hypot(...e) - Number(want[1])) < 0.0101, `the printed sums of the case "${name}"`);
    }
    for (const k of [0, 1, 2, 3]) await slide(tool, `room-${k}`, 299);  // all four as warm: along the model
    let [t2, spe] = (await both()).map(Number);
    check(t2 > 3.94 && spe < 2.09, `a room that is warm everywhere has T2 ${t2} and SPE ${spe}`);
    for (const [k, v] of [294.5, 294.6, 295.1, 295].entries()) await slide(tool, `room-${k}`, v);
    await slide(tool, "room-2", 300);  // one of them alone: off the model
    [t2, spe] = (await both()).map(Number);
    check(t2 < 3.93 && spe > 2.09, `one thermometer that is off has T2 ${t2} and SPE ${spe}`);
    await choose(at, "[data-case=dip]");
    await page.waitForTimeout(800);
    await canvas.scrollIntoViewIfNeeded();
    const { width, height } = await canvas.boundingBox(), spot = (a, b) => ({ x: 34 + ((a + 8) / 16) * (width - 44), y: 10 + (1 - b / 5.5) * (height - 36) });
    await canvas.dragTo(canvas, { sourcePosition: spot(-1.243, 3.44), targetPosition: spot(5, 1) });
    [t2, spe] = (await both()).map(Number);
    check(Math.abs(t2 - (5 / 1.751) ** 2) < 0.5 && Math.abs(spe - 1) < 0.15, `the observation, dragged to a score of 5 and an SPE of 1, has T2 ${t2} and SPE ${spe}`);
  },

  async "pca-and-pls"(at) {
    const { page, tool, check } = at, { same, text } = says(at), space = tool.locator("canvas.space"), all = () => Promise.all(["accent", "third", "fourth"].map((k) => text(`[data-meter=${k}] output`)));
    for (const [peak, want] of [[0, ["1.265", "0.560", "0.71"]], [2, ["1.132", "0.729", "0.83"]], [1, ["0.764", "0.873", "0.67"]]]) {
      await tool.locator(`[data-peak="${peak}"]`).click();
      await page.waitForTimeout(1100);
      check((await tool.locator(`[data-peak="${peak}"]`).getAttribute("aria-pressed")) === "true", `button ${peak} does not show that its line is there`);
      same(await all(), want, `the numbers of the line ${peak}`);
      const [a, b] = (await text(".product")).match(/[\d.]+/g).map(Number);
      check(Math.abs(a * b - Number(want[2])) < 0.0051, `the printed product ${a} x ${b}`);
    }
    await space.scrollIntoViewIfNeeded();
    const { width, height } = await space.boundingBox(), spot = (angle, r = 2.75) => ({ x: 34 + ((r * Math.cos((angle * Math.PI) / 180) + 3) / 6) * (width - 44), y: 10 + (1 - (r * Math.sin((angle * Math.PI) / 180) + 3) / 6) * (height - 36) });
    await space.dragTo(space, { sourcePosition: spot(-22), targetPosition: spot(45) });
    check(Math.abs(Number((await all())[0]) - 1.265) < 0.004, `the line, dragged to 45 degrees, has a spread of ${(await all())[0]}`);
  },

  async components(at) {
    const { page, tool, check } = at, { same, text } = says(at), bars = tool.locator("canvas.bars"), rest = () => page.waitForTimeout(500);
    await choose(at, '[data-way="1"]');
    await slide(tool, "cv-noise", 1); await rest();
    same([await text("output.top"), await text(".values")], ["3 components", "there R² is 95% and Q² is 78%"], "the top of Q2 with little noise");
    await slide(tool, "cv-noise", 4); await rest();
    same([await text("output.top"), await text(".values")], ["1 component", "there R² is 47% and Q² is 29%"], "the top of Q2 with much noise");
    const before = await pixels(bars);
    await tool.locator(".another").click(); await rest();
    check((await pixels(bars)) !== before, "another data set has the same bars");
    await choose(at, '[data-way="2"]'); await rest();
    for (const level of [0, 3, 5]) { await slide(tool, "cv-noise", level); await rest(); same(await text("output.top"), "7 components", `the row-wise Q2 at level ${level}`); }
    const hidden = await pixels(bars);
    await tool.locator(".reveal").click(); await rest();
    check((await pixels(bars)) !== hidden, "the true number is not revealed");
  },

  async averages(at) {
    const { tool, check } = at, { same, text } = says(at), die = tool.locator("canvas.die"), again = async () => {
      const faces = await text(".one-sum"), n = Number(await text('[for="clt-throws"]')), numbers = faces.match(/\d+/g).map(Number);
      const total = faces.startsWith("(") ? numbers.slice(0, n).reduce((a, b) => a + b, 0) : numbers[0];
      same(await text("output.one"), (total / n).toFixed(2), `the average of ${faces}`);
      const [sd, throws] = (await text(".sd-sum")).match(/[\d.]+/g).map(Number);
      same(await text("output.sd"), (sd / Math.sqrt(throws)).toFixed(2), "the printed standard deviation of an average");
    };
    for (const [kind, mean] of [["fair", "3.50"], ["low", "2.00"], ["two", "2.50"]]) {
      await choose(at, `[data-die=${kind}]`);
      for (const place of [2, 9]) { await slide(tool, "clt-throws", place); await again(); }
      same(await text("output.mean"), mean, `the mean of the die ${kind}`);
    }
    await choose(at, "[data-die=fair]");
    const { width, height } = await die.boundingBox(), px = (v) => 34 + ((v - 0.4) / 6.2) * (width - 44), py = (p) => 10 + (1 - p / 0.8) * (height - 36);
    await die.dragTo(die, { sourcePosition: { x: px(6), y: py(1 / 6) }, targetPosition: { x: px(6), y: py(0.5) } });
    const mean = Number(await text("output.mean"));
    check(Math.abs(mean - (0.5 * 6 + 0.1 * 15)) < 0.06, `a die that shows 6 half of the time has a mean of ${mean}`);
    check((await tool.locator("[data-die][aria-pressed=true]").count()) === 0, "a button still says that the die is its own");
    await again();
  },

  async "qq-plot"(at) {
    const { page, tool, check } = at, { same, text } = says(at);
    await choose(at, "[data-sample=yields]");
    for (const [point, across, up] of [[1, "−1.64", "−1.34"], [3, "−0.67", "−0.98"], [10, "1.64", "1.82"]]) {
      await slide(tool, "qq-point", point);
      same([await text("output.across"), await text("output.up")], [across, up], `point ${point} of the ten yields`);
      const [number, half, n, area] = (await text(".across-sum")).match(/[\d.]+/g).map(Number);
      check(number === point && Math.abs((number - half) / n - area) < 0.0051, `the printed sum of point ${point}`);
    }
    const reveal = tool.locator(".reveal"), ink = () => reveal.evaluate((b) => getComputedStyle(b).color), off = await ink();
    check(await reveal.isDisabled(), "the ten yields have a distribution to show");
    const canvas = tool.locator("canvas");
    for (const [sample, distribution] of [["A", "uniform"], ["B", "normal"], ["C", "right tail"], ["D", "two long tails"]]) {
      await choose(at, `[data-sample=${sample}]`);
      check(!(await text(".answer")).includes(distribution === "normal" ? "comes from a normal" : distribution), `sample ${sample} gives its answer away`);
      check((await reveal.isEnabled()) && (await ink()) !== off, "a button that is off looks like one that works");
      const before = await pixels(canvas);
      await reveal.click();
      await page.waitForTimeout(50);
      check((await text(".answer")).includes(distribution) && (await pixels(canvas)) !== before, `sample ${sample} does not show its distribution`);
      await reveal.click();
      await page.waitForTimeout(50);
      check((await text(".answer")).endsWith("?") && (await pixels(canvas)) === before, `a second press does not hide the distribution of sample ${sample}`);
      await reveal.click();  // the next sample starts with its own hidden
    }
  },

  async confidence(at) {
    const { tool, check } = at, { same, text } = says(at), missed = async () => Number((await text(".rate")).split(" ")[0]);
    await slide(tool, "ci-n", 9);
    let before = 1000;
    for (const [place, level, interval] of [[2, 90, "17.6 to 22.4"], [3, 95, "17.1 to 22.9"], [4, 99, "15.7 to 24.3"]]) {  // the table of the text
      await slide(tool, "ci-level", place);
      same(await text("output.interval"), interval, `the interval of the text at ${level}%`);
      const now = await missed();
      check(now < before && Math.abs(now / 1000 - (1 - level / 100)) < 0.021, `${now} of 1000 intervals miss at ${level}%`);
      before = now;
      const [mean, c, sd, n] = (await text(".interval-sum")).split("=")[1].match(/[\d.]+/g).map(Number);
      check(Math.abs(mean - (c * sd) / Math.sqrt(n) - Number(interval.split(" ")[0])) < 0.06, `the printed sum at ${level}%`);
    }
    await slide(tool, "ci-level", 3); await slide(tool, "ci-n", 3);
    const own = await missed();
    await choose(at, '[data-known="1"]');
    check((await missed()) > 3 * own, `with 1.96 and n = 3, ${await missed()} of 1000 miss, and ${own} with the t-distribution`);
  },

  async heatmap(at) {
    const { page, tool, check } = at, { same, text } = says(at), map = tool.locator("canvas.map"), pair = tool.locator("canvas.pair"), rest = () => page.waitForTimeout(1900);
    await map.scrollIntoViewIfNeeded();
    const { width } = await map.boundingBox(), cell = (0.81 * width) / 27, place = (row, column) => ({ x: 0.19 * width + (column + 0.5) * cell, y: (row + 0.5) * cell });
    await choose(at, '[data-order="1"]');
    await rest();
    for (const [row, column, names, r] of [[0, 23, "InvPressure1 (up) and PressureC1 (across)", "−0.998"], [3, 4, "VapourPressure (up) and InvTemp3 (across)", "0.927"], [7, 7, "FlowC2 with itself", "1.000"]]) {  // the pairs of the caption
      await map.click({ position: place(row, column) });
      same([await text(".names"), await text("output.r")], [names, r], `the cell in row ${row + 1} and column ${column + 1}`);
    }
    // The chosen pair stays as the rows slide, and the raw data follow a drag over the cells.
    const before = await pixels(map), chosen = await text(".names");
    await choose(at, '[data-order="0"]');
    await page.waitForTimeout(700);
    const halfway = await pixels(map);
    await rest();
    check(before !== halfway && halfway !== (await pixels(map)), "the rows do not slide to their new order");
    same(await text(".names"), chosen, "the chosen pair, after another order");
    await map.scrollIntoViewIfNeeded();
    const { x, y } = await map.boundingBox(), [from, to] = [place(1, 1), place(1, 12)], seen = new Set();
    await page.mouse.move(x + from.x, y + from.y); await page.mouse.down();
    for (let k = 1; k <= 11; k++) { await page.mouse.move(x + from.x + (k / 11) * (to.x - from.x), y + from.y); seen.add(await pixels(pair)); }
    await page.mouse.up();
    check(seen.size >= 9, `a drag over eleven cells showed ${seen.size} scatter plots`);
    await choose(at, '[data-order="3"]');
    await rest();
    await map.click({ position: place(0, 1) });
    same([await text(".names"), await text("output.r")], ["VapourPressure (up) and InvTemp3 (across)", "0.927"], "the first pair, by r with VapourPressure");
  },
};

// ------------------------------------------------------------ every tool
const jobs = found.flatMap((where) => [
  () => open(where, { hasTouch: true }, async (at) => {
    const { page, tool, check, name, box, keep } = at, outside = [], image = box.locator("img").first();
    await page.waitForTimeout(1000);  // the page's own requests are over (MathJax comes from a CDN)
    page.on("request", (r) => {  // of the page itself: a video embedded in the text makes its own
      if (r.frame() === page.mainFrame() && !r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) outside.push(r.url());
    });
    await arrive(at);
    check(await tool.isVisible(), "not visible");
    check((await image.isVisible()) === keep, keep ? "the static figure is gone, though :keep: asks for it" : "the static figure is still there");
    const canvas = tool.locator((await tool.locator("[data-main]").count()) ? "[data-main]" : "canvas").first();
    await canvas.scrollIntoViewIfNeeded();
    const button = tool.locator(".pid-tool__play"), playing = async () => (await button.getAttribute("aria-label")) === "Pause";
    const either = (...tries) => Promise.any(tries.map((t) => t.then((ok) => ok || Promise.reject()))).then(() => true, () => false);
    check((await playing()) && (await either(moves(page, tool, 2000), draws(page, canvas))), "does not play by itself at once");
    const { x, y } = await canvas.boundingBox(), from = await scrolled(page);
    await swipe(page, Array.from({ length: 11 }, (_, k) => ({ x: x + 60, y: y + 130 - 10 * k })));
    check((await scrolled(page)) > from + 20, "a swipe over the plot does not scroll the page");
    check(await playing(), "a swipe that scrolls past stops the play");
    await canvas.tap({ position: { x: 60, y: 60 } });
    await page.waitForTimeout(800);  // a tap may move something there first
    check(!(await playing()) && !(await moves(page, tool, 3000)), "goes on after a touch");
    const rested = await words(tool);  // before the button: a play can rest again soon after it begins
    await button.click();
    check((await playing()) && (await moves(page, tool, 2000, rested)), "does not play again at once at its button");
    await canvas.click({ position: { x: 60, y: 60 } });
    check(!(await playing()), "goes on after a click");
    await button.click();
    await tool.locator("button, input").first().evaluate((b) => b.click());  // assistive software sends no pointer
    check(!(await playing()), "goes on after a click without a pointer");
    if (!(await playing())) await button.click();
    await canvas.focus();
    await page.keyboard.press("Tab");
    check(await playing(), "moving the focus stops the play");
    await canvas.press("ArrowUp");
    check(!(await playing()), "goes on after an arrow key");
    await page.waitForTimeout(800);
    const state = async () => (await tool.textContent()) + (await pixels(canvas)), was = await state();  // at rest by now
    await canvas.press("ArrowUp");
    check((await state()) !== was, "the arrow keys change nothing");
    const light = await pixels(canvas);
    await page.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    await page.waitForTimeout(200);
    check((await pixels(canvas)) !== light, "not drawn again in dark mode");
    await page.evaluate(() => (document.documentElement.dataset.theme = "light"));
    await page.emulateMedia({ media: "print" });
    check((await image.isVisible()) && !(await tool.isVisible()), "a printed page does not show the static figure");
    await page.emulateMedia({ media: "screen" });
    check(!outside.length, `asked another site for ${outside}`);
    if (TOOLS[name]) await page.reload().then(() => arrive(at)).then(() => TOOLS[name](at));
    else check(false, "TOOLS in tools/check_interactive.mjs does not say what it must do");
  }),
  () => open(where, { viewport: { width: 375, height: 700 } }, async (at) => {
    await arrive(at);
    const wide = await at.tool.evaluate((t) => [t, ...t.querySelectorAll("*")].filter((e) => !e.closest(".pid-tool__notches") && !e.parentElement.closest("mjx-container") && (e.getBoundingClientRect().right > innerWidth || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline")).map((e) => e.className || e.tagName));
    at.check(!wide.length, `wider than a 375 px phone: ${wide}`);
  }),
  // Safari on a tablet or a phone can enlarge the text and nothing else. Every text still has its own place.
  ...[744, 375].map((width) => () => open(where, { viewport: { width, height: 1000 } }, async (at) => {
    await arrive(at);
    const faults = await at.tool.evaluate((tool) => {
      const all = [...tool.querySelectorAll("*")].filter((e) => !e.closest("canvas, input")), sizes = all.map((e) => parseFloat(getComputedStyle(e).fontSize));
      all.forEach((e, i) => (e.style.fontSize = `${1.5 * sizes[i]}px`));
      const texts = [], edge = tool.getBoundingClientRect().right, out = [], walk = document.createTreeWalker(tool, NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        if (!node.data.trim() || node.parentElement.closest(".pid-tool__plot, [hidden], .pid-tool__stack > [aria-hidden], .slot > [aria-hidden], mjx-assistive-mml")) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const lines = [...range.getClientRects()];
        if (node.parentElement.tagName === "OUTPUT" && lines.length > 1) out.push(`the number "${node.data}" breaks over two lines`);
        for (const r of lines) {
          if (r.right > edge - 4) out.push(`"${node.data.trim()}" reaches the edge`);
          for (const t of texts) {
            const [x, y] = [Math.min(r.right, t.r.right) - Math.max(r.left, t.r.left), Math.min(r.bottom, t.r.bottom) - Math.max(r.top, t.r.top)];
            if (t.node !== node && x > 2 && y > 0.3 * Math.min(r.height, t.r.height)) out.push(`"${node.data.trim()}" lies on "${t.node.data.trim()}"`);
          }
          texts.push({ node, r });
        }
      }
      return [...new Set(out)];
    });
    at.check(!faults.length, `with larger text at ${width} px: ${faults.join("; ")}`);
  })),
  // Once every setting has been seen, none moves a control or changes the height of the tool: the page stays under the finger.
  ...[[744, 1.5], [375, 1]].map(([width, larger]) => () => open(where, { viewport: { width, height: 1000 } }, async (at) => {
    await arrive(at);
    const shifts = await at.tool.evaluate(async (tool, larger) => {
      const all = [...tool.querySelectorAll("*")].filter((e) => !e.closest("canvas, input")), sizes = all.map((e) => parseFloat(getComputedStyle(e).fontSize));
      all.forEach((e, i) => (e.style.fontSize = `${larger * sizes[i]}px`));
      const pause = () => new Promise((done) => setTimeout(done, 50)), out = new Set(), own = (s) => [...tool.querySelectorAll(s)];
      own(".pid-tool__play")[0].click();
      const places = () => [tool.offsetHeight, ...own("button, input[type=range], canvas").map((e) => e.getBoundingClientRect().top - tool.getBoundingClientRect().top)];
      let was;
      const see = async (what, last) => { await pause(); const now = places(); if (last && now.some((v, i) => Math.abs(v - was[i]) > 1)) out.add(what); was = now; };
      for (const last of [false, true]) {
        for (const button of own("button:not(.pid-tool__play)")) for (const press of ["a press", "a second press"]) {
          button.click(); await see(`${press} of "${button.textContent}"`, last);
          for (const reveal of own(".reveal:enabled")) for (const turn of ["showing", "hiding"]) { reveal.click(); await see(`${turn} the answer after "${button.textContent}"`, last); }
        }
        for (const slider of own("input[type=range]")) for (const part of [0, 0.3, 0.6, 1]) {
          slider.value = Number(slider.min) + part * (slider.max - slider.min); slider.dispatchEvent(new Event("input", { bubbles: true }));
          await see(`${slider.id} at ${slider.value}`, last);
        }
      }
      return [...out];
    }, larger);
    at.check(!shifts.length, `at ${width} px, with the text ${larger} times as large, the tool moves at: ${shifts.join("; ")}`);
  })),
  () => open(where, { javaScriptEnabled: false }, async ({ box, tool, check }) => {
    check((await box.locator("img").first().isVisible()) && !(await tool.count()), "without JavaScript the static figure is not shown");
  }),
  // Every slider follows a drag: its thumb is under the pointer at each step, and nothing puts it back.
  () => open(where, {}, async (at) => {
    const { page, tool, check } = at;
    await arrive(at);
    for (const slider of await tool.locator("input[type=range]").all()) {
      await slider.scrollIntoViewIfNeeded();
      const { x, y, width, height } = await slider.boundingBox(), { id, low, range, start } = await slider.evaluate((s) => ({ id: s.id, low: Number(s.min), range: s.max - s.min, start: (s.value - s.min) / (s.max - s.min) }));
      const go = (part, steps) => page.mouse.move(x + 10 + part * (width - 20), y + height / 2, { steps });
      await go(start, 1);
      await page.mouse.down();
      for (const part of [0.25, 0.7, 0.45]) {
        await go(part, 4);
        const now = (Number(await slider.inputValue()) - low) / range, step = await slider.evaluate((s) => (s.step === "any" ? 1 : Number(s.step)) / (s.max - s.min));
        check(Math.abs(now - part) < Math.max(0.03, 0.55 * step), `#${id}: dragged to ${part} of its track, the thumb is at ${now.toFixed(2)}`);
      }
      await page.mouse.up();
    }
  }),
  // So does a finger that lands beside the thumb, on the track or on the name: the page stays where it is. A swipe up
  // that begins on a slider scrolls the page, and leaves the slider alone. An iPad moves a slider only for a finger right
  // on its thumb: without pointer events Chromium gives no help of its own either.
  () => open(where, { hasTouch: true, isMobile: true, viewport: { width: 820, height: 900 } }, async (at) => {
    const { page, tool, check } = at;
    await arrive(at);
    await page.addStyleTag({ content: ".pid-tool input[type=range] { pointer-events: none }" });
    for (const slider of await tool.locator("input[type=range]").all()) {
      await slider.scrollIntoViewIfNeeded();
      const { id, was } = await slider.evaluate((s) => ({ id: s.id, was: (s.value - s.min) / (s.max - s.min) })), start = was > 0.5 ? 0.2 : 0.8, { x, y, width, height } = await slider.boundingBox();
      const place = (part, up = 0) => ({ x: x + 10 + part * (width - 20), y: y + height / 2 - up }), value = () => slider.evaluate((s) => (s.value - s.min) / (s.max - s.min)), sideways = () => page.evaluate(() => [scrollX, visualViewport.offsetLeft].join());
      for (const [up, end] of [[0, 0.45], [height, 0.6]]) {  // on the track, and above it
        const before = await sideways();
        await swipe(page, Array.from({ length: 9 }, (_, k) => place(start + ((end - start) * k) / 8, up)));
        const now = await value(), step = await slider.evaluate((s) => (s.step === "any" ? 1 : Number(s.step)) / (s.max - s.min));
        check(Math.abs(now - end) < Math.max(0.03, 0.55 * step), `#${id}: a finger that lands ${up ? "above the track" : "beside the thumb"} leaves the thumb at ${now.toFixed(2)}, not ${end}`);
        check((await sideways()) === before, `#${id}: the page moves sideways with the finger`);
      }
      const from = await scrolled(page), held = await value(), far = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY);
      await swipe(page, Array.from({ length: 9 }, (_, k) => place(0.7 + k / 400, 12 * k)));
      check(far < 60 || (await scrolled(page)) > from + 20, `#${id}: a swipe up that begins on the slider does not scroll the page`);
      check((await value()) === held, `#${id}: a swipe up moves the thumb`);
      await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), from);
    }
  }),
  // With every text of t() in brackets, no word stays outside them: not on the page, nor on a canvas.
  () => open(where, {}, async (at) => {
    const { page, tool, check } = at, seen = new Set();
    const look = async () => {
      for (const text of await tool.evaluate((t) => {
        const found = [...drawn], walk = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
        for (const one of t.querySelectorAll("*")) for (const name of ["aria-label", "aria-valuetext", "title", "alt"]) if (one.hasAttribute(name)) found.push(one.getAttribute(name));
        while (walk.nextNode()) if (!walk.currentNode.parentElement.closest(".pid-tool__ask, style")) found.push(walk.currentNode.data);
        return found;
      })) seen.add(text);
    };
    await arrive(at);
    for (let k = 0; k < 12; k++) await look().then(() => page.waitForTimeout(400));  // as it plays
    for (const button of await tool.locator("button").all()) if ((await button.isVisible()) && (await button.isEnabled())) await button.click().then(() => page.waitForTimeout(700)).then(look);
    for (const slider of await tool.locator("input[type=range]").all()) {
      const id = await slider.getAttribute("id"), [low, high] = await slider.evaluate((i) => [Number(i.min), Number(i.max)]);
      for (const part of [0, 0.3, 0.7, 1]) await slide(tool, id, low + part * (high - low)).then(() => page.waitForTimeout(150)).then(look);
    }
    const left = [...seen].map((text) => text.replace(/⟦[^⟧]*⟧/g, " ").replace(NAMES, " ").trim()).filter((text) => /[A-Za-z]{2,}/.test(text));
    check(!left.length, `these texts do not go through t(): ${[...new Set(left)].slice(0, 40).map((text) => JSON.stringify(text.slice(0, 90))).join(", ")}`);
  }, (page) => page.addInitScript(() => {
    window.PID_TEXT = new Proxy({}, { get: (_, text) => `⟦${String(text).replace(/<[^>]*>/g, "⟧$&⟦").replace(/\{\d\}/g, "⟧$&⟦")}⟧` });
    window.drawn = new Set();
    const fill = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...place) { drawn.add(String(text)); return fill.call(this, text, ...place); };
  })),
  // A tool that cannot be downloaded: the static figure stays, and the page says so in the console only.
  () => open(where, { offline: "tool" }, async ({ page, box, tool, check }) => {
    await box.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    check((await box.locator("img").first().isVisible()) && !(await tool.count()), "a failed download does not leave the static figure");
  }, (page) => page.route(/\/js\/interactive\/(?!loader)/, (route) => route.abort())),
  // On a slow connection a tool can come after the reader has passed its figure: the text must not move.
  () => {
    let release;
    const passed = new Promise((ok) => (release = ok));
    const slow = (page) => page.route(/\/js\/interactive\/(?!loader)/, (route) => passed.then(() => route.continue()));
    return open(where, {}, async ({ page, box, check }) => {
      const text = box.locator("xpath=following::p[1]"), top = () => text.evaluate((p) => Math.round(p.getBoundingClientRect().top));
      await page.waitForTimeout(1500);  // the equations have their height
      await page.evaluate(() => (document.body.style.paddingBottom = "2000px"));  // room to scroll past a figure near the end of its page
      await text.evaluate((p) => scrollTo({ top: p.getBoundingClientRect().top + scrollY - 100, behavior: "instant" }));
      const was = await top(), height = (await box.boundingBox()).height;
      check(!(await box.evaluate((b) => "ready" in b.dataset)), `this check did not hold the tool back`);
      release();
      await page.waitForFunction((b) => "ready" in b.dataset, await box.elementHandle(), { timeout: 15000 });
      await page.waitForTimeout(300);
      check((await box.boundingBox()).height !== height, `the heights are equal, so this check shows nothing`);
      check(Math.abs((await top()) - was) <= 2, `the text below moved from ${was} to ${await top()} px when the tool came`);
    }, slow);
  },
].map((job) => () => job().catch((e) => problems.push(`${where.name}: ${String(e).slice(0, 400)}`))));
jobs.push(...editions.map((where) => () => open(where, {}, arrive).catch((e) => problems.push(`${where.name} does not start on ${where.path}: ${String(e).slice(0, 200)}`))));
await Promise.all(Array.from({ length: 5 }, async () => {  // a few at a time, so that timing means something
  for (let job = jobs.shift(); job; job = jobs.shift()) await job();
}));
{  // Taken up close to its next stop, the play goes on to the stop after that one, and does not rest first.
  const page = await browser.newPage();
  await page.goto(`${base}/_static/js/interactive/play.js`);
  const waits = await page.evaluate(async () => {
    const { tour } = await import(location.href);
    return Promise.all([0.5, 0.1, 0.001, 0].map((left) => new Promise((done) => {
      const stage = document.createElement("div"), since = performance.now(), start = 10 - left;
      stage.innerHTML = '<button class="pid-tool__play"></button><div><p class="pid-tool__invite"></p></div>';
      document.body.prepend(stage);
      let at = start;
      tour(stage, [[0], [10], [5]], { now: () => [at], put: ([v]) => { at = v; if (Math.abs(v - start) > 0.3) done(performance.now() - since); }, where: () => ({ x: 0, y: 0, above: false }) });
      setTimeout(done, 6000, Infinity);
    })));
  });
  if (Math.max(...waits) > 2000) problems.push(`play.js: started close to a stop, it stands still for ${waits.map(Math.round)} ms`);
}
await browser.close();
server.close();
for (const problem of problems) console.log(`FAIL ${problem}`);
console.log(`${found.length} interactive tools (${found.map((f) => f.name).join(", ")}), ${problems.length} problem(s)`);
process.exit(problems.length ? 1 : 0);
