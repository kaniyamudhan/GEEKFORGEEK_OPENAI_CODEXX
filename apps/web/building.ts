import {canopy,surround} from "./exterior";
import * as T from "three";
import { type View, type Point, service, opening, color } from "./model";
import { footprint, elevation } from "./design";
import { type Kit, type Action, furnish } from "./meshes";
export const modes = [
  "Dollhouse",
  "Exterior",
  "Stacked",
  "Exploded",
  "X-ray",
  "Structure",
  "Front",
  "Side",
  "Walk",
];
export function construct(
  view: View,
  mode: string,
  floor: number,
  gap: number,
  kit: Kit,
  night: boolean,
  interactions: Record<string, boolean>, style="Clay",
) {
  const { model: m, items, marks, selected } = view,
    { mat, box, rod, prism } = kit;
  const scene = new T.Scene(),
    groups: T.Group[] = [],
    actions: Action[] = [];
  const walk = mode === "Walk",
    cut = mode === "Dollhouse" || (mode === "Exploded" && gap > 0),
    single = mode === "Dollhouse",
    xray = mode === "X-ray",
    skeleton = mode === "Structure";
  const stack = mode === "Exploded" ? gap : 0;
  const { width: w, depth: d } = m;
  scene.background = new T.Color(
    night ? "#172833" : walk ? "#c9deea" : "#e6ebe8",
  );
  const sun = new T.DirectionalLight(
    night ? 0x8eaacf : 0xffebcd,
    night ? 0.68 : 2.18,
  );
  sun.position.set(-9, 15, -6);
  sun.target.position.set(w / 2, 0, d / 2);
  sun.castShadow = true;
  const R = Math.max(w, d, m.floors * 4);
  Object.assign(sun.shadow.camera, {
    left: -R,
    right: R,
    top: R,
    bottom: -R,
    far: 100,
  });
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00025;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(
    sun,
    sun.target,
    new T.HemisphereLight(
      night ? 0x7b97ca : 0xfff9ec,
      night ? 0x413642 : 0xd5dcd6,
      night ? 0.55 : 1.84,
    ),
  );
  const ground = footprint(m);
  prism(scene, ground, m.base - 0.39, 0.17, mat("#96ad86", "Stone"));
  // Surroundings are presentation context, outside the project footprint and takeoff.
  if (mode === "Exterior" || walk) {
    const land = mat("#809661");
    box(
      scene,
      w / 2,
      m.base - 0.52,
      d / 2,
      300,
      0.23,
      300,
      land,
    );
    const bark = mat("#856443", "Oak");
    const shade = mat("#36553a", "Paint", 0.18);
    for (const [x, z, h] of [
      [-3.1, d * 0.91, 4.1],
      [w + 2.1, d * 0.83, 4.8],
      [w + 2.8, d * 0.58, 3.6],
      [w + 1.9, -1.44, 3.56],
      [-2.38, d * 0.51, 3.18],
      [w * 0.59, d + 2.8, 5.4],
    ]) {
      rod(scene, x, m.base + h * 0.28 - 0.4, z, 0.13, h * 0.6, bark, 0.079);
      kit.oval(
        scene,
        x + 0.27,
        m.base - 0.4,
        z,
        h * 0.83,
        0.036,
        h * 0.6,
        shade,
      );
      for (let j = 0; j < 19; j++) {
        const phase = j * 2.39,
          r = h * (0.2 - j * 0.009);
        kit.oval(
          scene,
          x + Math.sin(phase) * r,
          m.base + h * (0.49 + j * 0.023),
          z + Math.cos(phase) * r,
          h * 0.27,
          h * 0.32,
          h * 0.24,
          mat(["#52754b", "#789259", "#678654", "#8da166"][j % 4], "Stone"),
        );
      }
    }
    if (!night) {
      scene.background = new T.Color("#d9e7ef");
      scene.fog = new T.Fog("#e6efef", R * 2.1, R * 3.9);
    }
  }
  const plaster = mat("#f1eadd", "Paint", xray ? 0.16 : 1),
    trim = mat("#50392a", "Oak"),
    metal = mat("#303b3e", "Metal"),
    gold = mat("#e1b575", "Metal"),
    glass = mat("#90cdd8", "Tile", 0.36);
  for (const [f, level] of m.levels.entries()) {
    const group = new T.Group();
    const Y = single ? m.base : elevation(m, f) + f * stack;
    group.position.y = Y;
    group.visible = !single || f === floor;
    groups.push(group);
    scene.add(group);
    if (!group.visible) continue;
    const height = level.height - (m.levels[f + 1]?.slab ?? level.slab);
    const onFloor = items.filter((i) => i.floor === f);
    if(mode==="Exterior" && view.roof!==false && style!=="Flat" && f===m.floors-1)canopy(group,onFloor,level.height,kit,style==="Clay");
    const stairHoles = items.filter(
      (i) => i.floor === f - 1 && i.kind === "Stair",
    );
    for (const i of onFloor) {
      const g = new T.Group();
      g.name = i.id;
      group.add(g);
      const { kind: k, x, y, w: a, h: b } = i,
        highlight = marks[i.id] || (selected === i.id ? "#f6ac47" : ""),
        tint = highlight || color(i);
      const finish = i.finish === "Default" || !i.finish ? null : i.finish;
      if (k === "Room") {
        const outline: Point[] = i.profile?.length
          ? i.profile.map(([u, v]) => [x + u * a, y + v * b])
          : [
              [x, y],
              [x + a, y],
              [x + a, y + b],
              [x, y + b],
            ];
        const holes = stairHoles
          .filter(
            (s) =>
              s.x >= x && s.x + s.w <= x + a && s.y >= y && s.y + s.h <= y + b,
          )
          .map((s): Point[] => [
            [s.x, s.y],
            [s.x + s.w, s.y],
            [s.x + s.w, s.y + s.h],
            [s.x, s.y + s.h],
          ]);
        prism(
          g,
          outline,
          -level.slab,
          level.slab,
          mat(
            skeleton ? "#bbc4c4" : tint,
            finish || (/Bath|Kitchen|Parking/.test(i.name) ? "Tile" : "Oak"),
            xray ? 0.24 : 1,
          ),
          holes,
        );
        if (walk && f > 0)
          prism(g, outline, -level.slab - 0.012, 0.01, plaster, holes);
        if (
          view.roof !== false &&
          !cut &&
          !skeleton &&
          !xray &&
          f === m.floors - 1
        ) {
          prism(g, outline, height, level.slab, plaster);
          if (!i.profile?.length && !walk) {
            box(
              g,
              x + a / 2,
              height + level.slab + 0.021,
              y + b / 2,
              a + 0.32,
              0.05,
              b + 0.32,
              mat("#c7c1b2"),
            );
          }
        }
        if (!skeleton && !xray && !walk) {
          const shade = mat("#513924", "Paint", 0.075);
          for (const o of onFloor.filter(
            (o) => o.parent === i.id && !service(o) && o.kind !== "Stair",
          ))
            box(
              g,
              o.x + o.w / 2,
              0.004,
              o.y + o.h / 2,
              o.w + 0.08,
              0.005,
              o.h + 0.08,
              shade,
            );
        }
      } else if (k === "Column")
        box(
          g,
          x + a / 2,
          (cut ? 1.2 : height) / 2,
          y + b / 2,
          a,
          cut ? 1.2 : height,
          b,
          mat(highlight || "#9eaaa5", "Stone"),
        );
      else if (k === "Stair") {
        if (!m.levels[f + 1]) continue;
        const h = level.height,
          n = Math.ceil(h / 0.18);
        for (let j = 0; j < n; j++) {
          const u = (j + 1) / n;
          box(
            g,
            x + a / 2,
            u * h - 0.055,
            y + (b * (j + 0.5)) / n,
            a,
            0.11,
            b / n + 0.016,
            mat(tint, "Oak"),
            0.011,
          );
          if (j % 2 === 0)
            rod(
              g,
              x + 0.04,
              h * u + 0.43,
              y + (b * (j + 0.5)) / n,
              0.019,
              0.88,
              metal,
            );
        }
        box(
          g,
          x + 0.04,
          h / 2 + 0.92,
          y + b / 2,
          0.054,
          0.062,
          Math.hypot(h, b),
          trim,
        ).rotation.x = -Math.atan2(h, b);
      } else if (skeleton) continue;
      else if (service(i)) {
        if (walk) continue;
        const len = Math.hypot(a, b),
          radius = (i.diameter || 0.055) / 2;
        const z = i.rise || height - radius - (k === "Pipe" ? .15 : .04);
        const run = rod(g, x + a / 2, z, y + b / 2, radius, len, mat(tint));
        run.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          new T.Vector3(a, 0, b).normalize(),
        );
        for (const sign of [0, 1])
          rod(
            g,
            x + a * sign,
            z,
            y + b * sign,
            radius * 1.5,
            radius * 3,
            mat(tint),
          );
        if (mode === "Exploded" || xray)
          rod(
            g,
            x + a,
            z / 2,
            y + b,
            radius * 0.65,
            z,
            mat(tint, "Paint", 0.66),
          );
      } else if (k === "Wall") {
        const horizontal = a >= b,
          len = horizontal ? a : b,
          t = horizontal ? b : a,
          H = cut ? 1.04 : height;
        g.position.set(
          x + (horizontal ? 0 : a / 2),
          0,
          y + (horizontal ? b / 2 : 0),
        );
        if (!horizontal) g.rotation.y = -Math.PI / 2;
        if (!walk && !cut && !xray) {
          const outside = horizontal
            ? y < 0.6 || y + b > m.depth - 0.6
            : x < 0.6 || x + a > m.width - 0.6;
          if (outside) {
            const front = horizontal ? y < 0.6 : x + a > m.width - 0.6;
            const side = front ? -1 : 1;
            box(g, len / 2, H - 0.06, 0, len + 0.22, 0.18, t + 0.49, plaster);
            box(g, len / 2, H - 0.175, 0, len + 0.2, 0.052, t + 0.36, metal);
            box(g, len / 2, 0.056, 0, len + 0.11, 0.14, t + 0.11, plaster);
            if ((horizontal && y < 0.6) || (!horizontal && x < 0.6)) {
              for (let n = 0; n < 5; n++)
                box(
                  g,
                  0.17 + n * 0.102,
                  H * 0.5,
                  side * (t / 2 + 0.047),
                  0.067,
                  H - 0.29,
                  0.099,
                  mat("#a0683d", "Oak"),
                );
            }
          }
        }
        const wall =
          highlight || finish
            ? mat(highlight || i.color, finish || "Paint", xray ? 0.16 : 1)
            : plaster;
        function segment(l: number, r: number, z: number, h: number) {
          if (r - l < 0.0001 || h <= 0) return;
          box(g, (l + r) / 2, z + h / 2, 0, r - l, h, t, wall);
          if (!z && !xray)
            box(g, (l + r) / 2, 0.053, 0, r - l, 0.106, t + 0.014, trim);
        }
        let last = 0;
        for (const o of onFloor
          .filter((o) => o.parent === i.id && opening(o))
          .sort((u, v) => (horizontal ? u.x - v.x : u.y - v.y))) {
          const start = horizontal ? o.x - x : o.y - y,
            span = horizontal ? o.w : o.h,
            end = start + span,
            door = o.kind === "Door",
            bottom = door ? 0 : 0.9;
          segment(last, start, 0, H);
          segment(start, end, 2.1, H - 2.1);
          if (!door) segment(start, end, 0, Math.min(0.9, H));
          last = end;
          const frame = new T.Group();
          frame.name = o.id;
          frame.position.set(start, bottom, 0);
          g.add(frame);
          if(mode==="Exterior" && (!door || f===0)){
            const side=horizontal?(y<.6?-1:y+b>d-.6?1:0):(x<.6?1:x+a>w-.6?-1:0);
            if(side)surround(frame,kit,span,side,door);
          }
          const F = cut ? (door ? 1.13 : 0.59) : 2.1 - bottom;
          const edge =
            marks[o.id] || selected === o.id
              ? mat(marks[o.id] || "#f4aa4a")
              : door
                ? trim
                : metal;
          for (const u of [0.024, span - 0.024])
            box(frame, u, F / 2, 0, 0.048, F, t + 0.034, edge);
          box(frame, span / 2, F - 0.028, 0, span, 0.056, t + 0.034, edge);
          if (door) {
            const leaf = new T.Group();
            leaf.position.x = 0.05;
            frame.add(leaf);
            const width = span - 0.1,
              mid = width / 2;
            box(
              leaf,
              mid,
              F / 2,
              0,
              width,
              F - 0.08,
              0.048,
              mat(o.color || "#bd8756", "Oak"),
              0.012,
            );
            for (const sign of [-1, 1]) {
              for (let j = 0; j < 3; j++)
                box(
                  leaf,
                  mid,
                  ((j + 0.5) * F) / 3,
                  sign * 0.026,
                  width - 0.126,
                  F / 3 - 0.082,
                  0.019,
                  mat("#94603f", "Oak"),
                  0.009,
                );
              box(
                leaf,
                width - 0.1,
                Math.min(0.95, F * 0.74),
                sign * 0.047,
                0.078,
                0.16,
                0.024,
                gold,
                0.008,
              );
              box(
                leaf,
                width - 0.14,
                Math.min(0.95, F * 0.74),
                sign * 0.085,
                0.156,
                0.03,
                0.034,
                gold,
                0.013,
              );
            }
            actions.push({ item: o, type: "Door", part: leaf });
          } else {
            box(frame, span / 2, 0, 0, span + 0.11, 0.05, t + 0.12, plaster);
            for (let j = 0; j < 2; j++)
              box(
                frame,
                ((j + 0.5) * span) / 2,
                F / 2,
                0,
                span / 2 - 0.042,
                F - 0.065,
                0.014,
                glass,
              );
            box(frame, span / 2, F / 2, 0, 0.043, F, 0.068, metal);
            box(frame, span / 2, F * 0.74, 0, span, 0.028, 0.063, metal);
            box(frame, span * 0.54, F * 0.45, 0.058, 0.022, 0.115, 0.032, gold);
          }
        }
        segment(last, len, 0, H);
      } else if (!opening(i) && !xray) {
        g.position.set(x + a / 2, 0, y + b / 2);
        furnish(i, g, kit, actions, tint);
      }
    }
  }
  for (const a of actions) apply(a, interactions[a.item.id] ? 1 : 0, kit);
  return { scene, groups, actions, sun };
}
export function apply(a: Action, amount: number, kit: Kit) {
  if (a.type === "Door") a.part.rotation.y = -amount * Math.PI * 0.49;
  if (a.type === "Wardrobe")
    a.part.position.x = a.item.w * (0.25 - amount * 0.47);
  if (a.type === "Light" && a.light) a.light.intensity = amount * 8;
  if (a.type === "TV") {
    const m = amount ? kit.mat("#ffffff", "Screen") : kit.mat("#142029");
    (a.part as T.Mesh).material = m;
    const reverse = a.part.parent?.getObjectByName("reverse") as T.Mesh;
    if (reverse) reverse.material = m;
  }
}
