import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { plate, anchors, diagrams, definitions, tray } from "./plate.mjs";
const read = async (p) =>
  (await readFile(new URL(p, import.meta.url), "utf8"))
    .replaceAll("\r\n", "\n")
    .trimEnd();
const json = async (p) => JSON.parse(await read(p));
const site = "../";
const languages = await json(site + "locales/languages.json");
const labels = await json("controls.json");
const field = await json("field.json");
const words = Object.keys(field.en).filter((k) => !["B", "C"].includes(k));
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
      ![field[code].B, field[code].C].every(
        (series) => series.length === 3 && series.every(Boolean),
      ) ||
      !words.every(
        (k) => typeof field[code][k] === "string" && field[code][k].trim(),
      ) ||
      !search.every(Boolean)
    )
      throw Error(code);
    return {
      code,
      name,
      dir,
      article: articles[code],
      labels: labels[code],
      field: field[code],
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
const css = [
  component,
  await read("paper.css"),
  await read("studio.css"),
  anchors,
].join("\n");
const practice = (await read("practice.mjs")).replace(
  "export const Practice",
  "const Practice",
);
const script =
  "(()=>{\n" +
  pick +
  "\nconst locales=" +
  JSON.stringify(locales).replaceAll("<", "\\u003c") +
  ";\n" +
  "const diagrams=" +
  JSON.stringify(diagrams) +
  ";\n" +
  practice +
  "\n" +
  (await read("lens.js")) +
  "\n" +
  (await read("lesson.js")) +
  "\n" +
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
<html lang="zh-CN" dir="ltr" data-topic="tip" data-leaf="A">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="robots" content="noindex,nofollow">
<meta name="color-scheme" content="light dark"><title>${first[0]}</title>
<style>${css}</style>
</head>
<body>
${definitions}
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
 <span id="sheet-plate"></span>
 <div class="select">
 <button id="palette" type="button">
   <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
    <circle cx="12" cy="12" r="9.5"/><path d="M12 2.5a9.5 9.5 0 0 1 0 19z" fill="currentColor"/>
   </svg>
 </button>
 <button id="mode" type="button" class="action">
   <svg width="20" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path id="mode-icon" d="M4 12l5 5L20 6"/>
   </svg>
   <span id="mode-label"></span>
 </button>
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
<main id="book">
 <div class="board">
  <figure>${plate}
   <button id="move-glass" type="button"></button>${flags}
  </figure>
  <div class="bench">
   ${tray}
   <div class="zoom" dir="ltr">
    <button id="less" type="button">
     <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 12h14"/></svg>
    </button>
    <button id="center" type="button">
     <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/></svg>
    </button>
    <button id="more" type="button">
     <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 12h14M12 5v14"/></svg>
    </button>
   </div>
  </div>
 </div>
 <article id="caption" aria-labelledby="heading">
  <div class="position"><span id="number" dir="ltr">01 / 03</span><i></i></div>
  <h2 id="heading" tabindex="-1">${first[1]}</h2>
  <p id="text" aria-live="polite">${first[2]}</p>
  <section id="pair" aria-labelledby="paired-heading" hidden>
   <h3 id="paired-heading"></h3>
   <p id="paired-text" aria-live="polite"></p>
  </section>
  <nav class="choices" aria-labelledby="brand">${nav}</nav>
  <div class="desk" id="desk">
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
<main id="practice" hidden>
 <div id="desk-top">
  <div class="position" id="progress"><span id="place" dir="ltr"></span><div id="track" aria-hidden="true"></div></div>
  <form id="set-form">
   <label for="set-no" id="set-label"></label>
   <input id="set-no" type="number" min="1" step="1" required inputmode="numeric" dir="ltr">
   <span id="set-range" aria-hidden="true" dir="ltr"></span>
   <button type="submit" id="go"></button>
  </form>
 </div>
 <div id="match">
  <div id="study">
   <div class="scope" id="window"></div>
   <div id="solution"></div>
  </div>
  <div id="exercise">
   <div id="prompt" tabindex="-1" role="group"></div>
   <div id="options" dir="ltr" role="group" aria-labelledby="question"></div>
   <div id="reason" hidden></div>
  </div>
 </div>
 <div id="recap" hidden></div>
 <div id="lesson-tools"></div>
 <div id="worksheet"></div>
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
  <p>Language picker from the REA website. This standalone example uses original text and three botanical drawings. The search labels come from the localized pages.</p>
  <pre>${license}</pre>
 </div></div>
</footer>
<script>${script}</script>
</body>
</html>\n`;
await writeFile(process.argv[2] ?? "leaves.html", page, "utf8");
console.log(locales.length, topics.length, Buffer.byteLength(page), sha(page));
