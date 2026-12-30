// Both colour and line plates use a 620-unit square. Store one decimal
// place in the file so each detail can reuse its position on the original.
export const round = (n) => Math.round(10 * n) / 10;
export const pair = (v) => v.map(round).join(" ");
export const chain = (path) => "M" + path.map(pair).join(" ");
export const interpolate = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const random = (seed) => () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const rotate = (x, y, angle, cx, cy) => {
  const a = (angle * Math.PI) / 180;
  return [
    cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a),
    cy + (y - cy) * Math.cos(a) + (x - cx) * Math.sin(a),
  ].map(round);
};
