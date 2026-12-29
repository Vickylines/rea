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

// Capture a reading position only on request. A visible selection wins,
// otherwise use the line at one quarter of the viewport, capped at 180px.
// Each edition has the same passage IDs, including English fallbacks.
function readingFragment() {
  const selection = window.getSelection();
  if (selection && !selection.isCollapsed) {
    const origin = selection.getRangeAt(0).startContainer;
    const element =
      origin.nodeType === Node.ELEMENT_NODE ? origin : origin.parentElement;
    const passage = element?.closest("[data-passage]");
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (passage && rect.bottom > 0 && rect.top < innerHeight) return passage.id;
  }
  const line = Math.min(180, innerHeight / 4);
  let distance = Infinity;
  let closest = location.hash;
  for (const passage of document.querySelectorAll("main [data-passage]")) {
    // A closed details can still report the old rectangles of its body.
    // Only the summary and descendants of expanded panels are visible.
    const container = passage.matches("summary")
      ? passage.parentElement.parentElement
      : passage.parentElement;
    if (
      container.closest('details:not([open]), [hidden], [aria-hidden="true"]')
    )
      continue;
    const rect = passage.getBoundingClientRect();
    if (!rect.height || rect.bottom <= 0 || rect.top >= innerHeight) continue;
    if (
      passage.matches(":target") &&
      (Math.abs(line - rect.top) <= 1 ||
        innerHeight + scrollY >= document.documentElement.scrollHeight - 1)
    )
      return passage.id;
    const gap = Math.max(0, rect.top - line, line - rect.bottom);
    if (gap <= distance) {
      distance = gap;
      closest = passage.id;
    }
  }
  return closest;
}

function readingButton(current, nav, label) {
  const top = document.querySelector("a.back-to-top");
  if (!top || !document.querySelector("main [data-passage]")) return;
  const controls = document.createElement("div");
  controls.className = "reading-tools";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "passage-language";
  button.lang = current.lang;
  button.dir = "ltr";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("aria-hidden", "true");
  const globe = document.createElementNS(svg.namespaceURI, "path");
  globe.setAttribute("fill", "none");
  globe.setAttribute("stroke", "currentColor");
  globe.setAttribute("stroke-width", "1.65");
  globe.setAttribute(
    "d",
    "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M2 12h20M12 2C6 7 6 17 12 22C18 17 18 7 12 2Z",
  );
  svg.append(globe);
  button.append(svg, current.dataset.language);
  button.title = label;
  button.setAttribute("aria-label", label + " " + current.dataset.language);
  nav.id = "language-menu";
  button.setAttribute("aria-controls", nav.id);
  button.setAttribute("aria-expanded", "false");
  top.before(controls);
  controls.append(button, top);
  return button;
}

export function initializeLanguagePicker(
  label,
  noMatches,
  picker = document.querySelector(".language-picker"),
) {
  if (!picker) return;
  const summary = picker.querySelector("summary");
  const nav = picker.querySelector("nav");
  const links = Array.from(nav.querySelectorAll("[data-language]"));
  const current = nav.querySelector('[aria-current="true"]');
  const search = document.createElement("input");
  const language = picker.lang || current.lang;
  search.lang = summary.lang = language;
  search.dir = picker.dir || current.dir;
  search.type = "search";
  search.placeholder = label;
  search.setAttribute("aria-label", label);
  search.autocomplete = "off";
  search.spellcheck = false;
  const status = document.createElement("output");
  status.lang = language;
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
    if (query) index ??= languageIndex(links, language);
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
  const reading = readingButton(current, nav, label);
  const atPassage = () => reading?.getAttribute("aria-expanded") === "true";
  function syncFragment(fragment = location.hash) {
    for (const link of links) link.hash = fragment;
  }
  function resetPassage() {
    if (!atPassage()) return;
    reading.setAttribute("aria-expanded", "false");
    picker.classList.remove("at-passage");
    document
      .querySelector("[data-passage].reading-here")
      ?.classList.remove("reading-here");
    syncFragment();
  }
  function closeMenu() {
    const source = atPassage() ? reading : summary;
    picker.open = false;
    resetPassage();
    source.focus({ preventScroll: true });
  }
  if (reading) {
    let selected;
    reading.addEventListener("pointerdown", () => {
      // Focusing the button can clear a text selection before click.
      selected = window.getSelection()?.isCollapsed
        ? undefined
        : readingFragment();
    });
    reading.addEventListener("pointercancel", () => {
      selected = undefined;
    });
    reading.addEventListener("click", (event) => {
      if (picker.open && atPassage()) return closeMenu();
      const address = (event.detail && selected) || readingFragment();
      document.getElementById(address)?.classList.add("reading-here");
      syncFragment(address);
      selected = undefined;
      reading.setAttribute("aria-expanded", "true");
      picker.classList.add("at-passage");
      picker.open = true;
      search.focus({ preventScroll: true });
    });
    summary.addEventListener("click", resetPassage);
    const top = document.querySelector("a.back-to-top");
    new MutationObserver(() => {
      if (atPassage() && top.hidden) {
        picker.open = false;
        resetPassage();
      }
    }).observe(top, { attributes: true, attributeFilter: ["hidden"] });
    nav.addEventListener("click", (event) => {
      if (
        atPassage() &&
        event.target.closest("a")?.href === location.href &&
        event.button === 0 &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        !event.altKey
      ) {
        event.preventDefault();
        closeMenu();
      }
    });
  }
  if (location.hash) syncFragment();
  window.addEventListener("hashchange", () => {
    picker.open = false;
    resetPassage();
    syncFragment();
  });
  search.addEventListener("input", filter);
  filter();
  picker.addEventListener("toggle", () => {
    if (!picker.open) {
      resetPassage();
      search.value = "";
      filter();
    }
  });

  function closeOutside(event) {
    if (
      picker.open &&
      !picker.contains(event.target) &&
      !reading?.contains(event.target)
    ) {
      picker.open = false;
      resetPassage();
    }
  }
  document.addEventListener("click", closeOutside);
  document.addEventListener("focusin", closeOutside);
  picker.addEventListener("keydown", (event) => {
    if (
      !picker.open ||
      event.isComposing ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey
    )
      return;
    if (
      atPassage() &&
      event.key === "Tab" &&
      ((event.shiftKey && event.target === search) ||
        (!event.shiftKey && event.target === (matches.at(-1) ?? search)))
    ) {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (event.shiftKey) return;

    const { key, target } = event;
    if (key === "Escape") {
      event.preventDefault();
      if (search.value) {
        search.value = "";
        filter();
        search.focus();
      } else {
        closeMenu();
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
