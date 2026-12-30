import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve, join } from "node:path";
import { chromium, firefox, webkit } from "playwright-core";
import { Practice } from "./practice.mjs";
import { diagrams } from "./plate.mjs";
const [engine = "chromium", source = "leaves.html", results] =
  process.argv.slice(2);
const base = pathToFileURL(resolve(source));
const json = async (path) =>
  JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const locales = await json("../locales/languages.json");
const field = await json("field.json"),
  texts = await json("article.json");
const errors = [],
  runs = [];
if (results) await mkdir(results, { recursive: true });
const browser = await { chromium, firefox, webkit }[engine].launch({
  executablePath:
    engine === "chromium"
      ? process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      : undefined,
});
const letters = "ABC";
const topics = ["tip", "edge", "veins"];
const copy = (lang, leaf, topic) =>
  leaf === "A" ? texts[lang][2 + 2 * topic] : field[lang][leaf][topic];
try {
  for (const [i, { code }] of locales.entries()) {
    const second = locales[(i + 7) % locales.length].code;
    const width = [320, 390, 760, 820, 1060, 1366][i % 6];
    const touch = i % 2 === 0;
    const page = await browser.newPage({
      hasTouch: touch,
      viewport: { width, height: i % 3 ? 814 : 640 },
      colorScheme: i % 2 ? "light" : "dark",
      reducedMotion: "reduce",
    });
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 150));
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route(/^https?:/, (r) => {
      errors.push(r.request().url());
      return r.abort();
    });
    await page.addInitScript(() => {
      window.print = () => (window.printed = true);
    });
    const id = (name) => page.locator("#" + name);
    const use = async (selector) =>
      await page.locator(selector + " use").getAttribute("href");
    const act = (node) => (touch ? node.tap() : node.click());
    const address = () => new URL(page.url()).searchParams;
    const checkWidth = async (step) => {
      const excess = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.ok(excess <= 1, code + " " + step + " " + excess);
    };
    await page.goto(base + "?lang=" + code + "&with=" + second + "#edge");
    const plant = letters[(i + 1) % 3];
    await act(page.locator('[data-plant="' + plant + '"]'));
    await act(id("pin-veins"));
    await page.waitForFunction(
      () => document.documentElement.dataset.topic === "veins",
    );
    const ring = () => id("ring").getAttribute("transform");
    const center = await ring();
    assert.equal(
      center,
      "translate(" + diagrams[plant].points[2].join(" ") + ")",
    );
    const rect = await id("move-glass").boundingBox();
    const point = { x: rect.width * 0.42, y: rect.height * 0.57 };
    if (touch) await id("move-glass").tap({ position: point });
    else {
      await page.mouse.move(
        rect.x + rect.width * 0.52,
        rect.y + rect.height * 0.46,
      );
      await page.mouse.down();
      await page.mouse.move(rect.x + point.x, rect.y + point.y, { steps: 4 });
      await page.mouse.up();
    }
    const pos = async () => (await ring()).match(/[\d.]+/g).map(Number);
    const [x, y] = await pos();
    assert.ok(
      Math.abs(x - 260.4) < 4 && Math.abs(y - 353.4) < 4,
      code + " " + x + "," + y,
    );
    await id("move-glass").press("Shift+ArrowRight");
    assert.deepEqual(await pos(), [Math.round((x + 1) * 10) / 10, y]);
    const radius = async () =>
      Number(await page.locator("#ring circle").first().getAttribute("r"));
    const before = await radius();
    await act(id("more"));
    assert.ok((await radius()) < before);
    const close = await id("close-up").getAttribute("transform");
    const token = address().get("glass");
    assert.match(token, new RegExp("^" + plant + "2[.]"));
    await page.setViewportSize({
      width: width < 761 ? 1180 : 385,
      height: 756,
    });
    await act(id("swap"));
    await page.waitForFunction(
      (lang) => document.documentElement.lang === lang,
      second,
    );
    assert.equal(address().get("glass"), token);
    assert.equal(await id("close-up").getAttribute("transform"), close);
    await page.reload();
    assert.equal(await id("close-up").getAttribute("transform"), close);
    await page.setViewportSize({ width, height: i % 3 ? 814 : 640 });
    await act(id("swap"));
    await page.waitForFunction(
      (lang) => document.documentElement.lang === lang,
      code,
    );
    assert.equal(await id("close-up").getAttribute("transform"), close);
    await act(id("center"));
    assert.equal(address().has("glass"), false);
    assert.equal(await ring(), center);
    assert.equal(await radius(), before);
    await act(id("palette"));
    const appearance = i % 2 ? "dark" : "light";
    assert.equal(address().get("theme"), appearance);
    await act(id("mode"));
    await checkWidth("start");
    const number = [752, 1, 1512, 2, 763, 1107][i % 6];
    if (number !== 752) {
      await id("set-no").fill(String(number));
      await id("set-no").press("Enter");
    }
    assert.equal(Number(address().get("set")), number);
    const order = Practice.order(number);
    const missed = new Set([0, 4, 7]);
    let answers = "";
    for (const [index, { leaf, topic }] of order.entries()) {
      const choice = missed.has(index)
        ? letters[(letters.indexOf(leaf) + 1) % 3]
        : leaf;
      const btn = page.locator('[data-option="' + choice + '"]');
      assert.equal(await use("#window"), "#ink-" + leaf);
      const title = await page.locator(".part span").allTextContents();
      assert.deepEqual(
        title,
        [code, second].map((lang) => texts[lang][1 + topic * 2]),
      );
      const box = (await page.locator("#window svg").getAttribute("viewBox"))
        .split(" ")
        .map(Number);
      const point = diagrams[leaf].points[topic];
      for (let axis = 0; axis < 2; axis++)
        assert.ok(Math.abs(box[axis] + box[2] / 2 - point[axis]) < 0.001);
      if (index === 0) await act(btn);
      else if (index === 1) await btn.press(choice);
      else if (index === 2)
        await btn.press(String(letters.indexOf(choice) + 1));
      else await btn.evaluate((el) => el.click());
      answers += choice;
      assert.equal(address().get("answers"), answers);
      assert.equal(await id("go").isDisabled(), true);
      assert.equal(await page.locator("#options button:disabled").count(), 3);
      if (index === 0) {
        await page.reload();
        assert.equal(address().get("theme"), appearance);
        assert.equal(
          await page.locator("html").getAttribute("data-palette"),
          appearance,
        );
        await act(id("swap"));
        await page.waitForFunction(
          (lang) => document.documentElement.lang === lang,
          second,
        );
        assert.equal(address().get("answers"), choice);
        assert.equal(await use("#solution"), "#sample-" + leaf);
        await act(id("swap"));
        await page.waitForFunction(
          (lang) => document.documentElement.lang === lang,
          code,
        );
      }
      const descriptions = await page.locator("#point p").allTextContents();
      assert.deepEqual(
        descriptions,
        [code, second].map((l) => copy(l, leaf, topic)),
      );
      assert.equal(
        await page.locator(".found").getAttribute("data-option"),
        leaf,
      );
      assert.equal(
        await page.locator(".mistake").count(),
        Number(choice !== leaf),
      );
      await checkWidth("answer " + index);
      if (index === 0) await act(id("next"));
      else await id("next").evaluate((el) => el.click());
    }
    await checkWidth("score");
    assert.equal(await page.locator("#results span").textContent(), "6 / 9");
    assert.deepEqual(
      await page
        .locator("tr.wrong button")
        .evaluateAll((list) => list.map((el) => el.dataset.inspect)),
      ["1", "5", "8"],
    );
    await act(page.locator('[data-inspect="5"]'));
    assert.equal(address().get("book"), "1");
    assert.equal(
      await id("text").textContent(),
      copy(code, order[4].leaf, order[4].topic),
    );
    assert.equal(new URL(page.url()).hash, "#" + topics[order[4].topic]);
    await page.reload();
    await act(id("mode"));
    await act(id("again"));
    assert.equal(address().get("retry"), "158");
    await act(id("print"));
    assert.ok(await page.evaluate(() => window.printed));
    await page.setViewportSize({ width: 680, height: 1009 });
    await page.emulateMedia({ media: "print" });
    const stats = await page.evaluate(() => {
      const key = document.querySelector(".key-page");
      return {
        tasks: document.querySelectorAll(".exam-task").length,
        answers: [...key.querySelectorAll("strong")]
          .map((el) => el.textContent)
          .join(""),
        first: key.offsetTop,
        second: key.offsetHeight,
      };
    });
    assert.equal(stats.tasks, 9);
    assert.equal(stats.answers, order.map((q) => q.leaf).join(""));
    if (results && engine === "chromium")
      await page.pdf({
        path: join(results, code + "-practice.pdf"),
        printBackground: true,
        preferCSSPageSize: true,
        tagged: true,
      });
    // Check all 23 second languages on the same set.
    // Each row of three can be as tall as the longest topic. Bounding all
    // three rows this way covers the grid for any ordering of the nine cards.
    const printPairs = await page.evaluate(
      ({ second }) => {
        const links = [
          ...document.querySelectorAll("#second-menu [data-language]"),
        ];
        const rows = [];
        for (const link of links) {
          link.click();
          const lang = link.dataset.language;
          const key = document.querySelector(".key-page");
          const titles = [...document.querySelectorAll(".exam-label b")];
          const split = titles.filter(
            (el) =>
              el.offsetHeight > 1 + parseFloat(getComputedStyle(el).lineHeight),
          );
          const prompt = document.querySelector(".questions");
          const row = Math.max(
            ...[...prompt.children].map(
              (el) => el.getBoundingClientRect().height,
            ),
          );
          const longest = Math.ceil(
            prompt.getBoundingClientRect().top + scrollY + 3 * row,
          );
          if (
            split.length ||
            titles.length !== 9 ||
            key.querySelectorAll('[lang="' + lang + '"]').length !== 10
          )
            throw new Error("Print layout " + lang);
          rows.push({ lang, first: longest, second: key.offsetHeight });
        }
        links.find((entry) => entry.dataset.language === second).click();
        return rows;
      },
      { second },
    );
    assert.equal(printPairs.length, locales.length - 1);
    for (const sample of printPairs) {
      assert.ok(
        sample.first <= 1009 && sample.second <= 1009,
        code + " " + JSON.stringify(sample),
      );
    }
    await page.emulateMedia({ media: "screen" });
    await page.setViewportSize({ width, height: 784 });
    for (const index of missed) {
      const { leaf } = order[index];
      assert.equal(await use("#window"), "#ink-" + leaf);
      await page
        .locator('[data-option="' + leaf + '"]')
        .evaluate((el) => el.click());
      await id("next").evaluate((el) => el.click());
    }
    assert.equal(await page.locator("#results span").textContent(), "3 / 3");
    assert.equal(await id("again").count(), 0);
    await act(id("fresh"));
    assert.notEqual(Number(address().get("set")), number);
    assert.equal(address().has("answers"), false);
    assert.equal(address().has("retry"), false);
    await page.close();
    runs.push({ code, second, width, touch, number, printPairs, ...stats });
    console.log(code, second, stats.first, stats.second);
  }
  assert.deepEqual(errors, []);
  const summary = {
    engine,
    version: browser.version(),
    sessions: runs.length,
    touch: runs.filter((r) => r.touch).length,
    questions: runs.length * 12,
    worksheetPairs: runs.reduce((n, run) => n + run.printPairs.length, 0),
  };
  console.log(summary);
  if (results)
    await writeFile(
      join(results, engine + "-practice.json"),
      JSON.stringify({ ...summary, runs }, null, 2) + "\n",
    );
} finally {
  await browser.close();
}
