const messages = JSON.parse(
  document.getElementById("website-messages")?.textContent ?? "{}",
);

export function t(message, values = {}) {
  const translated = messages[message] ?? message;
  return translated.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g, (match, key) =>
    Object.hasOwn(values, key) ? String(values[key]) : match,
  );
}

function searchKey(value) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .replace(/[\s_-]+/g, " ");
}

function languageIndex(links, language) {
  const names = Intl.DisplayNames
    ? [...new Set([language, "en"])].map(
        (locale) => new Intl.DisplayNames(locale, { type: "language" }),
      )
    : [];
  return links.map((link) => {
    const code = link.dataset.language;
    const native = link.textContent.replace(/ · English$/, "");
    const terms = [code, native, ...names.map((display) => display.of(code))];
    return { code: searchKey(code), text: searchKey(terms.join(" ")) };
  });
}

export function initializeLanguagePicker(label, noMatches) {
  const picker = document.querySelector(".language-picker");
  if (!picker) return;
  const summary = picker.querySelector("summary");
  const nav = picker.querySelector("nav");
  const links = Array.from(nav.querySelectorAll("[data-language]"));
  const current = nav.querySelector('[aria-current="true"]');
  const search = document.createElement("input");
  search.lang = current.lang;
  search.dir = current.dir;
  summary.lang = current.lang;
  search.type = "search";
  search.placeholder = label;
  search.setAttribute("aria-label", label);
  search.autocomplete = "off";
  search.spellcheck = false;
  const status = document.createElement("output");
  status.lang = current.lang;
  status.setAttribute("aria-atomic", "true");
  const options = document.createElement("div");
  options.className = "language-options";
  options.append(...links);
  nav.append(search, status, options);
  nav.classList.add("searchable");

  // Preparing every translated name can wait until a reader actually searches.
  let index;
  let matches = links;
  function filter() {
    const query = searchKey(search.value);
    if (query) index ??= languageIndex(links, current.lang);
    const code = query && index.some((item) => item.code === query);
    const words = query.split(" ");
    matches = links.filter((link, i) => {
      const show =
        !query ||
        (code
          ? index[i].code === query
          : words.every((word) => index[i].text.includes(word)));
      link.hidden = !show;
      return show;
    });
    options.scrollTop = 0;
    status.dir = matches.length ? "ltr" : "auto";
    status.textContent = matches.length
      ? matches.length + " / " + links.length
      : noMatches;
    status.classList.toggle("empty", !matches.length);
  }

  // Set real link targets for middle clicks and the Copy link address menu.
  function syncFragment() {
    for (const link of links) link.hash = location.hash;
  }
  if (location.hash) syncFragment();
  window.addEventListener("hashchange", syncFragment);
  search.addEventListener("input", filter);
  filter();
  picker.addEventListener("toggle", () => {
    if (!picker.open) {
      search.value = "";
      filter();
    }
  });

  function closeOutside(event) {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  }
  document.addEventListener("click", closeOutside);
  document.addEventListener("focusin", closeOutside);
  picker.addEventListener("keydown", (event) => {
    if (
      !picker.open ||
      event.isComposing ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;

    const { key, target } = event;
    if (key === "Escape") {
      event.preventDefault();
      if (search.value) {
        search.value = "";
        filter();
        search.focus();
      } else {
        picker.open = false;
        summary.focus();
      }
      return;
    }
    if (target === search && key === "Enter" && matches.length === 1) {
      event.preventDefault();
      matches[0].click();
      return;
    }
    if (!matches.length) return;
    const i = matches.indexOf(target);
    let next;
    if (i === -1) {
      if (key === "ArrowDown") next = matches[0];
      if (key === "ArrowUp") next = matches.at(-1);
    } else {
      if (key === "Home") next = matches[0];
      if (key === "End") next = matches.at(-1);
      if (key === "ArrowUp") next = matches[i - 2] ?? search;
      if (key === "ArrowDown") next = matches[i + 2] ?? matches.at(-1);
      if (key === "ArrowLeft" || key === "ArrowRight") {
        const rtl = getComputedStyle(options).direction === "rtl";
        const step = (key === "ArrowLeft") === rtl ? 1 : -1;
        next = matches[i + step];
      }
    }
    if (next) {
      event.preventDefault();
      next.focus();
    }
  });
}
