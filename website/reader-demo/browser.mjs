import { strict as assert } from "node:assert";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve, join } from "node:path";
import { chromium, firefox, webkit } from "playwright-core";

const [engine = "chromium", source = "leaves.html", evidence] =
  process.argv.slice(2);
const url = pathToFileURL(resolve(source));
const load = async (p) =>
  JSON.parse(await readFile(new URL(p, import.meta.url), "utf8"));
const languages = await load("../locales/languages.json");
const articles = await load("article.json");
const field = await load("field.json");
const browser = await { chromium, firefox, webkit }[engine].launch({
  executablePath:
    engine === "chromium"
      ? process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      : undefined,
});
const topics = ["tip", "edge", "veins"];
const problems = [];
const checks = [];
if (evidence) await mkdir(evidence, { recursive: true });
try {
  const before = Date.now();
  const context = await browser.newContext({ reducedMotion: "reduce" });
  for (const [i, { code, dir }] of languages.entries()) {
    // Each plate gets a fresh tab. A single synthetic run would make
    // hundreds of History API calls before a person could read one caption.
    for (const leaf of ["A", "B", "C"]) {
      const page = await context.newPage();
      page.on("pageerror", (e) => problems.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") problems.push(m.text().slice(0, 180));
      });
      await page.route(/^https?:/, (r) => {
        problems.push(r.request().url());
        return r.abort();
      });
      await page.addInitScript(() => {
        window.print = () => (window.didPrint = true);
      });
      const elm = (id) => page.locator("#" + id);
      const second = languages[(i + 1) % languages.length].code;
      const width = [320, 1280, 390, 760, 995, 1366][i % 6];
      await page.emulateMedia({
        media: "screen",
        colorScheme: i % 2 ? "dark" : "light",
      });
      await page.setViewportSize({ width, height: 744 });
      await page.goto(url + "?lang=" + code + "&leaf=" + leaf + "#edge");
      await elm("compare").click();
      await elm("partner").click();
      const chooser = page.locator("#second-menu input");
      await chooser.waitFor();
      await chooser.fill(second);
      assert.equal(
        await page.locator("#second-menu [data-language]:visible").count(),
        1,
      );
      await chooser.press("Enter");
      assert.ok(
        await elm("partner").evaluate((el) => el === document.activeElement),
      );
      await elm("tab-veins").click();
      await page.waitForFunction(
        () => document.documentElement.dataset.topic === "veins",
      );
      await page.reload();
      assert.equal(await elm("partner-name").getAttribute("lang"), second);
      assert.equal(
        await elm("paired-heading").textContent(),
        articles[second][5],
      );
      assert.equal(await elm("pair").getAttribute("lang"), second);
      assert.equal(await page.locator("html").getAttribute("dir"), dir);
      await elm("swap").click();
      await page.waitForFunction(
        (lang) => document.documentElement.lang === lang,
        second,
      );
      assert.equal(await elm("partner-name").getAttribute("lang"), code);
      assert.equal(await elm("heading").textContent(), articles[second][5]);
      assert.equal(
        await elm("paired-text").textContent(),
        leaf === "A" ? articles[code][6] : field[code][leaf][2],
      );
      await elm("summary").click();
      await page.locator("#menu input").fill(code);
      await page.locator("#menu input").press("Enter");
      await page.waitForFunction(
        (lang) => document.documentElement.lang === lang,
        code,
      );
      assert.equal(await elm("partner-name").getAttribute("lang"), second);
      await elm("print").click();
      assert.ok(await page.evaluate(() => window.didPrint));
      // Each edition starts in its own tab. Use native controls and
      // navigation above to verify that the state survives a real reload too.
      const check = async (paper) =>
        page.evaluate(
          ({ code, topics, languages, articles, field, leaf, paper }) => {
            const id = (key) => document.getElementById(key);
            let seen = 0,
              maxHeight = 0,
              longest = "",
              tallest = "A",
              countLinks = 0;
            const list = [
              ...document.querySelectorAll("#menu [data-language]"),
            ];
            const partners = [
              ...document.querySelectorAll("#second-menu [data-language]"),
            ];
            function verify(value, what, other) {
              if (!value)
                throw new Error([what, code, other, location.hash].join(" "));
            }

            const copy = (lang, part) =>
              leaf === "A"
                ? articles[lang][part * 2 + 2]
                : field[lang][leaf][part];
            for (const [i, key] of (paper ? ["veins"] : topics).entries()) {
              if (!paper) {
                history.replaceState(null, "", "#" + key);
                window.dispatchEvent(new Event("hashchange"));
              }
              for (const { code: other, dir } of languages) {
                if (other === code) continue;
                partners.find((el) => el.dataset.language === other).click();
                const root = document.documentElement;
                verify(
                  root.scrollWidth <= innerWidth + 1,
                  "horizontal overflow",
                  other,
                );
                verify(
                  root.dataset.leaf === leaf &&
                    id("selected").getAttribute("href") === "#sample-" + leaf &&
                    id("close-up").getAttribute("href") === "#sample-" + leaf,
                  "plate",
                  other,
                );
                if (paper) {
                  const cells = [...id("sheet").querySelectorAll("section")];
                  verify(cells.length === 6, "parallel rows", other);
                  for (const [i, cell] of cells.entries()) {
                    const edition = i % 2 ? other : code;
                    const offset = Math.floor(i / 2) * 2;
                    verify(
                      cell.lang === edition &&
                        cell.querySelector("h3").textContent ===
                          articles[edition][offset + 1] &&
                        cell.querySelector("p").textContent ===
                          copy(edition, offset / 2),
                      "print copy",
                      other,
                    );
                  }
                  const h =
                    id("field-notes").getBoundingClientRect().bottom + scrollY;
                  if (h > maxHeight) {
                    maxHeight = h;
                    longest = other;
                    tallest = leaf;
                  }
                  continue;
                }
                verify(
                  new URL(location.href).searchParams.get("with") === other,
                  "edition URL",
                  other,
                );
                verify(
                  id("heading").textContent === articles[code][i * 2 + 1] &&
                    id("text").textContent === copy(code, i),
                  "primary copy",
                  other,
                );
                verify(
                  id("pair").dir === dir &&
                    id("paired-heading").textContent ===
                      articles[other][i * 2 + 1] &&
                    id("paired-text").textContent === copy(other, i),
                  "secondary copy",
                  other,
                );
                verify(
                  root.dataset.topic === key &&
                    id("pin-" + key).getAttribute("aria-current") === "step",
                  "figure",
                  other,
                );
                for (const link of list) {
                  const next = link.dataset.language;
                  const address = new URL(link.href);
                  verify(
                    address.hash === "#" + key &&
                      (address.searchParams.get("leaf") ?? "A") === leaf &&
                      address.searchParams.get("lang") === next &&
                      address.searchParams.get("with") ===
                        (next === other ? code : other),
                    "link",
                    other,
                  );
                  countLinks++;
                }
                for (const alternative of partners) {
                  const address = new URL(alternative.href);
                  verify(
                    address.hash === "#" + key &&
                      (address.searchParams.get("leaf") ?? "A") === leaf &&
                      address.searchParams.get("lang") === code &&
                      address.searchParams.get("with") ===
                        alternative.dataset.language &&
                      alternative.hasAttribute("aria-current") ===
                        (other === alternative.dataset.language),
                    "second language link",
                    other,
                  );
                  countLinks++;
                }
                seen++;
              }
            }
            return { seen, maxHeight, longest, countLinks, tallest };
          },
          { code, topics, languages, articles, field, leaf, paper },
        );
      const stats = await check(false);
      assert.equal(stats.seen, (languages.length - 1) * 3);
      assert.equal(stats.countLinks, stats.seen * (languages.length * 2 - 1));
      await page.setViewportSize({ width: 680, height: 1009 });
      await page.emulateMedia({ media: "print" });
      const { maxHeight, longest, tallest } = await check(true);
      checks.push({ code, width, ...stats, maxHeight, longest, tallest });
      if (evidence && engine === "chromium") {
        await page
          .locator('#second-menu [data-language="' + longest + '"]')
          .evaluate((el) => el.click());
        await page.pdf({
          path: join(evidence, code + "-" + leaf + ".pdf"),
          printBackground: true,
          preferCSSPageSize: true,
          tagged: true,
        });
      }
      await page.close();
      console.log(
        code,
        leaf,
        width,
        stats.seen,
        stats.countLinks,
        Math.round(maxHeight),
        longest,
      );
    }
  }
  assert.deepEqual(problems, []);
  const sum = (field) => checks.reduce((n, s) => n + s[field], 0);
  const result = {
    engine,
    version: browser.version(),
    editions: languages.length,
    plates: checks.length,
    states: sum("seen"),
    links: sum("countLinks"),
    height: Math.ceil(Math.max(...checks.map((s) => s.maxHeight))),
    seconds: (Date.now() - before) / 1000,
  };
  console.log(JSON.stringify(result));
  if (evidence)
    await writeFile(
      join(evidence, engine + ".json"),
      JSON.stringify({ ...result, checks }, null, 2) + "\n",
    );
} finally {
  await browser.close();
}
