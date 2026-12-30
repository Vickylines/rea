import { chain, interpolate, pair, random, round } from "./geometry.mjs";

const rng = random(170);
const base = [264, 487];
const angle = (t) => 0.4 + 1.075 * t;
const radius = (t) => {
  const q = Math.abs(t);
  const shoulder = 388 - 143 * q ** 2.65 - 92 * Math.exp(-q * 13);
  const wave =
    7.5 * Math.sin(14.5 * Math.PI * q + (t > 0 ? 0.7 : 0)) +
    2 * Math.sin(48 * t) +
    2.8 * Math.sin(32 * Math.PI * t);
  return shoulder + wave;
};
function point(t, k = 1) {
  const a = angle(t),
    r = radius(t) * k;
  return [base[0] + r * Math.sin(a), base[1] - r * Math.cos(a)].map(round);
}
const edge = Array.from({ length: 401 }, (_, i) => point((i - 200) / 200));
const shape = chain(edge) + "Q380 457 264 487Q168 420 " + pair(edge[0]) + "Z";
const stem = "M264 487C241 537 180 556 157 599";
const forks = [[], [], [], []];
const fibres = [],
  shadows = [];
function branch(p, left, right, depth) {
  const t = (left + right) / 2;
  const fraction = [0.22, 0.47, 0.74, 1][depth];
  const end = point(t, fraction);
  const mid = interpolate(p, end, 0.49);
  mid[0] += 4.2 * Math.cos(5 * t);
  const line = "M" + pair(p) + "Q" + pair(mid) + " " + pair(end);
  forks[depth].push(line);
  if (depth === 3) return;
  const gap = (right - left) * (rng() - 0.5) * 0.08;
  branch(end, left, t + gap, depth + 1);
  branch(end, t + gap, right, depth + 1);
}
for (let i = 0; i < 8; i++) branch(base, i / 4 - 1, (i + 1) / 4 - 1, 0);
for (let i = 0; i < 170; i++) {
  const t = (i + rng()) / 85 - 1;
  const a = 0.43 + 0.5 * rng();
  fibres.push(
    "M" +
      pair(point(t, a)) +
      "Q" +
      pair(point(t - 0.003, (a + 1) / 2)) +
      " " +
      pair(point(t + 0.004, 1)),
  );
}
for (let i = 0; i < 48; i++) {
  const t = (i + rng()) / 24 - 1;
  const start = point(t, rng() * 0.41);
  const w = 0.005 + rng() * 0.024;
  shadows.push(chain([start, point(t, 1), point(t + w, 1)]) + "Z");
}
const specks = Array.from({ length: 92 }, () => {
  const t = 2 * rng() - 1;
  const [x, y] = point(t, 0.33 + 0.66 * Math.sqrt(rng()));
  return (
    '<ellipse cx="' +
    x +
    '" cy="' +
    y +
    '" rx="' +
    round(0.45 + rng() * 1.6) +
    '" ry="' +
    round(0.4 + rng()) +
    '"/>'
  );
}).join("");
const veins = (color, widths) =>
  forks
    .map(
      (parts, i) =>
        '<path d="' +
        parts.join("") +
        '" fill="none" stroke="' +
        color +
        '" stroke-width="' +
        widths[i] +
        '" stroke-linecap="round"/>',
    )
    .join("");
const symbols = `<radialGradient id="amber" cx="42%" cy="100%" r="100%">
 <stop stop-color="#946227"/><stop offset=".38" stop-color="#c37d29"/>
 <stop offset=".67" stop-color="#d6982e"/><stop offset=".91" stop-color="#e9b640"/>
 <stop offset="1" stop-color="#f2ce5d"/>
</radialGradient>
<clipPath id="fan-boundary"><path d="${shape}"/></clipPath>
<g id="sample-B">
 <path d="${stem}" stroke="#725227" stroke-width="11" stroke-linecap="round" fill="none"/>
 <path d="${stem}" stroke="#c79b47" stroke-width="7.5" stroke-linecap="round" fill="none"/>
 <path d="${stem}" stroke="#edd477" stroke-width="2" fill="none" transform="translate(1 1)"/>
 <path d="${shape}" fill="url(#amber)" stroke="#865922" stroke-width="1.4"/>
 <g clip-path="url(#fan-boundary)">
  <path d="${shadows.join("")}" fill="#92511b" opacity=".14"/>
  <path d="${fibres.join("")}" fill="none" stroke="#fff3a5" stroke-width=".8" opacity=".47"/>
  <path d="${forks.flat().join("")}" fill="none" stroke="#91521b" stroke-width="3.1" opacity=".38" transform="translate(-.9 1)"/>
  ${veins("#ffe795", [3.8, 2.65, 1.85, 1.18])}
  <g fill="#814223" opacity=".45">${specks}</g>
 </g>
</g>
<g id="ink-B">
 <path d="${stem}" stroke="currentColor" stroke-width="8" stroke-linecap="round" fill="none"/>
 <path d="${shape}" fill="var(--wash)" stroke="currentColor" stroke-width="var(--outline,1.8)"/>
 <g clip-path="url(#fan-boundary)">${veins("currentColor", ["var(--trunk,3.3)", "var(--branch,2.2)", "var(--fork,1.6)", "var(--end,1.18)"])}</g>
</g>`;
export const fan = {
  code: "B",
  points: [point(0), point(0.43), point(-0.375, 0.22)],
  pins: [
    [349, 46],
    [570, 131],
    [83, 439],
  ],
  zoom: [1.75, 1.68, 2.25],
  symbols,
};
