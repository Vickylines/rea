// Capture the same two observations used in the README and in the download.
import { chromium } from "playwright-core";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const [source = "leaves.html", folder = "."] = process.argv.slice(2);
await mkdir(folder, { recursive: true });
const url = pathToFileURL(resolve(source));
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 888 },
    colorScheme: "light",
    reducedMotion: "reduce",
    locale: "zh-CN",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 144));
  });
  const open = async (query) => {
    await page.goto(url + "?lang=zh-CN&with=en" + query);
    await page.evaluate(() => document.fonts.ready);
  };
  const shot = async (name) =>
    page.screenshot({ path: join(folder, name + ".png"), fullPage: true });
  const print = async (name) =>
    page.pdf({
      path: join(folder, name + ".pdf"),
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
  await open("&leaf=B#veins");
  await shot("parallel");
  await print("field-notes");
  await open("&set=752#edge");
  await print("practice");
  await page.locator('[data-option="A"]').click();
  await page.locator("#next").hover();
  await page.mouse.move(1, 1);
  assert.equal(await page.locator(".found").getAttribute("data-option"), "B");
  await shot("practice");
  assert.deepEqual(errors, []);
  console.log("Saved two pictures and two print samples", browser.version());
} finally {
  await browser.close();
}
