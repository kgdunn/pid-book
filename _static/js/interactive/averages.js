// The central limit theorem. The reader biases a die by dragging its six bars, and sets how many throws go into an average.
// At the right is the distribution of that average: not simulated, but every probability calculated, with the normal
// distribution of the same mean and standard deviation over it. By itself the tool raises the number of throws, for one
// die after another.

import { arrows, notches, result, t } from "./parts.js";
import { atThumb, autoplay } from "./play.js";
import { density } from "./probability.js";
import { clamp, drag, frame, redrawOn, seeded, sum } from "./plot.js";

export const DICE = { fair: [1, 1, 1, 1, 1, 1].map((v) => v / 6), low: [0.55, 0.2, 0.1, 0.05, 0.05, 0.05], two: [0.5, 0, 0, 0.5, 0, 0] };
const THROWS = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30], HIGH = 0.8, EVERY = 900;

/** The probability of each total of n throws, from n to 6n. */
export function totals(die, n) {
  let all = [1];
  for (let k = 0; k < n; k++) {
    const next = new Array(all.length + 5).fill(0);
    all.forEach((p, i) => die.forEach((q, j) => (next[i + j] += p * q)));
    all = next;
  }
  return all;
}
/** The mean and the standard deviation of one throw, and of the average of n throws from the rounded numbers that the tool prints. */
export function calculate(die, n) {
  const mean = sum(die.map((p, i) => p * (i + 1))), sd = Math.sqrt(sum(die.map((p, i) => p * (i + 1 - mean) ** 2)));
  return { mean, sd, average: Number((Number(sd.toFixed(2)) / Math.sqrt(n)).toFixed(2)) };
}
/** Bias the die: one face gets this probability, and the others keep their proportions. */
export function bias(die, face, p) {
  const rest = 1 - die[face], q = p < 0.02 ? 0 : p;
  return die.map((v, i) => (i === face ? q : (1 - q) * (rest > 1e-9 ? v / rest : 0.2)));
}

export default function (stage) {
  stage.innerHTML = `<div class="pid-tool__plot"><p class="pid-tool__invite line" aria-hidden="true">${t("Touch or click to take over")}</p>
      <div class="pid-tool__pair">
        <div><canvas class="die" data-main tabindex="0" role="application" aria-label="${t("The probability of each face of the die, as six bars that can be dragged. The left and right arrow keys choose a face, up and down change its probability.")}"></canvas>
          <p class="pid-tool__key"><span class="plain">${t("One throw: drag a bar to bias the die")}</span></p></div>
        <div><canvas class="average" role="img" aria-label="${t("The distribution of the average of the throws, with a normal distribution over it.")}"></canvas>
          <p class="pid-tool__key"><span class="solid">${t("normal distribution")}</span> <span class="plain now"></span></p></div>
      </div>
      ${notches("clt-throws", t("Throws in each average, n"), THROWS, 0)}</div>
    <div class="pid-tool__under">
      <div class="pid-tool__side">
        <div class="pid-tool__buttons"><button type="button" class="choice" data-die="fair">${t("Fair die")}</button><button type="button" class="choice" data-die="low">${t("Mostly 1")}</button><button type="button" class="choice" data-die="two">${t("Only 1 and 4")}</button></div>
        ${result("one", t("One average of n throws"), '<span class="one-sum"></span>')}
        <div class="pid-tool__buttons"><button type="button" class="again">${t("Throw again")}</button><button type="button" class="pid-tool__play"></button></div>
      </div>
      <div class="pid-tool__side">
        ${result("mean", t("Mean μ, of a throw and of an average"), '<span class="mean-sum"></span>')}
        ${result("sd", t("Standard deviation of an average"), '<span class="sd-sum"></span>')}
      </div>
    </div>`;
  const find = (s) => stage.querySelector(s), [left, right] = ["canvas.die", "canvas.average"].map(find), sliding = find("#clt-throws"), uniform = seeded(12);
  let die = [...DICE.fair], place = 0, face = 0, faces = [], one, time = 0, item = 0;

  function toss() {
    faces = Array.from({ length: THROWS[place] }, () => { let u = uniform(), k = 0; while (k < 5 && u >= die[k]) u -= die[k++]; return k + 1; });
  }
  function draw() {
    const n = THROWS[place], m = calculate(die, n), all = totals(die, n), average = sum(faces) / n;
    one = frame(left, { x: [0.4, 6.6], y: [0, HIGH], xTicks: [1, 2, 3, 4, 5, 6], yTicks: [0, 0.2, 0.4, 0.6, 0.8], yLabel: t("probability") });
    die.forEach((p, i) => {
      one.area([[i + 0.65, 0], [i + 0.65, p], [i + 1.35, p], [i + 1.35, 0]], one.c.accent);
      one.line([[i + 0.65, p], [i + 1.35, p]], i === face && document.activeElement === left ? one.c.ochre : one.c.fg, 3);  // the edge to take hold of
    });
    // The bars of the average stand 1/n apart, or further where the die shows only some of its faces.
    const gcd = (a, b) => (b ? gcd(b, a % b) : a), shown = die.flatMap((p, i) => (p >= 0.05 ? [i] : [])), apart = shown.reduce((g, i) => gcd(i - shown[0], g), 0) || 1;
    const sd = m.sd / Math.sqrt(n), curve = (v) => (sd ? (density((v - m.mean) / sd) / sd) * (apart / n) : 0), top = 1.12 * Math.max(...all, curve(m.mean));
    const two = frame(right, { x: [0.7, 6.3], y: [0, top], xTicks: [1, 2, 3, 4, 5, 6] }), width = clamp(0.7 * (two.px(1 / n) - two.px(0)), 1.5, 0.7 * (two.px(1) - two.px(0)));
    all.forEach((p, k) => p > 1e-6 && two.line([[1 + k / n, 0], [1 + k / n, p]], two.c.accent, width));
    two.line(Array.from({ length: 281 }, (_, i) => 0.7 + i / 50).map((v) => [v, curve(v)]), two.c.fg, 2);
    two.dot(average, 0.02 * top, two.c.ochre, 7);

    find(".now").textContent = `n = ${n}`;
    find("output.one").textContent = average.toFixed(2);
    find(".one-sum").textContent = n === 1 ? t("a single throw: {0}", faces[0]) : n <= 6 ? t("({0}) / {1}, the orange dot", faces.join(" + "), n) : t("a total of {0} / {1}, the orange dot", sum(faces), n);
    find("output.mean").textContent = m.mean.toFixed(2);
    find(".mean-sum").textContent = t("the same for every n");
    find("output.sd").textContent = m.average.toFixed(2);
    find(".sd-sum").textContent = `σ / √n = ${m.sd.toFixed(2)} / √${n}`;
    find('[for="clt-throws"]').textContent = n;
    sliding.value = place;
    for (const b of stage.querySelectorAll("[data-die]")) b.setAttribute("aria-pressed", DICE[b.dataset.die].every((p, i) => Math.abs(p - die[i]) < 1e-9));
  }
  const go = (k, d = die) => { place = clamp(k, 0, THROWS.length - 1); die = d; toss(); draw(); };
  sliding.addEventListener("input", () => go(Number(sliding.value)));
  for (const b of stage.querySelectorAll("[data-die]")) b.addEventListener("click", () => go(place, [...DICE[b.dataset.die]]));
  find(".again").addEventListener("click", () => go(place));
  const set = (k, p) => { face = k; go(place, bias(die, k, clamp(p, 0, 0.78))); };
  drag(left, {
    grab: (x, y) => { const k = Math.round(one.ix(x)) - 1; return k >= 0 && k < 6 && Math.abs(one.ix(x) - k - 1) < 0.45 && y > one.py(die[k]) - 26 ? k : null; },
    move: (k, x, y) => { play.stop(); set(k, one.iy(y)); },
  });
  arrows(left, (dx, dy) => { face = (face + dx + 6) % 6; set(face, die[face] + 0.05 * dy); });
  left.addEventListener("focus", draw); left.addEventListener("blur", draw);
  toss();
  const kinds = Object.keys(DICE);
  const play = autoplay(stage, {
    begin: () => (time = EVERY),
    step(ms) {
      if ((time += ms) >= (place === THROWS.length - 1 ? 3 * EVERY : EVERY)) {
        time = 0;
        if (place === THROWS.length - 1) go(0, [...DICE[kinds[(item = (item + 1) % 3)]]]); else go(place + 1);
      }
      return atThumb(sliding);
    },
  });
  draw();
  redrawOn(left, draw); redrawOn(right, draw);
}
