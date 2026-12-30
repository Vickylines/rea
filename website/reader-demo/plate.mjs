import { serrated } from "./serrated.mjs";
import { fan } from "./fan.mjs";
import { strap } from "./strap.mjs";
import { pair } from "./geometry.mjs";

const plants = [serrated, fan, strap];
const chapters = ["tip", "edge", "veins"];
export const diagrams = Object.fromEntries(
  plants.map(({ code, points, zoom }) => [code, { points, zoom }]),
);
export const definitions = `<svg width="0" height="0" class="definitions" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs>
 ${plants.map((p) => p.symbols).join("\n")}
 <clipPath id="lens"><circle cx="93" cy="105" r="79"/></clipPath>
 </defs>
</svg>`;
export const anchors = plants
  .flatMap(({ code, pins }) =>
    pins.map(
      ([x, y], i) =>
        `[data-leaf="${code}"] .pin-${chapters[i]}{left:${(x / 6.2).toFixed(3)}%;top:${(y / 6.2).toFixed(3)}%}`,
    ),
  )
  .join("\n");
const labels = plants
  .map(({ code, points, pins }) => {
    return (
      `<g id="indicators-${code}" class="markers">` +
      points
        .map(([x, y], i) => {
          const d = "M" + x + " " + y + "L" + pair(pins[i]);
          return `<g class="indicator target-${chapters[i]}">
      <path d="${d}" fill="none" stroke="#fffbe8" stroke-width="4"/>
      <path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8"/>
      <circle cx="${x}" cy="${y}" r="5.5" fill="currentColor" stroke="#fffceb" stroke-width="2"/>
    </g>`;
        })
        .join("") +
      "</g>"
    );
  })
  .join("");
export const plate = `<svg class="drawing" id="drawing" viewBox="0 0 620 620" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <use id="selected" href="#sample-A"/>
 <circle cx="93" cy="105" r="85" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
 <g clip-path="url(#lens)"><use id="close-up" href="#sample-A"/></g>
 <circle cx="93" cy="105" r="79" fill="none" stroke="var(--muted)" stroke-width="1.35"/>
 <path stroke="var(--muted)" stroke-width="1.75" d="M93 20v13M93 177v13M8 105h13M165 105h13"/>
 ${labels}
 <g id="ring" fill="none"><circle stroke="#fffbde" stroke-width="6"/><circle stroke="#b64316" stroke-width="2.8"/></g>
</svg>`;
export const tray =
  `<div class="tray" role="group" id="tray" dir="ltr">` +
  plants
    .map(
      ({ code }) =>
        `<button type="button" data-plant="${code}"><svg viewBox="0 0 620 620" aria-hidden="true"><use href="#sample-${code}"/></svg><b>${code}</b></button>`,
    )
    .join("") +
  "</div>";
