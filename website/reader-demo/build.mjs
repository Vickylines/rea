import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { plate, anchors } from "./plate.mjs";
const read = async (p) =>
  (await readFile(new URL(p, import.meta.url), "utf8"))
    .replaceAll("\r\n", "\n")
    .trimEnd();
const json = async (p) => JSON.parse(await read(p));
const site = "../";
const languages = await json(site + "locales/languages.json");
const labels = await json("controls.json");
const phrases = ["Find a language", "No matching languages"];
async function pickerText(code) {
  if (code === "en") return phrases;
  const page = await read(site + "_site/" + code + "/faq/index.html");
  const [, payload] = page.match(
    /<script id="website-messages" type="application\/json">([^<]+)<\/script>/,
  );
  const messages = JSON.parse(payload);
  return phrases.map((key) => messages[key]);
}
const articles = await json("article.json");
const locales = await Promise.all(
  languages.map(async ({ code, name, dir }) => {
    const search = await pickerText(code);
    if (
      articles[code].length !== 8 ||
      labels[code].length !== 5 ||
      !search.every(Boolean)
    )
      throw Error(code);
    return {
      code,
      name,
      dir,
      article: articles[code],
      labels: labels[code],
      search,
    };
  }),
);
const pick = (await read(site + "public/assets/i18n.js")).replaceAll(
  "export function ",
  "function ",
);
const styles = await read(site + "public/assets/styles.css");
const component = styles
  .slice(
    styles.indexOf(".language-picker {"),
    styles.indexOf(".translation-notice {"),
  )
  .trim();
const css = [component, await read("paper.css"), anchors].join("\n");
const script =
  "(()=>{\n" +
  pick +
  "\nconst locales=" +
  JSON.stringify(locales).replaceAll("<", "\\u003c") +
  ";\n" +
  (await read("reader.js")) +
  "\n})();";
const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const license = esc(await read("../../LICENSE"));
const languagesHTML = locales
  .map(
    (l) =>
      '<a href="?lang=' +
      l.code +
      '" lang="' +
      l.code +
      '" dir="' +
      l.dir +
      '" data-language="' +
      l.code +
      '">' +
      esc(l.name) +
      "</a>",
  )
  .join("");
const topics = ["tip", "edge", "veins"];
const first = articles["zh-CN"];
const flags = topics
  .map(
    (key, i) =>
      '<a id="pin-' +
      key +
      '" class="pin pin-' +
      key +
      '" tabindex="-1" href="#' +
      key +
      '">0' +
      (i + 1) +
      "</a>",
  )
  .join("");
const nav = topics
  .map(
    (key, i) =>
      '<a id="tab-' +
      key +
      '" href="#' +
      key +
      '"><b aria-hidden="true">0' +
      (i + 1) +
      "</b><span>" +
      first[1 + i * 2] +
      "</span></a>",
  )
  .join("");
const sha = (s) => createHash("sha256").update(s).digest("base64");
const policy =
  "default-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'; img-src data:; style-src 'sha256-" +
  sha(css) +
  "'; script-src 'sha256-" +
  sha(script) +
  "'";
const page = `<!doctype html>
<html lang="zh-CN" dir="ltr" data-topic="tip">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="color-scheme" content="light dark"><title>${first[0]}</title>
<style>${css}</style>
</head>
<body>
<header>
 <div class="brand">
  <svg aria-hidden="true" viewBox="0 0 40 44" width="37" height="40" fill="none">
   <path d="M9 33C-1 6 26 11 36 3C36 22 30 40 9 33Z" fill="currentColor"/>
   <path d="M8 36L28 13M19 23L19 15M14 29L23 28" stroke="var(--paper)" stroke-linecap="round" stroke-width="2.3"/>
   <path d="M4 41L10 34" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  </svg>
  <h1 id="brand">${first[0]}</h1>
 </div>
 <p id="title-alt"></p>
 <div class="select">
 <details class="language-picker">
 <summary id="summary">
  <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
   <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12H22M4 6.5Q12 9 20 6.5M4 17.5Q12 15 20 17.5"/>
  </svg>
  <span id="language">简体中文</span>
 </summary>
 <nav id="menu" aria-label="查找语言">${languagesHTML}</nav>
 </details>
 </div>
</header>
<main>
 <figure>${plate}${flags}</figure>
 <article aria-labelledby="heading">
  <div class="position"><span id="number" dir="ltr">01 / 03</span><i></i></div>
  <h2 id="heading">${first[1]}</h2>
  <p id="text" aria-live="polite">${first[2]}</p>
  <section id="pair" aria-labelledby="paired-heading" hidden>
   <h3 id="paired-heading"></h3>
   <p id="paired-text" aria-live="polite"></p>
  </section>
  <nav class="choices" aria-labelledby="brand">${nav}</nav>
  <div class="desk">
   <button id="compare" aria-controls="pair" aria-pressed="false" type="button">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
     <path d="M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1ZM12 6v14"/>
    </svg>
    <span id="compare-label"></span>
   </button>
   <div id="other-language" hidden>
    <details class="language-picker" id="second-picker">
     <summary id="partner"><span id="partner-name"></span></summary>
     <nav id="second-menu"></nav>
    </details>
    <a id="swap">
     <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 7h18l-5-5M21 17H3l5 5"/>
     </svg>
    </a>
   </div>
   <button id="print" type="button">
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6zM17 10.5h1"/>
    </svg>
    <span id="print-label"></span>
   </button>
  </div>
 </article>
 <div id="sheet"></div>
 <section id="field-notes"><h2></h2><i></i><i></i><i></i></section>
</main>
<footer>
 <p class="note">
  <svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
   <path d="M4 8h15l-4-4m5 12H5l4 4"/>
  </svg><span id="hint">${first[7]}</span>
 </p>
 <div class="tool" dir="ltr" lang="en">
   <a href="https://github.com/Vickylines/rea/tree/codex/portfolio-20261226/website/reader-demo" target="_blank" rel="noopener noreferrer">GitHub</a>
   <details id="credits"><summary aria-controls="license">MIT License</summary></details>
 </div>
 <div class="license" id="license" dir="ltr" lang="en" hidden><div>
  <p>Language picker from the REA website. This standalone example uses original text and a botanical drawing. The search labels come from the localized pages.</p>
  <pre>${license}</pre>
 </div></div>
</footer>
<script>${script}</script>
</body>
</html>\n`;
await writeFile(process.argv[2] ?? "leaves.html", page, "utf8");
console.log(locales.length, topics.length, Buffer.byteLength(page), sha(page));
