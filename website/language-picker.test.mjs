import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const languages = JSON.parse(
  await readFile(new URL("locales/languages.json", import.meta.url), "utf8"),
);
const route = (code) => (code === "en" ? "faq/" : code + "/faq/");
const files = new Map(
  languages.map(({ code }) => [route(code), route(code) + "index.html"]),
);
for (const asset of ["main.js", "i18n.js", "theme.js", "styles.css"]) {
  files.set("assets/" + asset, "assets/" + asset);
}

// Use the actual generated pages and relative links, with no server or network.
async function reader(t, prefix, options = {}) {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  });
  t.after(() => browser.close());
  const base = "https://reader.test" + prefix;
  const page = await browser.newPage(options);
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  await page.route("**/*", (request) => {
    const url = request.request().url().split("#")[0];
    const source = url.startsWith(base) && files.get(url.slice(base.length));
    if (!source) return request.abort();
    const path = fileURLToPath(new URL("_site/" + source, import.meta.url));
    return request.fulfill({ path });
  });
  return {
    page,
    base,
    summary: page.locator(".language-picker summary"),
    input: page.locator(".language-picker input"),
    choices: page.locator("[data-language]:visible"),
    open: (code) => page.goto(base + route(code) + "#top"),
  };
}

test("each edition can find its own language, including English fallbacks", async (t) => {
  const { page, open, input, summary, choices } = await reader(t, "/rea/", {
    viewport: { width: 320, height: 568 },
  });
  for (const { code, name, dir } of languages) {
    await open(code);
    await summary.click();
    await input.waitFor();
    assert.equal(await input.getAttribute("lang"), code);
    assert.equal(await input.getAttribute("dir"), dir);
    const label = await input.getAttribute("aria-label");
    assert.ok(label && (code === "en" || label !== "Find a language"), code);
    assert.equal(await choices.count(), languages.length);
    const bounds = await page.locator(".language-picker nav").boundingBox();
    assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 320, code);
    if (["en", "zh-CN", "zh-TW"].includes(code)) {
      const clipped = await summary
        .locator("span:last-child")
        .evaluate((span) => span.scrollWidth > span.clientWidth + 1);
      assert.equal(clipped, false, code);
    }
    await input.fill(name);
    assert.equal(await choices.count(), 1, code);
    assert.equal(await choices.getAttribute("data-language"), code);
    await input.fill("zzz___000");
    assert.equal(await choices.count(), 0);
    assert.ok(await page.locator(".language-picker output").innerText());
  }
});

test("accents, region codes, keyboard navigation and fragment links", async (t) => {
  const { page, open, input, summary, choices, base } = await reader(t, "/");
  await open("en");
  await summary.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  const focused = (locator) =>
    locator.evaluate((el) => el === document.activeElement);
  assert.ok(await focused(input));
  for (const [query, expected] of [
    ["Francais", "fr"],
    ["zh_tw", "zh-TW"],
    ["portuguese", "pt-BR"],
    ["fr", "fr"],
    ["english", "en"],
  ]) {
    await input.fill(query);
    assert.equal(await choices.count(), 1, query);
    assert.equal(await choices.getAttribute("data-language"), expected);
  }
  await input.fill("zh");
  assert.equal(await choices.count(), 2);
  await page.keyboard.press("ArrowDown");
  assert.ok(await focused(choices.first()));
  await page.keyboard.press("ArrowRight");
  assert.ok(await focused(choices.last()));
  await page.keyboard.press("Escape");
  assert.ok(await focused(input));
  assert.equal(await choices.count(), languages.length);
  await input.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  assert.ok(await focused(choices.nth(2)));
  await page.keyboard.press("End");
  assert.ok(await focused(choices.last()));
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowUp");
  assert.ok(await focused(input));
  await page.keyboard.press("Escape");
  assert.ok(await focused(summary));
  assert.equal(await choices.count(), 0);

  await page.evaluate(() => {
    location.hash = "main";
  });
  await summary.click();
  await input.fill("ar");
  assert.equal(await choices.evaluate((a) => a.href), base + "ar/faq/#main");
  await input.press("Enter");
  await page.waitForURL(base + "ar/faq/#main");
  await summary.click();
  await input.press("ArrowDown");
  await page.keyboard.press("ArrowLeft");
  assert.ok(await focused(choices.nth(1)));
  await page.locator("[data-theme-toggle]").click();
  assert.equal(await choices.count(), 0);
});

test("the original language links still work without scripts", async (t) => {
  const { page, open, summary, choices, base } = await reader(t, "/rea/", {
    javaScriptEnabled: false,
  });
  await open("ja");
  await summary.click();
  assert.equal(await choices.count(), languages.length);
  await page.locator('[data-language="de"]').click();
  await page.waitForURL(base + "de/faq/");
});
