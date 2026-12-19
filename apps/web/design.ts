import type { Item, Point, Model } from "./model";
export function metres(s: string) {
  const match = s
    .trim()
    .toLowerCase()
    .match(
      /^(-?\d*\.?\d+)\s*(mm|cm|m|ft|in|'|")?(?:\s*(\d*\.?\d+)\s*(?:in|"))?$/,
    );
  if (!match || (match[3] && !["ft", "'"].includes(match[2]))) return NaN;
  const units: Record<string, number> = {
    mm: 0.001,
    cm: 0.01,
    m: 1,
    ft: 0.3048,
    in: 0.0254,
    "'": 0.3048,
    '"': 0.0254,
  };
  return +(
    +match[1] * units[match[2] || "m"] +
    Number(match[3] || 0) * 0.0254
  ).toFixed(8);
}
export function area(p: Point[]) {
  return (
    Math.abs(
      p.reduce((sum, [x, y], i) => {
        const [a, b] = p[(i + 1) % p.length];
        return sum + x * b - y * a;
      }, 0),
    ) / 2
  );
}
export function perimeter(p: Point[]) {
  return p.reduce((sum, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return sum + Math.hypot(a - x, b - y);
  }, 0);
}
export const roomArea = (i: Item) =>
  i.w * i.h * (i.profile?.length ? area(i.profile) : 1);
export const elevation = (m: Model, f: number) =>
  m.levels.slice(0, f).reduce((v, l) => v + l.height, m.base);
export const footprint = (m: Model): Point[] =>
  m.boundary.length
    ? m.boundary
    : [
        [0, 0],
        [m.width, 0],
        [m.width, m.depth],
        [0, m.depth],
      ];
export function measure(a: number[], b: number[]) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    d = Math.hypot(x, y);
  return (
    d.toFixed(3) +
    " m · " +
    (d / 0.3048).toFixed(2) +
    " ft · Δ " +
    x.toFixed(2) +
    " / " +
    y.toFixed(2) +
    " m · " +
    ((Math.atan2(y, x) * 180) / Math.PI).toFixed(1) +
    "°"
  );
}
export const newLevel = (n: number) => ({
  id: crypto.randomUUID(),
  name: n ? "Floor " + n : "Ground",
  height: 3.2,
  slab: 0.2,
  locked: false,
});
export function copy(items: Item[], floor: number) {
  const ids = new Map(items.map((i) => [i.id, crypto.randomUUID()]));
  return items.map((i) => ({
    ...i,
    id: ids.get(i.id)!,
    parent: ids.get(i.parent || "") || null,
    state: "Planned",
    floor,
  }));
}
export function normalize(m: Model): Model {
  return {
    ...m,
    base: m.base || 0,
    boundary: m.boundary || [],
    levels: m.levels?.length
      ? m.levels
      : Array.from({ length: m.floors }, (_, n) => ({
          ...newLevel(n),
          id: "level-" + n,
        })),
  };
}
export function inside([x, y]: Point, p: Point[]) {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}
export function bounds(p: Point[]) {
  const x = Math.min(...p.map((t) => t[0])),
    y = Math.min(...p.map((t) => t[1])),
    w = Math.max(...p.map((t) => t[0])) - x,
    h = Math.max(...p.map((t) => t[1])) - y;
  return {
    x,
    y,
    w,
    h,
    profile: p.map(([a, b]): Point => [(a - x) / w, (b - y) / h]),
  };
}
