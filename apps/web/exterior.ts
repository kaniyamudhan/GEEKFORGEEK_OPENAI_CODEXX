import * as T from "three";
import type { Item } from "./model";
import type { Kit } from "./meshes";

// Merge adjacent rectangular bays first along the frontage, then in depth.
export function wings(items: Item[]) {
  const parts = items
    .filter((i) => i.kind === "Room" && !i.profile?.length)
    .map(({ x, y, w, h }) => ({ x, y, w, h }));
  const eq = (a: number, b: number) => Math.abs(a - b) < 1e-5;
  for (const row of [true, false]) {
    parts.sort((a, b) => (row ? a.x - b.x : a.y - b.y));
    for (const a of parts) {
      let j;
      while (
        (j = parts.findIndex((b) =>
          row
            ? eq(a.x + a.w, b.x) && eq(a.y, b.y) && eq(a.h, b.h)
            : eq(a.y + a.h, b.y) && eq(a.x, b.x) && eq(a.w, b.w),
        )) >= 0
      ) {
        const [b] = parts.splice(j, 1);
        if (row) a.w += b.w;
        else a.h += b.h;
      }
    }
  }
  return parts;
}
export function canopy(
  group: T.Group,
  items: Item[],
  base: number,
  kit: Kit,
  clay: boolean,
) {
  const { box, mat, rod } = kit;
  const edge = mat("#352c28"),
    tile = mat(clay ? "#a85133" : "#384650", "Shingle");
  for (const { x, y, w, h } of wings(items)) {
    const a = w / 2 + 0.49,
      b = h / 2 + 0.49,
      r = Math.min(a, b),
      rise = r * 0.43;
    const g = new T.Group();
    g.position.set(x + w / 2, base + 0.21, y + h / 2);
    group.add(g);
    box(g, 0, -0.08, 0, 2 * a, 0.16, 2 * b, edge);
    box(
      g,
      0,
      -0.155,
      0,
      2 * a - 0.12,
      0.06,
      2 * b - 0.12,
      mat("#ab754a", "Oak"),
    );
    for (let i = 0; i < 4; i++) {
      const side = new T.Group();
      g.add(side);
      side.rotation.y = (i * Math.PI) / 2;
      const u = i % 2 ? b : a,
        v = i % 2 ? a : b;
      const geo = new T.BufferGeometry();
      geo.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [-u, 0, v, u, 0, v, u - r, rise, v - r, r - u, rise, v - r],
          3,
        ),
      );
      geo.setAttribute(
        "uv",
        new T.Float32BufferAttribute([-u, 0, u, 0, u - r, r, r - u, r], 2),
      );
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      geo.computeVertexNormals();
      kit.shapes.set(geo.uuid, geo);
      const face = new T.Mesh(geo, tile);
      face.castShadow = face.receiveShadow = true;
      side.add(face);
      const delta = new T.Vector3(-r, rise, -r);
      rod(
        side,
        u - r / 2,
        rise / 2,
        v - r / 2,
        0.065,
        delta.length(),
        edge,
      ).quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        delta.normalize(),
      );
      if (u > r) box(side, 0, rise, 0, 2 * (u - r) + 0.04, 0.11, 0.13, edge);
    }
  }
}
export function surround(
  g: T.Group,
  kit: Kit,
  span: number,
  sign: number,
  entry: boolean,
) {
  const { box, mat, oval } = kit,
    wood = mat("#98592e", "Oak"),
    stone = mat("#716960", "Stone"),
    dark = mat("#293135");
  const c = span / 2;
  if (entry) {
    for (let j = 0; j < 3; j++)
      box(
        g,
        c,
        -0.074 - j * 0.134,
        sign * (0.76 + j * 0.18),
        span + 1.46 + j * 0.28,
        0.145,
        1.52 + j * 0.36,
        stone,
      );
    for (let j = 0; j < 10; j++)
      box(
        g,
        c,
        -0.365,
        sign * (2.4 + j * 0.54),
        1.65,
        0.09,
        0.46,
        mat("#c2b8a6", "Stone"),
      );
    for (const x of [-0.52, span + 0.52]) {
      box(g, x, 1.22, sign * 1.28, 0.19, 2.44, 0.19, wood);
      box(g, x, 0.28, sign * 1.28, 0.35, 0.56, 0.35, stone);
    }
    box(g, c, 2.49, sign * 0.87, span + 1.73, 0.19, 1.79, dark);
    for (let j = 0; j < 12; j++)
      box(g, c, 2.37, sign * (0.1 + j * 0.14), span + 1.56, 0.075, 0.09, wood);
  } else {
    box(g, c, 1.3, sign * 0.25, span + 0.38, 0.12, 0.62, stone);
    for (const x of [-0.09, span + 0.09])
      box(g, x, 0.62, sign * 0.2, 0.13, 1.29, 0.42, wood);
    box(g, c, -0.13, sign * 0.26, span + 0.38, 0.26, 0.53, dark);
    for (let j = 0; j < 13; j++)
      oval(
        g,
        (j * span) / 12,
        0.025 + 0.04 * Math.cos(j),
        sign * 0.32,
        0.28,
        0.19 + 0.13 * Math.abs(Math.sin(j)),
        0.32,
        mat(["#436438", "#78863e", "#355639"][j % 3]),
      );
  }
}
