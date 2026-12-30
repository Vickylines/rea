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
const primary = languages.get(code);
const ui = primary.field;
let plant =
  Object.keys(diagrams).find((value) => value === params.get("leaf")) ?? "A";
let magnifier = params.get("glass") ?? "";
let lesson = Practice.read(params);
let training = !!lesson && !params.has("book");
let appearance = ["dark", "light"].find(
  (value) => value === params.get("theme"),
);
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
function palette() {
  const dark = appearance ? appearance === "dark" : prefersDark.matches;
  root.dataset.palette = dark ? "dark" : "light";
  item("palette").setAttribute("aria-pressed", String(dark));
}
palette();
item("palette").title = ui.theme;
item("palette").setAttribute("aria-label", ui.theme);
prefersDark.addEventListener("change", palette);
item("palette").addEventListener("click", () => {
  appearance = root.dataset.palette === "dark" ? "light" : "dark";
  palette();
  save();
  refreshLinks();
});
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
function positionQuery() {
  const query = new URLSearchParams();
  if (plant !== "A") query.set("leaf", plant);
  if (magnifier) query.set("glass", magnifier);
  if (appearance) query.set("theme", appearance);
  Practice.write(query, lesson);
  if (lesson && !training) query.set("book", "1");
  const locationPart = query.toString();
  return locationPart ? "&" + locationPart : "";
}
function address(
  language,
  alongside,
  hash = location.hash,
  position = positionQuery(),
) {
  return (
    "?lang=" +
    language +
    (alongside ? "&with=" + alongside : "") +
    position +
    hash
  );
}
function save(hash) {
  const target = address(code, other?.code, hash);
  if (target !== location.search + location.hash)
    history.replaceState(null, "", target);
}
function refreshLinks() {
  const q = positionQuery(),
    hash = location.hash;
  for (const anchor of labels) {
    const next = anchor.dataset.language;
    // Picking the comparison language swaps the columns.
    anchor.href = address(
      next,
      next === other?.code ? code : other?.code,
      hash,
      q,
    );
  }
  for (const [value, entry] of choices)
    entry.href = address(code, value, hash, q);
  if (other) item("swap").href = address(other.code, code);
}
function comparison(enabled) {
  other = enabled ? languages.get(chosen) : undefined;
  save();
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
function explain(lang, leaf, index) {
  return leaf === "A" ? lang.article[2 + index * 2] : lang.field[leaf][index];
}
const glass = createLens(
  item,
  ui,
  (letter) => {
    plant = letter;
    magnifier = "";
    save();
    render();
  },
  (position) => {
    if (position === magnifier) return;
    magnifier = position;
    save();
    refreshLinks();
  },
);
function openBook(q) {
  plant = q.leaf;
  magnifier = "";
  training = false;
  save("#" + sections[q.topic]);
  render();
  item("heading").focus({ preventScroll: true });
  item("book").scrollIntoView({ block: "nearest" });
}
function update(session) {
  const entering = !training;
  lesson = session;
  training = true;
  save();
  if (entering) render(true);
  else {
    refreshLinks();
    showLesson(true);
  }
}
function showLesson(focus) {
  document.title = ui.practice + " " + lesson.number + " — " + article[0];
  exercise.render(lesson, other, focus);
}
const exercise = createLesson({
  id: item,
  primary,
  ordinal,
  explain,
  update,
  openBook,
});
item("mode").addEventListener("click", () => {
  if (training) {
    training = false;
    save();
    render();
    item("heading").focus({ preventScroll: true });
    item("book").scrollIntoView({ block: "nearest" });
  } else update(lesson ?? Practice.begin(752));
});
for (const [i, key] of sections.entries()) {
  const label = article[1 + i * 2];
  const a = item("tab-" + key);
  a.querySelector("span").textContent = label;
  a.querySelector("b").textContent = ordinal(i);
  const pin = item("pin-" + key);
  pin.setAttribute("aria-label", label);
  pin.textContent = ordinal(i);
  for (const target of [a, pin])
    target.addEventListener("click", () => {
      if (root.dataset.topic === key) glass.reset();
    });
}
let lastSheet;
function paper() {
  const key = plant + ":" + other?.code;
  if (key === lastSheet) return;
  lastSheet = key;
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
      description.textContent = explain(edition, plant, i);
      cell.append(topic, description);
      row.append(cell);
    }
    sheet.append(row);
  }
}
function render(focus = false) {
  root.dataset.leaf = plant;
  item("sheet-plate").textContent = ui.leaf + " " + plant;
  root.toggleAttribute("data-practice", training);
  item("practice").hidden = !training;
  item("book").hidden = training;
  const slot = training ? item("lesson-tools") : item("caption");
  if (item("desk").parentNode !== slot) slot.append(item("desk"));
  item("mode-label").textContent = training
    ? ui.manual
    : lesson
      ? ui.resume
      : ui.practice;
  item("mode-icon").setAttribute(
    "d",
    training
      ? "M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1ZM12 6v14"
      : "M5 3h14v18H5zM8 12l3 3 5-6",
  );
  item("print-label").textContent = training ? ui.print : printLabel;
  item("print").title = item("print-label").textContent;
  const selected = location.hash.slice(1);
  const index = Math.max(0, sections.indexOf(selected));
  root.dataset.topic = sections[index];
  magnifier = glass.select(plant, index, magnifier);
  root.toggleAttribute("data-parallel", Boolean(other));
  item("compare").setAttribute(
    "aria-controls",
    training ? "match recap" : "pair",
  );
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
    item("paired-text").textContent = explain(other, plant, index);
  }
  refreshLinks();
  if (training) {
    showLesson(focus);
    return;
  }
  paper();
  item("heading").textContent = article[1 + index * 2];
  item("text").textContent = explain(primary, plant, index);
  item("number").textContent =
    ordinal(index) + " / " + ordinal(sections.length - 1);
  document.title = plant + " " + article[1 + index * 2] + " — " + article[0];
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
window.addEventListener("hashchange", () => {
  magnifier = new URLSearchParams(location.search).get("glass") ?? "";
  render();
  save();
});
initializeLanguagePicker(...search);
