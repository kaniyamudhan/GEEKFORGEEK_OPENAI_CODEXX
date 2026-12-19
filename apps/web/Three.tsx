import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { type View, service, opening, color } from "./model";
export default function Scene({ model, items, selected, select, marks }: View) {
  const ref = useRef<HTMLDivElement>(null),
    cameraState = useRef<number[]>([]);
  const renderer = useRef<T.WebGLRenderer | null>(null);
  useEffect(
    () => () => {
      renderer.current?.dispose();
      renderer.current?.forceContextLoss();
      renderer.current = null;
    },
    [],
  );
  const [error, setError] = useState(false),
    [cut, setCut] = useState(true);
  useEffect(() => {
    const el = ref.current!;
    let r: T.WebGLRenderer;
    try {
      r = renderer.current ??= new T.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      setError(true);
      return;
    }
    el.appendChild(r.domElement);
    const s = new T.Scene(),
      c = new T.PerspectiveCamera(38, 1, 0.05, 1000);
    const { width: w, depth: d } = model;
    const L = Math.max(w, d);
    const controls = new OrbitControls(c, r.domElement);
    controls.target.set(w / 2, 0, d / 2);
    c.position.set(w / 2 + L * 0.65, L * 1.32, d / 2 + L * 0.9);
    if (cameraState.current.length) {
      c.position.fromArray(cameraState.current);
      controls.target.fromArray(cameraState.current, 3);
    }
    controls.maxPolarAngle = 1.53;
    controls.update();
    s.background = new T.Color("#e5ebe8");
    const sun = new T.DirectionalLight(0xfff4de, 2.4);
    sun.position.set(-6, 12, 9);
    s.add(sun, new T.HemisphereLight(0xffffff, 0xc4d6d5, 2));
    let id = "";
    function box(
      x: number,
      y: number,
      z: number,
      a: number,
      b: number,
      h: number,
      tint: string,
    ) {
      const mesh = new T.Mesh(
        new T.BoxGeometry(a, h, b),
        new T.MeshStandardMaterial({ color: tint, roughness: 0.79 }),
      );
      mesh.position.set(x + a / 2, z + h / 2, y + b / 2);
      mesh.name = id;
      s.add(mesh);
      return mesh;
    }
    box(-0.18, -0.18, -0.26, w + 0.36, d + 0.36, 0.25, "#96b2a5");
    for (const i of items) {
      id = i.id;
      const { x, y, w: a, h: b, kind: k } = i,
        t = selected === id ? "#ffb043" : marks[id] || color(i);
      if (service(i)) {
        const len = Math.hypot(a, b);
        const run = box(
          x + a / 2 - len / 2,
          y + b / 2 - 0.05,
          cut ? 1.4 : 3.1,
          len,
          0.1,
          0.1,
          t,
        );
        run.rotation.y = -Math.atan2(b, a);
      } else if (k === "Wall") {
        const horizontal = a >= b,
          H = cut ? 1.1 : 3;
        function slice(start: number, end: number, z: number, height: number) {
          if (end - start > 0.001 && height > 0)
            box(
              horizontal ? start : x,
              horizontal ? y : start,
              z,
              horizontal ? end - start : a,
              horizontal ? b : end - start,
              height,
              marks[id] || (selected === id ? t : "#e1dace"),
            );
        }
        let last = horizontal ? x : y;
        for (const o of items
          .filter((o) => o.parent === id && opening(o))
          .sort((u, v) => (horizontal ? u.x - v.x : u.y - v.y))) {
          const start = horizontal ? o.x : o.y,
            end = start + (horizontal ? o.w : o.h);
          slice(last, start, 0, H);
          slice(start, end, 2.1, H - 2.1);
          if (o.kind === "Window") slice(start, end, 0, 0.9);
          last = end;
        }
        slice(last, horizontal ? x + a : y + b, 0, H);
      } else if (k === "Window") box(x, y, 0.9, a, b, cut ? 0.2 : 1.2, t);
      else if (k === "Door")
        box(x, y, 0, a, b, cut ? 0.04 : 2.1, marks[id] || "#a1714c");
      else if (k === "Room") box(x, y, 0, a, b, 0.035, t);
      else if (k === "Column") box(x, y, 0, a, b, cut ? 1.25 : 3, t);
      else {
        box(x, y, 0.04, a, b, k === "Counter" ? 0.86 : 0.42, t);
        if (k === "Bed") {
          box(x + 0.03, y + 0.03, 0.46, a - 0.06, b - 0.06, 0.15, "#fff8ec");
          box(x + 0.1, y + 0.1, 0.61, a - 0.2, 0.37, 0.1, "#e2d7cc");
        }
        if (k === "Sofa") {
          box(x, y, 0.46, a, 0.18, 0.4, t);
          for (const dx of [0, a - 0.15])
            box(x + dx, y, 0.46, 0.15, b, 0.18, t);
        }
      }
    }
    const render = () => r.render(s, c);
    const obs = new ResizeObserver(() => {
      if (el.clientHeight) {
        r.setSize(el.clientWidth, el.clientHeight);
        c.aspect = el.clientWidth / el.clientHeight;
        c.updateProjectionMatrix();
        render();
      }
    });
    obs.observe(el);
    controls.addEventListener("change", render);
    let start = [0, 0];
    r.domElement.onpointerdown = (e) => {
      start = [e.clientX, e.clientY];
    };
    r.domElement.onclick = (e) => {
      if (Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 4) return;
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          (e.offsetX / el.clientWidth) * 2 - 1,
          1 - (e.offsetY / el.clientHeight) * 2,
        ),
        c,
      );
      select(ray.intersectObjects(s.children)[0]?.object.name || "");
    };
    return () => {
      cameraState.current = [
        ...c.position.toArray(),
        ...controls.target.toArray(),
      ];
      obs.disconnect();
      controls.dispose();
      s.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      r.renderLists.dispose();
      r.domElement.remove();
    };
  }, [model, items, selected, cut, marks]);
  return (
    <>
      <div className="canvas" ref={ref}>
        {error && "WebGL 2 unavailable. Use Plan view."}
      </div>
      <button className="float" onClick={() => setCut(!cut)}>
        {cut ? "Full height" : "Cutaway"}
      </button>
    </>
  );
}
