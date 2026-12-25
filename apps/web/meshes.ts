import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Item, Point } from "./model";

// Local coordinates use x across the object, y up and z towards its front.
export function palette(low: boolean) {
  const textures = new Map<string, T.CanvasTexture>(),
    materials = new Map<string, T.MeshStandardMaterial>(),
    shapes = new Map<string, T.BufferGeometry>();
  function texture(kind: string) {
    if (!textures.has(kind)) {
      const c = document.createElement("canvas");
      c.width = c.height = low ? 128 : 384;
      const g = c.getContext("2d")!,
        n = c.width;
      let seed = 19;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, n, n);
      if(kind==="Shingle"){
        for(let j=0;j<4;j++)for(let i=-1;i<6;i++){
          const x=(i+j%2*.5)*n/6,y=j*n/4;
          const grad=g.createLinearGradient(0,y,0,y+n/4);
          grad.addColorStop(0,"#585858");grad.addColorStop(.2,"#aaa");grad.addColorStop(1,"#eee");
          g.fillStyle=grad;g.fillRect(x,y,n/6+1,n/4);
          g.fillStyle="rgba(0,0,0,"+rnd()*.2+")";g.fillRect(x,y,n/6,n/4);
          g.fillStyle="#555";g.fillRect(x,y,1,n/4);
        }
      }else if (kind === "Oak") {
        for (let i = 0; i < 8; i++) {
          const y = (n * i) / 8;
          g.fillStyle = "rgba(105,61,21," + rnd() * 0.19 + ")";
          g.fillRect(0, y, n, n / 8);
          g.fillStyle = "#67442a66";
          g.fillRect(0, y, n, 1);
          g.fillRect(n * rnd(), y, 1, n / 8);
        }
        for (let i = 0; i < 1100; i++) {
          g.fillStyle = "rgba(75,43,16," + rnd() * 0.12 + ")";
          g.fillRect(n * rnd(), n * rnd(), rnd() * n * 0.35, 0.8);
        }
      } else if (kind === "Tile") {
        g.fillStyle = "#b9b4ac";
        g.fillRect(0, 0, n, 1.6);
        g.fillRect(0, 0, 1.6, n);
      } else if (kind === "Fabric") {
        for (let i = 0; i < n; i += 2) {
          g.fillStyle = "#675e5717";
          g.fillRect(i, 0, 1, n);
          g.fillRect(0, i, n, 1);
        }
      }
      for (let j = 0; j < n * n * 0.33; j++) {
        g.fillStyle =
          "rgba(50,38,27," + rnd() * (kind === "Stone" ? 0.26 : 0.07) + ")";
        g.fillRect(rnd() * n, rnd() * n, 1.4, 1.4);
      }
      if (kind === "Screen") {
        g.fillStyle = "#225861";
        g.fillRect(0, 0, n, n);
        g.fillStyle = "#ffffea";
        g.textAlign = "center";
        g.font = "bold " + n * 0.16 + "px sans-serif";
        g.fillText("S A Y O", n * 0.5, n * 0.38);
        g.font = n * 0.073 + "px serif";
        g.fillText("Land to Living.", n * 0.5, n * 0.52);
        for (let j = 0; j < 4; j++) {
          g.fillStyle = ["#70ac97", "#4c8278", "#235751", "#163d3c"][j];
          g.beginPath();
          g.moveTo(0, n);
          for (let x = 0; x <= n; x += 1)
            g.lineTo(
              x,
              n * (0.66 + 0.1 * j + Math.sin((x / n) * 6 + j) * 0.095),
            );
          g.lineTo(n, n);
          g.fill();
        }
      }
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      map.wrapS = map.wrapT = T.RepeatWrapping;
      textures.set(kind, map);
    }
    return textures.get(kind)!;
  }
  function mat(color: string, finish = "Paint", alpha = 1) {
    const key = color + finish + alpha;
    if (!materials.has(key)) {
      const metal = finish === "Metal";
      const material = new T.MeshStandardMaterial({
        color,
        metalness: metal ? 0.62 : 0.035,
        roughness: metal ? 0.29 : finish === "Tile" ? 0.35 : 0.77,
        transparent: alpha < 1,
        opacity: alpha,
        depthWrite: alpha === 1,
        side: T.DoubleSide,
      });
      if (["Shingle","Fabric", "Oak", "Stone", "Tile"].includes(finish))
        material.map = texture(finish);
      if (finish === "Screen") {
        material.map = texture(finish);
        material.emissiveMap = material.map;
        material.emissive.set("#ffffff");
        material.emissiveIntensity = 0.66;
      }
      if (finish === "Glow") {
        material.emissive.set(color);
        material.emissiveIntensity = 1.6;
      }
      materials.set(key, material);
    }
    return materials.get(key)!;
  }
  function mesh(
    g: T.Object3D,
    key: string,
    create: () => T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    if (!shapes.has(key)) shapes.set(key, create());
    const o = new T.Mesh(shapes.get(key), m);
    o.position.set(x, y, z);
    o.castShadow = !m.transparent;
    o.receiveShadow = true;
    g.add(o);
    return o;
  }
  function box(
    g: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    r = 0,
  ) {
    w = Math.max(w, 0.001);
    h = Math.max(h, 0.001);
    d = Math.max(d, 0.001);
    const o = mesh(
      g,
      r ? [w, h, d, r].join("/") : "box",
      () =>
        r
          ? new RoundedBoxGeometry(w, h, d, low ? 1 : 2, r)
          : new T.BoxGeometry(),
      m,
      x,
      y,
      z,
    );
    if (!r) o.scale.set(w, h, d);
    return o;
  }
  function rod(
    g: T.Object3D,
    x: number,
    y: number,
    z: number,
    rad: number,
    h: number,
    m: T.Material,
    top = rad,
  ) {
    const ratio = top / rad;
    const o = mesh(
      g,
      "rod" + ratio,
      () => new T.CylinderGeometry(ratio, 1, 1, low ? 12 : 24),
      m,
      x,
      y,
      z,
    );
    o.scale.set(rad, h, rad);
    return o;
  }
  function oval(
    g: T.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
  ) {
    const o = mesh(
      g,
      "oval",
      () => new T.SphereGeometry(1, low ? 12 : 24, low ? 8 : 14),
      m,
      x,
      y,
      z,
    );
    o.scale.set(w / 2, h / 2, d / 2);
    return o;
  }
  function prism(
    g: T.Object3D,
    p: Point[],
    y: number,
    h: number,
    m: T.Material,
    holes: Point[][] = [],
  ) {
    const ring = (pts: Point[]) => pts.map(([x, z]) => new T.Vector2(x, -z));
    const shape = new T.Shape(ring(p));
    shape.holes = holes.map((v) => new T.Path(ring(v)));
    const o = mesh(
      g,
      JSON.stringify([p, h, holes]),
      () => new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }),
      m,
      0,
      y,
      0,
    );
    o.rotation.x = -Math.PI / 2;
    return o;
  }
  function clear() {
    for (const list of [materials, textures, shapes]) {
      list.forEach((v) => v.dispose());
      list.clear();
    }
  }
  return { shapes, box, rod, oval, mat, prism, clear, textures };
}
export type Kit = ReturnType<typeof palette>;
export type Action = {
  item: Item;
  part: T.Object3D;
  type: "Door" | "Seat" | "TV" | "Light" | "Wardrobe";
  light?: T.PointLight;
};
export function furnish(
  i: Item,
  g: T.Group,
  kit: Kit,
  actions: Action[],
  tint: string,
) {
  const { box, rod, oval, mat, prism } = kit;
  const wood = mat("#976343", "Oak"),
    dark = mat("#253135"),
    brass = mat("#e3b56a", "Metal"),
    steel = mat("#bac6c6", "Metal"),
    white = mat("#f8f3e9", "Tile"),
    glass = mat("#91c7db", "Paint", 0.33);
  const fabric = mat(
      tint,
      i.finish && i.finish !== "Default" ? i.finish : "Fabric",
    ),
    main = mat(tint, i.finish && i.finish !== "Default" ? i.finish : "Oak");
  const a = i.asset,
    H = i.height || 1;
  const turn = i.rotation || 0,
    swap = turn % 180 !== 0;
  const w = swap ? i.h : i.w,
    d = swap ? i.w : i.h;
  g.rotation.y = (-turn * Math.PI) / 180;
  function b(
    x: number,
    y: number,
    z: number,
    A: number,
    B: number,
    C: number,
    m: T.Material,
    r = 0,
  ) {
    return box(g, x, y, z, A, B, C, m, r);
  }
  function c(
    x: number,
    y: number,
    z: number,
    R: number,
    h: number,
    m: T.Material,
    t = R,
  ) {
    return rod(g, x, y, z, R, h, m, t);
  }
  function ball(
    x: number,
    y: number,
    z: number,
    A: number,
    B: number,
    C: number,
    m: T.Material,
  ) {
    return oval(g, x, y, z, A, B, C, m);
  }
  const legs = (height: number, p = 0.04) => {
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        c(
          side * w * 0.404,
          height / 2,
          end * d * 0.38,
          p,
          height,
          wood,
          p * 0.82,
        );
  };
  if (i.kind === "Sofa") {
    legs(0.16);
    b(0, 0.23, 0, w, 0.26, d * 0.95, fabric, 0.1);
    b(0, 0.56, -d * 0.397, w * 0.96, 0.66, d * 0.21, fabric, 0.09).rotation.x =
      -0.13;
    for (const sign of [-1, 1])
      b(
        sign * (w / 2 - 0.096),
        0.415,
        0.015,
        0.19,
        0.55,
        d * 0.94,
        fabric,
        0.084,
      );
    const count = Math.max(1, Math.round(w / 0.79)),
      unit = (w - 0.34) / count;
    for (let n = 0; n < count; n++) {
      const x = (n - (count - 1) / 2) * unit;
      b(x, 0.402, d * 0.086, unit - 0.008, 0.195, d * 0.8, fabric, 0.08);
      b(
        x,
        0.68,
        -d * 0.258,
        unit - 0.008,
        0.51,
        d * 0.24,
        fabric,
        0.095,
      ).rotation.x = -0.15;
    }
    for (const side of [-1, 1]) {
      const pillow = b(
        side * w * 0.32,
        0.663,
        0.042,
        0.36,
        0.37,
        0.17,
        mat(side === 1 ? "#bf714b" : "#f1e0bf", "Fabric"),
        0.08,
      );
      pillow.rotation.set(-0.27, side * 0.25, side * 0.24);
    }
    actions.push({ item: i, part: g, type: "Seat" });
  } else if (i.kind === "Bed") {
    legs(0.22);
    b(0, 0.25, 0, w, 0.27, d, wood, 0.05);
    b(0, 0.62, -d * 0.465, w, 1, d * 0.09, fabric, 0.08);
    b(0, 0.45, 0.045, w * 0.985, 0.27, d * 0.92, white, 0.11);
    b(0, 0.59, d * 0.16, w * 1.01, 0.17, d * 0.7, fabric, 0.08);
    b(
      0,
      0.696,
      d * 0.28,
      w * 1.015,
      0.055,
      d * 0.2,
      mat("#e3c29c", "Fabric"),
      0.027,
    );
    for (const side of [-1, 1])
      b(
        w * 0.237 * side,
        0.652,
        -d * 0.282,
        w * 0.44,
        0.19,
        0.38,
        mat("#fff7ec", "Fabric"),
        0.095,
      ).rotation.x = 0.17;
  } else if (i.kind === "Table" || a === "desk") {
    const h = a === "desk" ? 0.76 : a ? H : 0.45;
    legs(h, 0.034);
    b(0, h, 0, w, 0.075, d, main, 0.034);
    if (a === "desk") {
      b(0, 1, -0.17, 0.045, 0.46, 0.04, dark);
      b(0, 1.14, -0.2, 0.66, 0.38, 0.05, dark, 0.022);
      b(0, 0.813, 0.14, 0.45, 0.024, 0.16, steel);
    } else {
      c(-w * 0.15, h + 0.054, 0, 0.136, 0.035, wood);
      c(-w * 0.15, h + 0.145, 0, 0.061, 0.18, white, 0.039);
    }
  } else if (a === "base-cabinets" || a === "wall-cabinets") {
    const wallCabinet = a === "wall-cabinets",
      bodyH = wallCabinet ? H : Math.max(0.62, H - 0.08),
      y = wallCabinet ? H * 0.5 : bodyH * 0.5;
    b(0, y, 0, w * 0.98, bodyH, d * 0.94, main, 0.025);
    const count = Math.max(2, Math.round(w / 0.58));
    for (let n = 0; n < count; n++) {
      const x = (n - (count - 1) / 2) * (w / count);
      b(x, y, d * 0.485, w / count - 0.025, bodyH * 0.94, 0.025, wood, 0.012);
      b(x + w / count * 0.34, y, d * 0.512, 0.025, 0.11, 0.025, brass, 0.012);
    }
    if (!wallCabinet) b(0, bodyH + 0.03, 0, w, 0.06, d, mat("#7c807a", "Stone"), 0.012);
  } else if (a === "granite-slab") {
    b(0, H * 0.92, 0, w, H * 0.14, d, mat(tint, "Stone"), 0.018);
    b(0, H * 0.46, 0, w * 0.92, H * 0.78, d * 0.82, mat("#a99987", "Stone"), 0.018);
  } else if (a === "cooktop") {
    b(0, H * 0.35, 0, w, H * 0.35, d, dark, 0.025);
    for (const x of [-w * 0.27, w * 0.27]) for (const z of [-d * 0.22, d * 0.22]) {
      c(x, H * 0.68, z, Math.min(w, d) * 0.17, H * 0.12, steel, Math.min(w, d) * 0.17);
      c(x, H * 0.76, z, Math.min(w, d) * 0.105, H * 0.04, dark, Math.min(w, d) * 0.105);
    }
  } else if (a === "chimney") {
    b(0, H * 0.18, 0, w, H * 0.22, d, steel, 0.035);
    b(0, H * 0.65, -d * 0.25, w * 0.48, H * 0.65, d * 0.42, steel, 0.025);
    b(0, H * 0.98, -d * 0.25, w * 0.28, H * 0.08, d * 0.32, dark, 0.012);
  } else if (a === "microwave") {
    b(0, H * 0.5, 0, w, H, d, steel, 0.035);
    b(-w * 0.04, H * 0.52, d * 0.515, w * 0.76, H * 0.62, 0.018, dark, 0.025);
    b(w * 0.4, H * 0.68, d * 0.53, w * 0.08, 0.035, 0.018, brass, 0.008);
  } else if (a === "air-conditioner") {
    b(0, H * 0.5, 0, w, H, d * 0.8, white, 0.06);
    b(0, H * 0.2, d * 0.405, w * 0.8, 0.025, 0.012, steel, 0.006);
    for (let n = 0; n < 7; n++) b((n - 3) * w * 0.1, H * 0.2, d * 0.42, 0.012, H * 0.09, 0.018, dark, 0.004);
  } else if (a === "curtains") {
    c(0, H * 0.96, 0, 0.018, w, steel).rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) {
      const panel = b(side * w * 0.24, H * 0.52, 0, w * 0.45, H * 0.9, d * 0.22, fabric, 0.04);
      for (let n = 1; n < 5; n++) b(side * w * (0.05 + n * 0.07), H * 0.52, d * 0.12, 0.018, H * 0.85, 0.018, mat("#ffffff", "Fabric", 0.3));
    }
  } else if (a === "bathroom-mirror") {
    b(0, H * 0.5, 0, w, H, d * 0.3, steel, 0.035);
    b(0, H * 0.5, d * 0.17, w * 0.92, H * 0.9, 0.014, mat("#8cb4b7", "Metal"), 0.025);
  } else if (a === "health-faucet") {
    c(0, H * 0.15, 0, 0.07, H * 0.2, steel);
    c(0, H * 0.5, 0, 0.018, H * 0.58, steel);
    c(0, H * 0.88, 0, 0.018, H * 0.14, steel);
    c(0, H * 0.91, d * 0.15, 0.035, 0.04, steel);
  } else if (a === "bathtub") {
    b(0, H * 0.42, 0, w, H * 0.8, d, white, 0.18);
    b(0, H * 0.66, 0, w * 0.79, H * 0.27, d * 0.75, mat("#b9c9c6", "Tile"), 0.12);
    c(w * 0.35, H * 0.68, -d * 0.3, 0.022, 0.5, steel);
    c(w * 0.35, H * 0.92, -d * 0.3, 0.075, 0.04, steel);
  } else if (i.kind === "Counter" || a === "basin") {
    const h = 0.87;
    b(0, h / 2, 0, w - 0.04, h, d - 0.055, main);
    const count = Math.ceil(w / 0.55);
    for (let n = 0; n < count; n++) {
      const x = w * ((n + 0.5) / count - 0.5);
      b(x, 0.46, d / 2 - 0.02, w / count - 0.01, 0.775, 0.035, main, 0.007);
      b(x, 0.785, d / 2 + 0.01, 0.16, 0.014, 0.026, brass);
    }
    b(0, h, 0, w, 0.076, d, mat("#ece7de", "Stone"), 0.015);
    if (a !== "island") {
      const x = a === "basin" ? 0 : -w * 0.22;
      b(x, 0.916, 0, 0.57, 0.022, 0.39, steel, 0.01);
      b(x, 0.931, 0, 0.5, 0.012, 0.31, dark, 0.005);
      c(x, 1.052, -0.217, 0.017, 0.3, steel);
      b(x, 1.2, -0.11, 0.032, 0.032, 0.23, steel, 0.015);
      c(x, 1.161, 0, 0.018, 0.09, steel);
      if (w > 1.45) {
        b(w * 0.25, 0.925, 0, 0.63, 0.033, 0.44, dark, 0.015);
        for (const side of [-1, 1])
          c(w * 0.25 + side * 0.15, 0.949, 0, 0.108, 0.017, steel);
      }
    }
  } else if (a === "kitchen-tap" || a === "bathroom-tap") {
    const radius = Math.min(w, d) * 0.19;
    c(0, 0.09, 0, radius, 0.08, steel);
    c(0, 0.34, 0, radius * 0.27, 0.46, steel);
    c(0, 0.55, -d * 0.11, radius * 0.27, d * 0.3, steel).rotation.x = Math.PI / 2;
    c(0, 0.49, -d * 0.25, radius * 0.25, 0.08, steel, 0.015);
    ball(0, 0.49, 0, radius * 1.7, 0.035, radius * 1.7, brass);
  } else if (["overhead-tank", "collection-tank", "sump"].includes(a || "")) {
    const underground = a === "sump";
    if (underground) {
      b(0, H * 0.5, 0, w, H, d, mat("#a99a80", "Stone"), 0.06);
      b(0, H * 0.94, 0, w * 0.72, 0.09, d * 0.72, steel, 0.025);
      b(0, H * 0.885, 0, w * 0.56, 0.025, d * 0.56, dark, 0.012);
    } else {
      c(0, H * 0.5, 0, Math.min(w, d) * 0.48, H * 0.88, mat(tint, "Paint"), Math.min(w, d) * 0.48);
      c(0, H * 0.94, 0, Math.min(w, d) * 0.48, 0.12, steel, Math.min(w, d) * 0.48);
      for (const side of [-1, 1])
        b(side * w * 0.26, H * 0.57, 0, 0.018, H * 0.61, d * 0.87, mat("#ffffff", "Paint", 0.35));
      c(w * 0.3, H * 0.12, 0, 0.045, 0.12, steel);
    }
  } else if (a === "roof-gutter") {
    b(0, 0.11, 0, w, 0.08, d, steel, 0.025);
    b(0, 0.04, d * 0.33, w, 0.1, d * 0.08, steel, 0.02);
    for (const x of [-0.38, 0, 0.38]) c(w * x, 0.02, 0, 0.025, 0.2, dark);
  } else if (a === "downpipe") {
    c(0, H / 2, 0, Math.min(w, d) * 0.39, H, mat(tint, "Metal"));
    for (const y of [0.15, 0.5, 0.85]) if (H > 0.7) b(w * 0.44, H * y, 0, 0.07, 0.08, d * 0.62, steel, 0.015);
  } else if (["leaf-filter", "first-flush", "filter-chamber", "water-pump"].includes(a || "")) {
    b(0, H * 0.48, 0, w * 0.86, H * 0.82, d * 0.86, mat(tint, "Metal"), 0.045);
    for (const side of [-1, 1]) {
      c(side * w * 0.5, H * 0.63, 0, Math.min(d, H) * 0.13, 0.1, steel, Math.min(d, H) * 0.13).rotation.z = Math.PI / 2;
      c(side * w * 0.5, H * 0.63, 0, 0.045, w * 0.13, steel).rotation.z = Math.PI / 2;
    }
    b(0, H * 0.12, 0, w * 0.7, 0.06, d * 0.7, dark, 0.018);
  } else if (a === "socket") {
    b(0, H * 0.5, 0, w, H, 0.035, white, 0.025);
    for (const x of [-w * 0.18, w * 0.18]) c(x, H * 0.52, 0.026, 0.018, H * 0.2, steel);
  } else if (a === "ceiling-light") {
    c(0, 0.015, 0, Math.min(w, d) * 0.5, 0.03, brass);
    ball(0, -0.015, 0, w * 0.68, 0.035, d * 0.68, mat("#ffe9b5", "Glow"));
  } else if (a === "ceiling-fan") {
    c(0, H * 0.35, 0, 0.07, H * 0.62, steel);
    c(0, H * 0.68, 0, 0.21, 0.12, steel);
    for (let n = 0; n < 3; n++) {
      const blade = b(0, H * 0.67, 0.37, 0.15, 0.035, 0.74, main, 0.045);
      blade.rotation.y = (n * Math.PI * 2) / 3;
    }
  } else if (a === "tv") {
    b(0, 0.23, 0, w, 0.4, d, wood, 0.02);
    b(0, 0.5, 0, 0.23, 0.2, 0.08, dark);
    b(0, 1.04, 0, w * 0.96, 0.97, 0.08, dark, 0.028);
    const screen = b(0, 1.04, -0.045, w * 0.933, 0.918, 0.014, mat("#142029"));
    b(0, 1.04, 0.045, w * 0.933, 0.918, 0.014, mat("#142029")).name = "reverse";
    actions.push({ item: i, part: screen, type: "TV" });
  } else if (a === "lamp" || a === "diya") {
    const h = a === "lamp" ? 1.6 : 0.84;
    c(0, 0.03, 0, w * 0.41, 0.06, brass);
    c(0, h * 0.43, 0, 0.022, h * 0.84, brass);
    if (a === "lamp")
      c(0, 1.426, 0, w * 0.5, 0.34, mat("#ffe2ad", "Fabric"), w * 0.36);
    else {
      c(0, 0.68, 0, 0.056, 0.09, brass, 0.153);
      ball(0, 0.77, 0, 0.045, 0.14, 0.045, mat("#ffb333", "Glow"));
    }
    const l = new T.PointLight(0xffc985, 0, 5);
    l.position.y = h - 0.23;
    g.add(l);
    actions.push({ item: i, part: g, type: "Light", light: l });
  } else if (a === "fridge" || a === "wardrobe") {
    const m = a === "fridge" ? steel : main;
    b(0, H * 0.5, 0, w, H, d * 0.87, m, 0.026);
    for (const side of [-1, 1]) {
      const door = b(
        side * w * 0.25,
        H * 0.5,
        d * 0.46,
        w * 0.494,
        H - 0.04,
        d * 0.1,
        m,
        0.02,
      );
      box(door, -side * w * 0.18, 0, 0.07, 0.023, 0.43, 0.035, brass);
      if (side === 1) actions.push({ item: i, part: door, type: "Wardrobe" });
    }
  } else if (a === "toilet") {
    b(0, 0.46, -d * 0.34, w * 0.8, 0.65, d * 0.28, white, 0.07);
    c(0, 0.165, 0, w * 0.28, 0.33, white, w * 0.35);
    ball(0, 0.32, 0.067, w * 0.9, 0.32, d * 0.79, white);
    ball(0, 0.463, 0.067, w * 0.63, 0.04, d * 0.54, mat("#849c9e"));
  } else if (a === "shower") {
    b(0, 0.05, 0, w, 0.1, d, white);
    for (const side of [-1, 1]) b(side * w * 0.49, 1, 0, 0.024, 2, d, glass);
    b(0, 1, -d * 0.47, w, 2, 0.024, glass);
    c(0, 1.22, -d * 0.4, 0.02, 1.64, steel);
    b(0, 2, -0.2, 0.03, 0.03, 0.37, steel);
    c(0, 1.98, 0, 0.13, 0.045, steel);
  } else if (a === "mandir") {
    b(0, 0.26, 0, w, 0.52, d, wood, 0.024);
    b(0, 1, -d * 0.44, w, 1.52, 0.08, main);
    for (const s of [-1, 1]) {
      c(w * 0.41 * s, 1.03, d * 0.35, 0.054, 1.05, wood);
      for (const y of [0.57, 1.42, 1.5])
        c(w * 0.41 * s, y, d * 0.35, 0.075, 0.065, brass);
      c(w * 0.24 * s, 0.68, 0, 0.035, 0.33, brass);
      c(w * 0.24 * s, 0.84, 0, 0.024, 0.066, brass, 0.086);
    }
    for (let j = 0; j < 4; j++)
      b(
        0,
        1.58 + j * 0.09,
        0,
        w * (1 - j * 0.19),
        0.09,
        d * (1 - j * 0.13),
        j % 2 ? brass : wood,
        0.018,
      );
    ball(0, 1.95, 0, 0.13, 0.15, 0.13, brass);
  } else if (a === "treadmill") {
    b(0, 0.14, 0, w, 0.21, d, dark, 0.07);
    b(0, 0.238, 0, w * 0.78, 0.04, d * 0.96, mat("#556163"));
    for (const s of [-1, 1])
      b(w * 0.43 * s, 0.72, -d * 0.35, 0.064, 1.23, 0.075, steel).rotation.x =
        0.18;
    b(0, 1.27, -d * 0.3, w, 0.22, 0.34, dark, 0.065).rotation.x = 0.33;
  } else if (a === "weights") {
    for (let j = 0; j < 2; j++) {
      const y = 0.29 + j * 0.38;
      b(0, y, 0, w, 0.07, d, steel);
      for (let k = -2; k <= 2; k++) {
        const x = k * w * 0.19;
        c(x, y + 0.11, 0, 0.025, 0.36, steel).rotation.x = Math.PI / 2;
        for (const sign of [-1, 1])
          c(x, y + 0.11, 0.13 * sign, 0.088, 0.085, dark).rotation.x =
            Math.PI / 2;
      }
    }
    legs(0.7);
  } else if (a === "car") {
    b(0, 0.56, 0, w, 0.67, d, mat(tint), 0.24);
    b(0, 1, -0.16, w * 0.89, 0.77, d * 0.59, mat("#243c48"), 0.33);
    b(0, 1.35, -0.23, w * 0.78, 0.099, d * 0.41, mat(tint), 0.05);
    for (const s of [-1, 1]) {
      b(w * 0.33 * s, 0.63, d * 0.489, 0.38, 0.16, 0.06, white, 0.03);
      for (const j of [-1, 1]) {
        c(w * 0.46 * s, 0.339, j * d * 0.31, 0.33, 0.21, dark).rotation.z =
          Math.PI / 2;
        c(w * 0.519 * s, 0.339, j * d * 0.31, 0.19, 0.04, steel).rotation.z =
          Math.PI / 2;
      }
    }
  } else if (a === "plant") {
    c(0, 0.22, 0, 0.18, 0.44, main, 0.25);
    for (let j = 0; j < 12; j++) {
      const angle = j * 2.4;
      ball(
        0.18 * Math.sin(angle),
        0.73 + j * 0.027,
        0.18 * Math.cos(angle),
        0.16,
        0.86,
        0.09,
        mat(j % 2 ? "#376950" : "#7d9753"),
      ).rotation.set(Math.cos(angle) * 0.63, angle, -Math.sin(angle) * 0.63);
    }
  } else if (a === "stool") {
    legs(0.45);
    c(0, 0.46, 0, w * 0.5, 0.071, main);
    actions.push({ item: i, part: g, type: "Seat" });
  } else if (a === "cylinder" || a === "cone") {
    c(0, H / 2, 0, w / 2, H, main, a === "cone" ? 0 : w / 2).scale.z = d / 2;
  } else if (a === "sphere") ball(0, H / 2, 0, w, H, d, main);
  else if (i.profile?.length)
    prism(
      g,
      i.profile.map(([x, y]) => [(x - 0.5) * w, (y - 0.5) * d]),
      0,
      H,
      main,
    );
  else b(0, H / 2, 0, w, H, d, a === "mat" ? fabric : main, 0.015);
}
