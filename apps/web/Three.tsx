import { useEffect, useState, useRef } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { type View } from "./model";
import { palette, type Action } from "./meshes";
import { construct, apply, modes } from "./building";
import { walkEngine, type Position } from "./walk";
import { elevation } from "./design";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Sun,
  Moon,
} from "lucide-react";
export default function Scene(
  v: View & {
    floor: number;
    mode: string;
    changeMode: (s: string) => void;
    projectId: string;
  },
) {
  const { floor, mode, changeMode, projectId, model: m } = v,
    walk = mode === "Walk";
  const el = useRef<HTMLDivElement>(null),
    renderer = useRef<T.WebGLRenderer | null>(null),
    last = useRef<{ mode: string; pose: number[] }>({ mode: "", pose: [] });
  const [style, setStyle] = useState("Clay");
  const [night, dusk] = useState(false),
    [gap, explode] = useState(2.4),
    [quality, preset] = useState("Performance"),
    [error, fail] = useState(""),
    [stats, show] = useState(false),
    [reset, refresh] = useState(0);
  const key = "tour-" + projectId,
    states = useRef<Record<string, boolean>>(
      JSON.parse(localStorage.getItem(key) || "{}"),
    );
  const position = useRef<Position>({
      x: NaN,
      z: 0,
      yaw: Math.PI,
      pitch: 0,
      f: floor,
      seat: "",
    }),
    keys = useRef(new Set<string>()),
    speed = useRef(2);
  const hud = useRef<HTMLDivElement>(null),
    info = useRef<HTMLDivElement>(null),
    dot = useRef<SVGCircleElement>(null);
  const [near, offer] = useState<{ label: string; id: string }[]>([]),
    [current, where] = useState(floor);
  const operate = useRef<(id: string) => void>(() => {}),
    jump = useRef<(id: string, f: number) => void>(() => {});
  useEffect(
    () => () => {
      renderer.current?.dispose();
      renderer.current?.forceContextLoss();
    },
    [],
  );
  useEffect(() => {
    const element = el.current!,
      low = quality === "Performance";
    let r: T.WebGLRenderer;
    try {
      r = renderer.current ??= new T.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      fail("WebGL 2 unavailable. Use Plan to edit.");
      return;
    }
    element.appendChild(r.domElement);
    r.setPixelRatio(
      low
        ? walk
          ? 0.72
          : 1
        : Math.min(devicePixelRatio, quality === "Ultra" ? 2 : 1.35),
    );
    r.shadowMap.enabled = !low || mode === "Exterior";
    r.shadowMap.type = T.PCFShadowMap;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.15;
    const kit = palette(low);
    const { scene, groups, actions, sun } = construct(
      v,
      mode,
      floor,
      gap,
      kit,
      night,
      states.current,
      style,
    );
    if (quality === "Ultra") sun.shadow.mapSize.set(2048, 2048);
    const c = new T.PerspectiveCamera(walk ? 72 : 38, 1, 0.035, 1200);
    const H =
      mode === "Dollhouse"
        ? 2
        : elevation(m, m.floors) -
          m.base +
          (mode === "Exploded" ? gap * (m.floors - 1) : 0);
    const center = new T.Vector3(m.width / 2, m.base + H * 0.42, m.depth / 2);
    const control = walk ? null : new OrbitControls(c, r.domElement);
    let frame = 0,
      count = 0,
      stamp = performance.now(),
      fps = 0;
    function render() {
      r.render(scene, c);
      count++;
      const now = performance.now();
      if (now - stamp > 1000) {
        fps = Math.round((count * 1000) / (now - stamp));
        stamp = now;
        count = 0;
      }
      if (info.current)
        info.current.textContent = [
          walk ? fps + " FPS" : "On demand",
          r.info.render.calls + " calls",
          r.info.render.triangles.toLocaleString() + " triangles",
          kit.textures.size + " maps",
        ].join(" · ");
    }
    function fit() {
      const l = Math.max(m.width, m.depth, H * 1.25);
      const offset =
        mode === "Front"
          ? new T.Vector3(0, 0, -1)
          : mode === "Side"
            ? new T.Vector3(1, 0, 0)
            : mode === "Exterior"
              ? new T.Vector3(-1, 0.29, -0.76)
              : new T.Vector3(
                  0.53,
                  mode === "Dollhouse" ? 1.32 : 0.84,
                  mode === "Stacked" ? -1 : 1,
                );
      c.position
        .copy(center)
        .addScaledVector(
          offset.normalize(),
          l * (mode === "Exploded" ? 2.22 : mode === "Exterior" ? 1.57 : 1.89),
        );
      // Fit the projected building envelope even in a narrow split pane.
      const right = new T.Vector3().crossVectors(c.up, offset).normalize();
      const up = new T.Vector3().crossVectors(offset, right);
      const slope = Math.tan(T.MathUtils.degToRad(c.fov / 2));
      let distance = c.position.distanceTo(center);
      for (const x of [-0.5, m.width + 0.5])
        for (const z of [-0.5, m.depth + 0.5])
          for (const y of [m.base - 0.4, m.base + H]) {
            const corner = new T.Vector3(x, y, z).sub(center);
            distance = Math.max(
              distance,
              corner.dot(offset) +
                (1.06 *
                  Math.max(
                    Math.abs(corner.dot(right)) / c.aspect,
                    Math.abs(corner.dot(up)),
                  )) /
                  slope,
            );
          }
      c.position.copy(center).addScaledVector(offset, distance);
      control?.target.copy(center);
    }
    if (control) {
      control.maxPolarAngle = Math.PI * 0.499;
      control.enableDamping = false;
      control.addEventListener("change", render);
    }
    let first = true;
    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = element;
      if (!h || !w) return;
      r.setSize(w, h);
      c.aspect = w / h;
      c.updateProjectionMatrix();
      if (control && first) {
        if (last.current.mode === mode && last.current.pose.length && !reset) {
          c.position.fromArray(last.current.pose);
          control.target.fromArray(last.current.pose, 3);
        } else fit();
        control.update();
        first = false;
      } else if (control) {
        fit();
        control.update();
      }
      render();
    });
    resize.observe(element);
    const camera = position.current;
    if (!walk) {
      camera.x = NaN;
      camera.f = floor;
      camera.seat = "";
    }
    let pointer: number[] = [];
    const canvas = r.domElement;
    canvas.onpointerdown = (e) => {
      pointer = [e.clientX, e.clientY];
      if (walk) canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (!walk || (!pointer.length && document.pointerLockElement !== canvas))
        return;
      const dx = document.pointerLockElement
          ? e.movementX
          : e.clientX - pointer[0],
        dy = document.pointerLockElement ? e.movementY : e.clientY - pointer[1];
      camera.yaw -= dx * 0.004;
      camera.pitch = Math.max(-1.4, Math.min(1.4, camera.pitch - dy * 0.004));
      pointer = [e.clientX, e.clientY];
    };
    canvas.onpointerup = (e) => {
      if (
        !walk &&
        Math.hypot(pointer[0] - e.clientX, pointer[1] - e.clientY) < 5
      ) {
        const ray = new T.Raycaster();
        ray.setFromCamera(
          new T.Vector2(
            (e.offsetX / element.clientWidth) * 2 - 1,
            1 - (e.offsetY / element.clientHeight) * 2,
          ),
          c,
        );
        let o: T.Object3D | null =
          ray.intersectObjects(scene.children, true)[0]?.object || null;
        while (o && !v.items.some((i) => i.id === o?.name)) o = o.parent;
        v.select(o?.name || "");
      }
      pointer = [];
    };
    canvas.onpointercancel = () => {
      pointer = [];
    };
    const down = (e: KeyboardEvent) => {
      if (
        !walk ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLInputElement
      )
        return;
      if (e.code === "Escape") changeMode("Dollhouse");
      if (e.code === "KeyE" && !e.repeat) operate.current("");
      keys.current.add(e.code);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.code),
      blur = () => keys.current.clear();
    if (walk) {
      const player = walkEngine(
        m,
        c,
        actions,
        states.current,
        camera,
        keys.current,
      );
      if (!Number.isFinite(camera.x))
        fail("Draw a room with free space, or choose another landing.");
      jump.current = (id, f) => {
        if (!player.jump(id, f)) fail("No clear landing in this room");
        else fail("");
      };
      let previous = "",
        pose = "",
        now = performance.now();
      const verbs = (a: Action) =>
        a.type === "Seat"
          ? camera.seat
            ? "Stand"
            : "Sit"
          : a.type === "Door" || a.type === "Wardrobe"
            ? states.current[a.item.id]
              ? "Close"
              : "Open"
            : states.current[a.item.id]
              ? "Switch off"
              : "Switch on";
      const animations = new Map<Action, number>();
      operate.current = (id) => {
        const candidates = player.nearby();
        const ray = new T.Raycaster();
        ray.setFromCamera(new T.Vector2(0, 0), c);
        const hits = ray.intersectObjects(scene.children, true);
        let target: T.Object3D | null = hits[0]?.object || null;
        while (target && !candidates.some((q) => q.item.id === target?.name))
          target = target.parent;
        const a = id
          ? candidates.find((t) => t.item.id === id)
          : candidates.find((q) => q.item.id === target?.name) || candidates[0];
        if (!a || !player.action(a)) return;
        pose = "";
        if (a.type !== "Seat") {
          animations.set(a, performance.now());
          localStorage.setItem(key, JSON.stringify(states.current));
        }
      };
      const loop = () => {
        const t = performance.now();
        if (!Number.isFinite(camera.x)) {
          frame = requestAnimationFrame(loop);
          return;
        }
        const lastFrame = pose;
        let delta = Math.min(0.25, (t - now) / 1000);
        while (delta > 0.032) {
          player.update(0.032, speed.current);
          delta -= 0.032;
        }
        const room = player.update(delta, speed.current);
        now = t;
        pose = [
          camera.x,
          camera.z,
          camera.f,
          camera.yaw,
          camera.pitch,
          camera.seat,
        ].join("/");
        if (lastFrame === pose && !animations.size) {
          frame = requestAnimationFrame(loop);
          return;
        }
        groups.forEach((g, j) => (g.visible = Math.abs(camera.f - j) <= 1));
        if (hud.current)
          hud.current.textContent =
            m.levels[camera.f].name +
            " · " +
            room +
            " · " +
            (((Math.round((-camera.yaw * 180) / Math.PI) % 360) + 360) % 360) +
            "°";
        if (dot.current) {
          dot.current.setAttribute("cx", String(camera.x));
          dot.current.setAttribute("cy", String(camera.z));
        }
        const list = player.nearby().map((a) => ({
          id: a.item.id,
          label: verbs(a) + " · " + a.item.name,
        }));
        const hash = JSON.stringify(list) + camera.f;
        if (previous !== hash) {
          offer(list);
          previous = hash;
          where(camera.f);
        }
        animations.forEach((start, a) => {
          const k = Math.min(1, (t - start) / 370);
          apply(a, states.current[a.item.id] ? k : 1 - k, kit);
          if (k === 1) animations.delete(a);
        });
        render();
        frame = requestAnimationFrame(loop);
      };
      loop();
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      cancelAnimationFrame(frame);
      blur();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      if (control)
        last.current = {
          mode,
          pose: [...c.position.toArray(), ...control.target.toArray()],
        };
      control?.dispose();
      resize.disconnect();
      sun.shadow.dispose();
      kit.clear();
      r.renderLists.dispose();
      canvas.remove();
    };
  }, [
    v.model,
    v.items,
    v.marks,
    v.selected,
    mode,
    floor,
    gap,
    quality,
    style,
    night,
    reset,
  ]);
  return (
    <>
      <div className="canvas" ref={el} />
      <div className="sceneBar">
        {walk ? (
          <>
            <button onClick={() => changeMode("Dollhouse")}>Exit tour</button>
            <select
              aria-label="Teleport to room"
              value=""
              onChange={(e) => {
                jump.current(e.target.value, current);
                e.target.blur();
              }}
            >
              <option value="">Teleport to room</option>
              {m.items
                .filter(
                  (i) =>
                    i.kind === "Room" ||
                    (i.kind === "Stair" && i.floor < m.floors - 1),
                )
                .map((i) => (
                  <option value={i.id} key={i.id}>
                    {m.levels[i.floor].name} · {i.name}
                  </option>
                ))}
            </select>
            <button
              onClick={() =>
                renderer.current?.domElement
                  .requestPointerLock()
                  ?.catch(() => fail("Drag to look instead"))
              }
            >
              Mouse look
            </button>
            <label>
              Speed{" "}
              <input
                type="range"
                min=".6"
                max="3.5"
                step=".1"
                defaultValue={speed.current}
                onChange={(e) => (speed.current = +e.target.value)}
              />
            </label>
          </>
        ) : (
          <>
            <select
              aria-label="3D view"
              value={mode}
              onChange={(e) => changeMode(e.target.value)}
            >
              {modes.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            {mode === "Exploded" && (
              <label>
                Gap {gap} m
                <input
                  aria-label="Explosion distance"
                  type="range"
                  min="0"
                  max="6"
                  step=".2"
                  value={gap}
                  onChange={(e) => explode(+e.target.value)}
                />
              </label>
            )}
            <button
              onClick={() => {
                last.current.pose = [];
                refresh(reset + 1);
              }}
            >
              Fit
            </button>
          </>
        )}
        {mode === "Exterior" && (
          <select
            aria-label="Illustrative roof"
            value={style}
            onChange={(e) => setStyle(e.target.value)}
          >
            {["Clay", "Slate", "Flat"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        <button aria-label="Day or night" onClick={() => dusk(!night)}>
          {night ? <Sun /> : <Moon />}
        </button>
        <select
          aria-label="Quality"
          value={quality}
          onChange={(e) => preset(e.target.value)}
        >
          <option>Performance</option>
          <option>Balanced</option>
          <option>Ultra</option>
        </select>
        <button onClick={() => show(!stats)}>Stats</button>
      </div>
      {mode === "Exterior" && (
        <small className="float">
          Illustrative roof, surrounds and landscape · excluded from BOQ
        </small>
      )}
      {error && <div className="float error">{error}</div>}
      <div className="coords" hidden={!stats} ref={info} />
      {mode === "Exploded" && (
        <div className="levelLegend">
          {m.levels
            .map((l, j) => (
              <div key={l.id}>
                {l.name} · {elevation(m, j).toFixed(2)} m
              </div>
            ))
            .reverse()}
        </div>
      )}
      {walk && (
        <>
          <div className="minimap">
            <svg viewBox={"0 0 " + m.width + " " + m.depth}>
              {m.items
                .filter(
                  (i) =>
                    i.floor === current &&
                    ["Room", "Wall", "Door"].includes(i.kind),
                )
                .map((i) => (
                  <rect
                    key={i.id}
                    x={i.x}
                    y={i.y}
                    width={i.w}
                    height={i.h}
                    fill={i.kind === "Wall" ? "#243b39" : "#e6ece7"}
                  />
                ))}
              <circle r=".28" fill="#ec6230" ref={dot} />
            </svg>
            <div ref={hud} />
          </div>
          <div className="dpad">
            {[ArrowUp, ArrowLeft, ArrowDown, ArrowRight].map((Icon, j) => {
              const code = ["KeyW", "KeyA", "KeyS", "KeyD"][j];
              return (
                <button
                  key={code}
                  aria-label={code}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    keys.current.add(code);
                  }}
                  onLostPointerCapture={() => keys.current.delete(code)}
                  onPointerUp={() => keys.current.delete(code)}
                >
                  <Icon />
                </button>
              );
            })}
          </div>
          <div className="prompts">
            <small>WASD · Shift to sprint · Drag to look · Esc to exit</small>
            {near.map((a, j) => (
              <button
                className="primary"
                key={a.id}
                onClick={() => operate.current(a.id)}
              >
                {j === 0 ? "E · " : ""}
                {a.label}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
