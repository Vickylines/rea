// A single coordinate system serves the numbered points, the movable loupe
// and the circular study windows. A point on the glass itself stays still.
function createLens(find, ui, change, remember) {
  const drawing = find("drawing"),
    surface = find("move-glass");
  const zoomed = find("close-up"),
    ring = find("ring"),
    whole = find("selected");
  const specimens = [...find("tray").querySelectorAll("button")];
  let plant, topic, x, y, scale, held;
  const label = (node, text) => {
    node.title = text;
    node.setAttribute("aria-label", text);
  };
  label(surface, ui.magnify);
  label(find("more"), ui.zoomIn);
  label(find("less"), ui.zoomOut);
  label(find("center"), ui.reset);
  find("tray").setAttribute("aria-label", ui.leaf);
  for (const choice of specimens) {
    const id = choice.dataset.plant;
    label(choice, ui.leaf + " " + id);
    choice.addEventListener("click", () => change(id));
  }
  function paint() {
    zoomed.setAttribute(
      "transform",
      `translate(93 105) scale(${scale}) translate(${-x} ${-y})`,
    );
    ring.setAttribute("transform", `translate(${x} ${y})`);
    for (const circle of ring.children)
      circle.setAttribute("r", (79 / scale).toFixed(2));
    find("less").disabled = scale <= 1.5;
    find("more").disabled = scale >= 8;
  }
  function reset() {
    [x, y] = diagrams[plant].points[topic];
    scale = diagrams[plant].zoom[topic];
    paint();
  }
  // Tenths of a drawing unit and hundredths of a magnification step make
  // a compact link that is independent of screen size and reading direction.
  function position() {
    const base = diagrams[plant];
    const [a, b] = base.points[topic];
    if (a === x && b === y && scale === base.zoom[topic]) return "";
    return [
      plant + topic,
      Math.round(10 * x),
      Math.round(10 * y),
      Math.round(100 * scale),
    ].join(".");
  }
  const commit = () => remember(position());
  const center = () => {
    reset();
    commit();
  };
  function select(next, index, link) {
    if (next === plant && topic === index && link === position()) return link;
    plant = next;
    topic = index;
    whole.setAttribute("href", "#sample-" + plant);
    zoomed.setAttribute("href", "#sample-" + plant);
    for (const choice of specimens)
      choice.setAttribute(
        "aria-pressed",
        String(choice.dataset.plant === plant),
      );
    const [anchor, ...numbers] = link.split(".");
    const [cx, cy, power] = numbers.map(Number);
    if (
      anchor === plant + topic &&
      numbers.length === 3 &&
      numbers.every((n) => /^\d{1,4}$/.test(n)) &&
      cx <= 6200 &&
      cy <= 6200 &&
      power >= 150 &&
      power <= 800
    ) {
      x = cx / 10;
      y = cy / 10;
      scale = power / 100;
      paint();
    } else reset();
    return position();
  }
  function setScale(by) {
    scale = Math.max(1.5, Math.min(8, Math.round(scale * by * 100) / 100));
    paint();
  }
  const limit = (n) => Math.min(620, Math.max(0, Math.round(10 * n) / 10));
  function move(a, b) {
    x = limit(a);
    y = limit(b);
    paint();
  }
  function aim(event) {
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      drawing.getScreenCTM().inverse(),
    );
    if (Math.hypot(point.x - 93, point.y - 105) > 85) move(point.x, point.y);
  }
  find("center").addEventListener("click", center);
  for (const [key, amount] of [
    ["more", 1.3],
    ["less", 1 / 1.3],
  ]) {
    find(key).addEventListener("click", () => {
      setScale(amount);
      commit();
    });
  }
  // Coalesce a held key or a drag into a single update to the address.
  surface.addEventListener("keyup", commit);
  surface.addEventListener("blur", commit);
  surface.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const step = event.shiftKey ? 1 : 10;
    switch (event.key) {
      case "ArrowUp":
        move(x, y - step);
        break;
      case "ArrowDown":
        move(x, y + step);
        break;
      case "ArrowRight":
        move(x + step, y);
        break;
      case "ArrowLeft":
        move(x - step, y);
        break;
      case "+":
      case "=":
        setScale(1.3);
        break;
      case "-":
        setScale(1 / 1.3);
        break;
      case "Home":
        reset();
        break;
      default:
        return;
    }
    event.preventDefault();
  });
  // Tap on touchscreens so native zoom and scrolling still work. Pens and
  // mice can drag across the entire drawing without losing the pointer.
  surface.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || event.pointerType === "touch")
      return;
    held = event.pointerId;
    surface.setPointerCapture(held);
    aim(event);
  });
  surface.addEventListener("pointermove", (event) => {
    if (event.pointerId === held) aim(event);
  });
  surface.addEventListener("lostpointercapture", () => {
    held = undefined;
    commit();
  });
  surface.addEventListener("click", (event) => {
    if (event.detail === 0) reset();
    else aim(event);
    commit();
  });
  return { select, reset: center };
}
