const root = document.documentElement;
const item = (key) => document.getElementById(key);
const sections = ["tip", "edge", "veins"];
const params = new URLSearchParams(location.search);
const locale = params.get("lang");
const { code, dir, name, search, article } =
  locales.find((l) => l.code === locale) ??
  locales.find((l) => l.code === "zh-CN");
root.lang = code;
root.dir = dir;
const languages = new Map(locales.map((entry) => [entry.code, entry]));
const partner = item("partner");
let other = languages.get(params.get("with"));
if (other?.code === code) other = undefined;
const labels = document.querySelectorAll("[data-language]");
for (const label of labels) {
  if (label.dataset.language === code)
    label.setAttribute("aria-current", "true");
}
const [compare, secondLanguage, swap, printLabel, notes] =
  languages.get(code).labels;
item("compare-label").textContent = compare;
item("print-label").textContent = printLabel;
item("field-notes").querySelector("h2").textContent = notes;
item("swap").setAttribute("aria-label", swap);
item("swap").title = swap;
const secondPicker = item("second-picker");
const secondMenu = item("second-menu");
let chosen = other?.code ?? (code === "en" ? "zh-CN" : "en");
const choices = new Map();

function prepareSecondMenu() {
  secondPicker.lang = code;
  secondPicker.dir = dir;
  secondMenu.setAttribute("aria-label", secondLanguage);
  for (const language of locales) {
    if (language.code === code) continue;
    const link = document.createElement("a");
    link.textContent = language.name;
    link.dataset.language = link.lang = language.code;
    link.dir = language.dir;
    link.href = address(code, language.code);
    if (language.code === chosen) link.setAttribute("aria-current", "true");
    choices.set(language.code, link);
    secondMenu.append(link);
  }
  initializeLanguagePicker(...search, secondPicker);
  secondMenu.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (
      !link ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.shiftKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    choices.get(chosen).removeAttribute("aria-current");
    chosen = link.dataset.language;
    link.setAttribute("aria-current", "true");
    comparison(true);
    if (secondPicker.open) {
      secondPicker.open = false;
      partner.focus({ preventScroll: true });
    }
  });
  secondPicker.addEventListener("toggle", () => {
    if (!secondPicker.open) return;
    secondMenu.scrollIntoView({ block: "nearest" });
    secondMenu.querySelector("input").focus({ preventScroll: true });
  });
}
function address(language, alongside) {
  const query = new URLSearchParams({ lang: language });
  if (alongside) query.set("with", alongside);
  return "?" + query.toString() + location.hash;
}
function refreshLinks() {
  for (const anchor of labels) {
    const next = anchor.dataset.language;
    // Picking the comparison language swaps the columns.
    anchor.href = address(next, next === other?.code ? code : other?.code);
  }
  if (other) item("swap").href = address(other.code, code);
}
function comparison(enabled) {
  other = enabled ? languages.get(chosen) : undefined;
  history.replaceState(null, "", address(code, other?.code));
  render();
}
item("compare").addEventListener("click", () => comparison(!other));
item("print").addEventListener("click", () => window.print());
item("brand").textContent = article[0];
item("language").textContent = name;
item("language").dir = dir;
item("menu").setAttribute("aria-label", search[0]);
item("summary").setAttribute("aria-label", name + " — " + search[0]);
item("hint").textContent = article.at(-1);
const digest = new Intl.NumberFormat(code, { minimumIntegerDigits: 2 });
const ordinal = (i) => digest.format(i + 1);
for (const [i, key] of sections.entries()) {
  const label = article[1 + i * 2];
  const a = item("tab-" + key);
  a.querySelector("span").textContent = label;
  a.querySelector("b").textContent = ordinal(i);
  const pin = item("pin-" + key);
  pin.setAttribute("aria-label", label);
  pin.textContent = ordinal(i);
}
function paper() {
  const sheet = item("sheet");
  sheet.replaceChildren();
  for (const [i] of sections.entries()) {
    const row = document.createElement("div");
    const num = document.createElement("b");
    num.textContent = ordinal(i);
    row.append(num);
    for (const edition of other
      ? [languages.get(code), other]
      : [languages.get(code)]) {
      const cell = document.createElement("section");
      cell.lang = edition.code;
      cell.dir = edition.dir;
      const topic = document.createElement("h3");
      const description = document.createElement("p");
      topic.textContent = edition.article[1 + i * 2];
      description.textContent = edition.article[2 + i * 2];
      cell.append(topic, description);
      row.append(cell);
    }
    sheet.append(row);
  }
}
function render() {
  const selected = location.hash.slice(1);
  const index = Math.max(0, sections.indexOf(selected));
  root.dataset.topic = sections[index];
  root.toggleAttribute("data-parallel", Boolean(other));
  item("compare").setAttribute("aria-pressed", String(Boolean(other)));
  item("other-language").hidden = item("pair").hidden = !other;
  item("title-alt").hidden = !other;
  if (other) {
    item("title-alt").textContent = other.article[0];
    item("title-alt").lang = other.code;
    item("title-alt").dir = other.dir;
    item("pair").lang = other.code;
    if (!choices.size) prepareSecondMenu();
    item("pair").dir = other.dir;
    item("partner-name").textContent = other.name;
    item("partner-name").lang = other.code;
    item("partner-name").dir = other.dir;
    partner.setAttribute("aria-label", secondLanguage + " " + other.name);
    item("paired-heading").textContent = other.article[1 + index * 2];
    item("paired-text").textContent = other.article[2 + index * 2];
  }
  refreshLinks();
  paper();
  item("heading").textContent = article[1 + index * 2];
  item("text").textContent = article[2 + index * 2];
  item("number").textContent =
    ordinal(index) + " / " + ordinal(sections.length - 1);
  document.title = article[1 + index * 2] + " — " + article[0];
  for (const [i, key] of sections.entries()) {
    for (const prefix of ["tab-", "pin-"]) {
      const a = item(prefix + key);
      if (index === i) a.setAttribute("aria-current", "step");
      else a.removeAttribute("aria-current");
    }
  }
}
item("credits").addEventListener("toggle", (event) => {
  item("license").hidden = !event.currentTarget.open;
});
render();
window.addEventListener("hashchange", render);
initializeLanguagePicker(...search);
