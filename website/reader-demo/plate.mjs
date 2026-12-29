const pi = Math.PI;
let seed = 33;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const r = (n) => Math.round(n * 10) / 10;
const pt = (x, y) => r(x) + " " + r(y);
const top = 49,
  length = 468,
  toothCount = 39;
const center = (t) =>
  305 + 11 * Math.sin(t * pi * 1.8) + 7 * Math.sin(t * pi * 3) - 9 * t;
const width = (t, s) =>
  t <= 0 || t >= 1
    ? 0
    : 142 *
      Math.pow(Math.sin(pi * t), 0.82) *
      (0.68 + 0.53 * t) *
      (1 + 0.033 * Math.sin(5 * pi * t + s) + s * 0.04 * Math.cos(t * 10));
const xy = (t, s, extra = 0) => [
  center(t) + s * (width(t, s) + extra),
  top + t * length,
];
const edge = (s, i) =>
  xy(
    i / toothCount,
    s,
    i === 0 || i === toothCount ? 0 : 3.7 * Math.sin((pi * i) / toothCount),
  );
const pos = (x, y) => {
  const a = (31 * pi) / 180;
  return [
    r(312 + (x - 305) * Math.cos(a) - (y - 310) * Math.sin(a)),
    r(312 + (y - 310) * Math.cos(a) + (x - 305) * Math.sin(a)),
  ];
};
const teeth = (s) => {
  let d = "M" + pt(...edge(s, 0));
  for (let i = 1; i <= toothCount; i++) {
    const u = (i - 0.56) / toothCount;
    const scale = Math.sin(pi * u);
    const [x, y] = xy(u, s, -2.8 * scale);
    d +=
      "Q" +
      pt(...xy(u - 0.007, s, -1.4)) +
      " " +
      pt(x, y + 3.8 * scale) +
      "L" +
      pt(...edge(s, i));
  }
  return d;
};
const a = teeth(-1),
  b = teeth(1);
const spine = Array.from({ length: 61 }, (_, i) =>
  pt(center(i / 60), top + (i * length) / 60),
);
const close = "L" + spine.toReversed().join(" ") + "Z";
const outline = a + close + b + close;
const lines = [],
  fine = [],
  cells = [],
  joints = [];
for (const s of [-1, 1]) {
  for (let i = 0; i < 200; i++) {
    const t = (i + 0.5) / 200;
    const d = (0.1 + rand() * 0.9) * width(t, s);
    const y = top + t * length;
    const x = center(t) + d * s;
    const len = 3 + rand() * 14;
    cells.push("M" + pt(x, y) + "l" + pt(len * s, -len * (0.6 + rand())));
  }
  for (let i = 2; i < 39; i += 3) {
    const u = i / toothCount;
    const start =
      u + (0.025 + 0.132 * Math.sin(pi * u)) * (s === 1 ? 0.965 : 1.025);
    const t = Math.min(0.993, start);
    const base = [center(t), top + t * length];
    const [endX, endY] = edge(s, i);
    const slope = (endY - base[1]) / (endX - base[0]);
    const mid = [
      base[0] + 0.67 * (endX - base[0]),
      base[1] + 0.52 * (endY - base[1]) + 1.9,
    ];
    const spot = (p) =>
      base.map(
        (x, k) =>
          x * (1 - p) ** 2 + 2 * p * (1 - p) * mid[k] + p * p * [endX, endY][k],
      );
    const d = "M" + pt(...base) + "Q" + pt(...mid) + " " + pt(endX, endY);
    lines.push(d);
    joints.push(
      "M" + pt(...base) + "Q" + pt(...spot(0.14)) + " " + pt(...spot(0.29)),
    );
    for (let n = 0; n < 6; n++) {
      let q = 0.15 + 0.128 * n + rand() * 0.043;
      const [x, y] = spot(q);
      const [zx, zy] = spot(Math.min(1, q + 0.22));
      const reach = Math.min(1, Math.abs(endX - base[0]) * 0.018);
      const v = (n % 2 === 0 ? 1 : -1) * (12 + rand() * 12) * reach;
      const f =
        "M" +
        pt(x, y) +
        "Q" +
        pt((x + zx) / 2, (y + zy) / 2 + v * 0.35) +
        " " +
        pt(zx, zy + v);
      fine.push(f);
      if (n === 1 || n === 4)
        fine.push("M" + pt(zx, zy + v) + "l" + pt(6 * s, v * 0.45));
    }
  }
}
const flecks = Array.from({ length: 51 }, () => {
  const x = 305 + (rand() - 0.5) * 263,
    y = 125 + rand() * 365;
  return (
    '<ellipse cx="' +
    r(x) +
    '" cy="' +
    r(y) +
    '" rx="' +
    r(rand() * 1.9 + 0.3) +
    '" ry="' +
    r(rand() * 1.3 + 0.3) +
    '"/>'
  );
}).join("");
const linear = (id, colors) =>
  '<linearGradient id="' +
  id +
  '" x2="90%" y2="75%">' +
  colors
    .map(
      (color, i) =>
        '<stop offset="' +
        r((i * 100) / (colors.length - 1)) +
        '%" stop-color="' +
        color +
        '"/>',
    )
    .join("") +
  "</linearGradient>";
const inset = [93, 105];
const targets = [
  pos(center(0.054), top + length * 0.054),
  pos(...edge(1, 22)),
  pos(center(0.577) + 6, top + 0.577 * length),
];
const numbers = [
  [551, 82],
  [536, 439],
  [121, 253],
];
const chapters = ["tip", "edge", "veins"];
const marks = targets
  .map(([x, y], i) => {
    const [mx, my] = numbers[i];
    const zoom = [2.8, 2.7, 2.6][i];
    return (
      '<g class="trace target-' +
      chapters[i] +
      '"><g clip-path="url(#lens)"><use href="#sample" transform="translate(93 105) scale(' +
      zoom +
      ") translate(-" +
      x +
      " -" +
      y +
      ')"/></g><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="28" fill="none" stroke="#fffbde" stroke-width="6"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="28" fill="none" stroke="#b64316" stroke-width="2.8"/></g>'
    );
  })
  .join("");
const labels = targets
  .map(([x, y], i) => {
    const [mx, my] = numbers[i];
    const d = "M" + x + " " + y + "L" + pt(mx, my);
    return (
      '<g class="indicator target-' +
      chapters[i] +
      '"><path d="' +
      d +
      '" fill="none" stroke="#fffbe8" stroke-width="4"/><path d="' +
      d +
      '" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="5.5" fill="currentColor" stroke="#fffceb" stroke-width="2"/></g>'
    );
  })
  .join("");
export const anchors = numbers
  .map(
    ([x, y], i) =>
      ".pin-" +
      chapters[i] +
      "{left:" +
      r(x / 6.2) +
      "%;top:" +
      r(y / 6.2) +
      "%}",
  )
  .join("\n");
export const plate = `<svg class="drawing" viewBox="0 0 620 620" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs>
  ${linear("left", ["#b4be58", "#5e8945", "#386b3d", "#466729"])}
  ${linear("right", ["#80983a", "#609041", "#336744", "#285539"])}
  ${linear("stem", ["#718431", "#b4b953", "#897436", "#665125"])}
  <clipPath id="blade"><path d="${outline}"/></clipPath>
  <clipPath id="lens"><circle cx="93" cy="105" r="79"/></clipPath>
  <g id="sample" transform="translate(312 312) rotate(31) translate(-305 -310)">
   <path d="M296 501Q295 551 266 603" stroke="#625625" stroke-width="10" fill="none" stroke-linecap="round"/>
   <path d="M296 501Q295 551 266 603" stroke="url(#stem)" stroke-width="8" fill="none" stroke-linecap="round"/>
   <path d="M294 515Q291 557 265 601" stroke="#dfcb81" stroke-width="1.6" fill="none"/>
   <path d="${a + close}" fill="url(#left)" stroke="#4e6a37" stroke-width="1"/>
   <path d="${b + close}" fill="url(#right)" stroke="#375b36" stroke-width="1"/>
   <g clip-path="url(#blade)">
    <g fill="none" stroke-linecap="round">
     <path d="${cells.join("")}" stroke="#e1d874" stroke-opacity=".25" stroke-width=".8"/>
     <path d="${fine.join("")}" stroke="#dde4a5" stroke-opacity=".45" stroke-width=".92"/>
     <path d="${lines.join("")}" transform="translate(-1.4 1.4)" stroke="#142e1a" stroke-opacity=".23" stroke-width="3"/>
     <path d="${lines.join("")}" stroke="#ccda81" stroke-width="1.65" stroke-opacity=".88"/>
     <path d="${joints.join("")}" stroke="#cedf89" stroke-width="2.15"/>
    </g>
    <g fill="#f3d169" opacity=".53">${flecks}</g>
   </g>
   <path d="M${spine.join(" ")}" fill="none" stroke="#254629" stroke-opacity=".34" stroke-width="5"/>
   <path d="M${spine.join(" ")}" fill="none" stroke="#d5df8d" stroke-width="2.75"/>
   <path d="M${spine.slice(25).join(" ")}" fill="none" stroke="#d4d982" stroke-width="4.4"/>
   <path d="M${spine.slice(20).join(" ")}" fill="none" stroke="#ecedac" stroke-width="1"/>
  </g>
 </defs>
 <use href="#sample"/>
 <circle cx="93" cy="105" r="85" fill="var(--paper)" stroke="var(--line)" stroke-width="1.5"/>
 ${marks}
 <circle cx="93" cy="105" r="79" fill="none" stroke="var(--muted)" stroke-width="1.35"/>
 <path stroke="var(--muted)" stroke-width="1.75" d="M93 20v13M93 177v13M8 105h13M165 105h13"/>
 ${labels}
</svg>`;
export { targets };
