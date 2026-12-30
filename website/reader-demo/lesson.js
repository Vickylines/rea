function createLesson({ id, primary, ordinal, explain, update, openBook }) {
  const ui = primary.field;
  let state, printed, editions;
  const parts = Object.keys(diagrams);
  const num = id("set-no");
  const el = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  };
  function button(text, fn, cls) {
    const node = el("button", cls, text);
    node.type = "button";
    node.addEventListener("click", fn);
    return node;
  }
  function bilingual(parent, tag, content) {
    for (const lang of editions) {
      const phrase = el(tag, "", content(lang));
      phrase.lang = lang.code;
      phrase.dir = lang.dir;
      parent.append(phrase);
    }
  }
  const ns = "http://www.w3.org/2000/svg";
  function printLeaf(leaf, topic, crop = false, marker = false) {
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(ns, "use");
    use.setAttribute("href", (marker ? "#sample-" : "#ink-") + leaf);
    svg.append(use);
    const [x, y] = diagrams[leaf].points[topic];
    const r = 79 / diagrams[leaf].zoom[topic];
    const area = crop
      ? [x - r, y - r, 2 * r, 2 * r].map((v) => v.toFixed(3)).join(" ")
      : "0 0 620 620";
    svg.setAttribute("viewBox", area);
    if (marker) {
      for (const [width, color] of [
        [17, "#fffced"],
        [9, "#ad3811"],
      ]) {
        const circle = document.createElementNS(ns, "circle");
        for (const [key, value] of Object.entries({
          cx: x,
          cy: y,
          r,
          stroke: color,
          "stroke-width": width,
          fill: "none",
        }))
          circle.setAttribute(key, value);
        svg.append(circle);
      }
    }
    return svg;
  }
  function caption(parent, index, tag = "span") {
    bilingual(parent, tag, (lang) => lang.article[1 + index * 2]);
  }
  function worksheet() {
    // The class receives the original nine questions, even during a retry.
    const key = state.number + ":" + editions.map((l) => l.code).join("/");
    if (key === printed) return;
    const sheet = id("worksheet");
    function heading(field) {
      const top = el("div", "exam-head");
      const title = el("div");
      bilingual(title, "span", (lang) => lang.field[field]);
      top.append(title, el("b", "", ui.set + " " + state.number));
      return top;
    }
    const strip = el("div", "references");
    for (const leaf of parts) {
      const block = el("div");
      block.append(el("b", "", leaf), printLeaf(leaf, 0));
      strip.append(block);
    }
    const instruction = el("div", "instruction");
    bilingual(instruction, "p", (lang) => lang.field.which);
    const grid = el("div", "questions");
    const keyPage = el("div", "key-page");
    keyPage.append(heading("key"));
    for (const [i, { leaf, topic }] of Practice.order(state.number).entries()) {
      const part = el("div", "exam-task");
      const detail = el("div", "exam-detail");
      const desc = el("div");
      caption(desc, topic);
      const labels = el("div", "exam-label");
      labels.append(el("b", "", ordinal(i)), desc, el("i"));
      detail.append(printLeaf(leaf, topic, true));
      part.append(detail, labels);
      grid.append(part);
      const row = el("div", "key-row");
      const name = el("b", "", ordinal(i));
      name.append(el("strong", "", leaf));
      row.append(name, printLeaf(leaf, topic, false, true));
      for (const lang of editions) {
        const copy = el("div");
        copy.lang = lang.code;
        copy.dir = lang.dir;
        copy.append(
          el("b", "", lang.article[1 + 2 * topic]),
          el("p", "", explain(lang, leaf, topic)),
        );
        row.append(copy);
      }
      keyPage.append(row);
    }
    sheet.replaceChildren(
      heading("practice"),
      instruction,
      strip,
      grid,
      keyPage,
    );
    printed = key;
  }
  function progress(questions, index) {
    const track = id("track");
    const total = questions.length;
    id("place").textContent =
      ordinal(Math.min(total - 1, index)) + " / " + ordinal(total - 1);
    if (track.children.length !== total)
      track.replaceChildren(...questions.map(() => el("i")));
    for (const [i, q] of questions.entries()) {
      const current = track.children[i];
      const next = q.answer
        ? q.right
          ? "tick"
          : "miss"
        : i === index
          ? "now"
          : "";
      if (current.className !== next) current.className = next;
    }
  }
  // Keep the original plates in the DOM for the whole session. Only the
  // question and the marks change between choosing and seeing an answer.
  const candidates = parts.map((code) => {
    const option = button("", () => update(Practice.choose(state, code)));
    option.dataset.option = code;
    option.setAttribute("aria-keyshortcuts", code);
    const letter = el("b", "", code);
    const signal = el("strong");
    signal.setAttribute("aria-hidden", "true");
    letter.append(signal);
    option.append(printLeaf(code, 0), letter);
    id("options").append(option);
    return { code, option, signal };
  });
  let detail;
  function describeQuestion(q) {
    const { leaf, topic } = q;
    const prompt = id("prompt");
    const key = [q.id, leaf, topic, editions[1]?.code].join("/");
    if (key === detail) return;
    detail = key;
    for (const { code, option } of candidates)
      option.setAttribute(
        "aria-label",
        ui.leaf + " " + code + " " + explain(primary, code, topic),
      );
    id("window").replaceChildren(printLeaf(leaf, topic, true));
    id("window").setAttribute("role", "img");
    id("window").setAttribute("aria-label", explain(primary, leaf, topic));
    const line = el("div", "part");
    const number = el("b", "", ordinal(Number(q.id) - 1));
    line.append(number);
    caption(line, topic);
    const heading = el("h2", "", ui.which);
    heading.id = "question";
    prompt.replaceChildren(line, heading);
    prompt.setAttribute("aria-labelledby", "question");
    if (editions[1]) {
      const alt = el("p", "alternate", editions[1].field.which);
      alt.lang = editions[1].code;
      alt.dir = editions[1].dir;
      prompt.append(alt);
    }
  }
  function showCard(q, last) {
    const { leaf, topic } = q;
    const answer = id("solution"),
      reason = id("reason");
    describeQuestion(q);
    for (const { code, option, signal } of candidates) {
      option.disabled = state.feedback;
      const found = state.feedback && code === leaf;
      const missed = state.feedback && code === q.answer && !found;
      option.classList.toggle("found", found);
      option.classList.toggle("mistake", missed);
      signal.textContent = found ? "✓" : missed ? "×" : "";
    }
    answer.replaceChildren();
    reason.replaceChildren();
    reason.hidden = !state.feedback;
    if (!state.feedback) return;
    answer.append(printLeaf(leaf, topic, false, true));
    const message = el("div", q.right ? "success" : "retry");
    if (!q.right)
      message.append(el("span", "", ui.choice + " " + q.answer + "  "));
    const verdict = el(
      "strong",
      "",
      (q.right ? ui.right : ui.answer) + " " + leaf,
    );
    message.append(verdict);
    message.id = "verdict";
    const explanation = el("div", "explanation");
    explanation.id = "point";
    bilingual(explanation, "p", (lang) => explain(lang, leaf, topic));
    const forward = button(
      last ? ui.results : ui.next,
      () => update(Practice.next(state)),
      "action",
    );
    forward.id = "next";
    forward.setAttribute("aria-describedby", "verdict point");
    reason.append(message, explanation, forward);
  }
  function summary({ questions, missed, correct }) {
    const recap = id("recap");
    const top = el("div", "recap-top"),
      title = el("h2", "", ui.results);
    title.id = "results";
    title.tabIndex = -1;
    const score = el("span", "", correct + " / " + questions.length);
    score.dir = "ltr";
    title.append(" ", score);
    top.append(title);
    if (missed) {
      const again = button(
        ui.again,
        () => update(Practice.again(state)),
        "action",
      );
      again.id = "again";
      top.append(again);
    }
    const fresh = button(
      ui.fresh,
      () => {
        const step = 1 + Math.floor(Math.random() * (Practice.count - 1));
        update(
          Practice.begin(((state.number - 1 + step) % Practice.count) + 1),
        );
      },
      missed ? "" : "action",
    );
    fresh.id = "fresh";
    top.append(fresh);
    const table = el("table");
    table.setAttribute("aria-labelledby", "results");
    const row = table.createTHead().insertRow();
    for (const value of [ui.practice, ui.choice, ui.answer, ui.manual]) {
      const head = el("th", "", value);
      head.scope = "col";
      row.append(head);
    }
    const body = table.createTBody();
    for (const q of questions) {
      const tr = body.insertRow();
      tr.className = q.right ? "ok" : "wrong";
      const part = el("div", "recap-point");
      const detail = el("div", "mini-detail"),
        name = el("div");
      caption(name, q.topic);
      detail.append(printLeaf(q.leaf, q.topic, true));
      part.append(el("b", "", ordinal(Number(q.id) - 1)), detail, name);
      const topic = el("th");
      topic.scope = "row";
      topic.append(part);
      tr.append(topic);
      tr.insertCell().append(
        el("b", "", q.answer),
        el("span", "", q.right ? "✓" : "×"),
      );
      tr.insertCell().textContent = q.leaf;
      const read = button("", () => openBook(q));
      read.dataset.inspect = q.id;
      read.append(printLeaf(q.leaf, q.topic, false, true));
      const label =
        ui.manual +
        " " +
        ui.leaf +
        " " +
        q.leaf +
        " " +
        primary.article[1 + 2 * q.topic];
      read.title = label;
      read.setAttribute("aria-label", label);
      tr.insertCell().append(read);
    }
    recap.replaceChildren(top, table);
  }
  function render(session, other, focus = false) {
    state = session;
    editions = other ? [primary, other] : [primary];
    num.value = state.number;
    allowStart();
    const info = Practice.describe(state);
    const { questions, current, index } = info;
    id("match").hidden = !current;
    id("recap").hidden = !!current;
    progress(questions, index);
    if (current) showCard(current, index === questions.length - 1);
    else summary(info);
    worksheet();
    if (focus) {
      const target = id(
        !current ? "results" : state.feedback ? "next" : "prompt",
      );
      target.focus({ preventScroll: true });
      if (current && !state.feedback)
        id("match").scrollIntoView({ block: "nearest" });
      else if (current) id("reason").scrollIntoView({ block: "nearest" });
      else target.scrollIntoView({ block: "nearest" });
    }
  }
  num.max = Practice.count;
  num.title = ui.set + " (1–" + Practice.count + ")";
  id("set-range").textContent = "/ " + Practice.count;
  num.addEventListener("input", allowStart);
  function allowStart() {
    const active =
      state.marks.length > 0 &&
      (state.feedback || state.marks.length < state.queue.length);
    id("go").disabled = active && num.valueAsNumber === state.number;
  }
  id("set-label").textContent = ui.set;
  id("go").textContent = ui.go;
  id("set-form").addEventListener("submit", (event) => {
    event.preventDefault();
    update(Practice.begin(num.valueAsNumber));
  });
  id("match").addEventListener("keydown", (event) => {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.repeat ||
      state.feedback
    )
      return;
    const key = event.key.toUpperCase(),
      letter = parts[Number(key) - 1] || key;
    if (parts.includes(letter)) {
      event.preventDefault();
      update(Practice.choose(state, letter));
    }
  });
  return { render };
}
