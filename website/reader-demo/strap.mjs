import { chain, pair, random, rotate } from "./geometry.mjs";

// Even spacing by angle gives the rounded apex more samples than the shaft.
const rng = random(1217);
const axis = (t) =>
  303 - 26 * Math.sin(Math.PI * t) + 17 * Math.sin(2 * Math.PI * t);
function point(t, across) {
  const width =
    105 * Math.pow(Math.sin(Math.PI * t), 0.44 + 0.36 * t) * (1 - 0.18 * t);
  return rotate(axis(t) + width * across, 39 + 490 * t, 23, 310, 310);
}
function rib(across, count) {
  return Array.from({ length: count + 1 }, (_, i) =>
    point((1 - Math.cos((i * Math.PI) / count)) / 2, across),
  );
}
const outline = chain(rib(-1, 58).concat(rib(1, 58).reverse())) + "Z";
const stem = "M" + pair(point(1, 0)) + "Q203 554 163 589";
const spine = chain(rib(0, 44));
const veins = [],
  thin = [],
  striations = [];
for (const side of [-1, 1]) {
  for (let i = 1; i < 6; i++) veins.push(chain(rib(side * (i / 6), 30)));
  for (let i = 0; i < 6; i++) {
    thin.push(chain(rib((side * (i + 0.55)) / 6, 25)));
    const half = rib((side * (i + 0.2)) / 6, 23);
    striations.push(
      chain([...half, ...rib((side * (i + 0.5)) / 6, 23).reverse()]) + "Z",
    );
  }
}
const traces = Array.from({ length: 147 }, () => {
  const x = (rng() - 0.5) * 1.9,
    t = 0.07 + rng() * 0.77,
    length = rng() * 0.098 + 0.039;
  return chain([
    point(t, x),
    point(t + length * 0.5, x + 0.001),
    point(t + length, x),
  ]);
}).join("");
const layers = [
  ["0", "#82ab87"],
  [".2", "#408976"],
  [".5", "#206960"],
  [".75", "#28675b"],
  ["1", "#235146"],
]
  .map(
    ([offset, color]) =>
      '<stop offset="' + offset + '" stop-color="' + color + '"/>',
  )
  .join("");
function ribs(color, fine, width, center = 3.5, narrow = 0.91) {
  return `<g fill="none" stroke="${color}"><path d="${veins.join("")}" stroke-width="${width}"/>
  <path d="${thin.join("")}" stroke-width="${narrow}" opacity="${fine}"/>
  <path d="${spine}" stroke-width="${center}"/></g>`;
}
const symbols = `<linearGradient id="jade" x2=".85" y2=".75">${layers}</linearGradient>
 <g id="sample-C">
  <g fill="none" stroke-linecap="round">
   <path d="${stem}" stroke="#5d5332" stroke-width="12"/>
   <path d="${stem}" stroke="#a49258" stroke-width="9"/>
   <path d="${stem}" stroke="#dac481" stroke-width="2.5" transform="translate(1 1)"/>
  </g>
  <path d="${outline}" stroke="#275144" stroke-width="1.6" fill="url(#jade)"/>
  <path d="${chain(rib(-1, 58).concat(rib(0, 44).reverse()))}Z" fill="#eaffae" opacity=".10"/>
  <path d="${striations.join("")}" fill="#143932" opacity=".18"/>
  <path d="${traces}" fill="none" stroke="#e2efbf" opacity=".34" stroke-width=".93"/>
  <path d="${spine}" fill="none" stroke="#123e35" opacity=".52" stroke-width="8"/>
  ${ribs("#d7e6ad", 0.5, 1.46)}
  <path d="${spine}" fill="none" stroke="#fff2b3" stroke-width="1.7"/>
 </g>
 <g id="ink-C">
  <path d="${stem}" stroke="currentColor" stroke-width="8" stroke-linecap="round" fill="none"/>
  <path d="${outline}" fill="var(--wash)" stroke="currentColor" stroke-width="var(--outline,1.8)"/>
  ${ribs("currentColor", 0.43, "var(--branch,1.5)", "var(--trunk,3.5)", "var(--fine,.91)")}
 </g>`;
export const strap = {
  code: "C",
  points: [point(0.024, 0), point(0.51, 1), point(0.49, -0.175)],
  pins: [
    [546, 76],
    [518, 433],
    [83, 294],
  ],
  zoom: [1.83, 2.15, 1.96],
  symbols,
};
