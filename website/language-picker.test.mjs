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

// Make the same passage the reading line on both the short and tall layouts.
async function position(page, index = 8) {
  const item = page.locator("details.faq-item").nth(index);
  const paragraph = item.locator("p[data-passage]").first();
  await item.evaluate((el) => (el.open = true));
  await paragraph.evaluate((el) =>
    el.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  await page.locator(".passage-language").waitFor();
  return paragraph.getAttribute("id");
}

test("the second entry point keeps a paragraph through a translated disclosure", async (t) => {
  const { page, open, input, base } = await reader(t, "/rea/", {
    viewport: { width: 390, height: 742 },
    reducedMotion: "reduce",
  });
  await open("en");
  const address = await position(page);
  const button = page.locator(".passage-language");
  const before = await page.evaluate(() => scrollY);
  await button.click();
  await input.waitFor();
  assert.ok(await input.evaluate((el) => el === document.activeElement));
  assert.equal(await button.getAttribute("aria-expanded"), "true");
  const links = page.locator("[data-language]");
  assert.deepEqual(
    await links.evaluateAll((list) => [
      ...new Set(list.map((link) => link.hash)),
    ]),
    ["#" + address],
  );
  assert.equal(await page.evaluate(() => scrollY), before);
  assert.ok(page.url().endsWith("#top"));
  assert.equal(await page.locator(".reading-here").getAttribute("id"), address);
  const bounds = await page.locator(".language-picker nav").boundingBox();
  const text = await page.locator("#" + address).boundingBox();
  assert.ok(bounds.y > text.y + text.height);
  await input.fill("ar");
  await input.press("Enter");
  await page.waitForURL(base + "ar/faq/#" + address);
  const target = page.locator("#" + address);
  await target.waitFor();
  assert.equal(await target.evaluate((el) => el.closest("details").open), true);
  const top = await target.evaluate((el) => el.getBoundingClientRect().top);
  assert.ok(top >= 0 && top < 220, String(top));
  await button.click();
  assert.equal(
    await page.locator('[data-language="zh-CN"]').evaluate((el) => el.hash),
    "#" + address,
  );
  await input.press("Escape");
  assert.equal(await button.getAttribute("aria-expanded"), "false");
  assert.ok(await button.evaluate((el) => el === document.activeElement));
});

test("selection, returning to the header and following a same-page passage", async (t) => {
  const { page, open, input, choices, summary } = await reader(t, "/", {
    viewport: { width: 1030, height: 640 },
    reducedMotion: "reduce",
  });
  await open("zh-CN");
  await position(page);
  const selected = await page.evaluate(() => {
    const body = document.querySelector("details.faq-item[open]");
    const text = body.querySelectorAll("p[data-passage]");
    const last = text[text.length - 1];
    const range = document.createRange();
    range.selectNodeContents(last);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    return last.id;
  });
  const button = page.locator(".passage-language");
  await button.click();
  await input.waitFor();
  assert.equal(await choices.first().evaluate((el) => el.hash), "#" + selected);
  await input.press("Shift+Tab");
  assert.ok(await button.evaluate((el) => el === document.activeElement));
  await page.locator(".back-to-top").click();
  await summary.click();
  assert.equal(await choices.first().evaluate((el) => el.hash), "#top");
  await input.press("Escape");
  const passage = await position(page, 6);
  await button.click();
  await input.fill("zh-CN");
  await input.press("Enter");
  await page.waitForURL("**#" + passage);
  await input.waitFor({ state: "hidden" });
  assert.equal(await button.getAttribute("aria-expanded"), "false");
  await button.click();
  await input.fill("zh-CN");
  await input.press("Enter");
  await input.waitFor({ state: "hidden" });
  assert.ok(await button.evaluate((el) => el === document.activeElement));
  await button.click();
  await input.waitFor();
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await input.waitFor({ state: "hidden" });
  assert.equal(await page.locator(".reading-here").count(), 0);
});
