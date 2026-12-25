import { type Point } from "./model";
import {
  footprint,
  roomArea,
  measure,
  bounds,
  area,
  perimeter,
} from "./design";
import { getAsset } from "./Library";
import {
  Stage,
  Layer,
  Rect,
  Circle,
  Text,
  Group,
  Line,
  Arc,
} from "react-konva";
import { useRef, useState, useLayoutEffect } from "react";
import type Konva from "konva";
import { type View, type Model, type Item, service, color } from "./model";
const snap = (v: number) => Math.round(v * 10) / 10;
const sizes: Record<string, number[]> = {
  Bed: [1.4, 2],
  Table: [1.2, 0.7],
  Counter: [1.8, 0.6],
  Sofa: [1.8, 0.8],
  Column: [0.3, 0.3],
};
export default function Plan({
  model: m,
  items,
  selected,
  select,
  marks,
  currentFloor,
  tool,
  edit,
  finish,
}: View & {
  currentFloor: number;
  tool: string;
  edit: (m: Model) => void;
  finish: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [[W, H], resize] = useState([600, 600]),
    [zoom, z] = useState(1),
    [pan, setPan] = useState({ x: 0, y: 0 });
  const [start, set] = useState<number[]>([]),
    [point, at] = useState([0, 0]);
  useLayoutEffect(() => {
    let el = ref.current!,
      o = new ResizeObserver(() => resize([el.clientWidth, el.clientHeight]));
    resize([el.clientWidth, el.clientHeight]);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const [vertices, points] = useState<Point[]>([]),
    [lineEnd, end] = useState<number[]>([]);
  const sketch = ["Plot", "Polygon", "Extrude"].includes(tool);
  const preset = getAsset(tool);
  const locked = m.levels[currentFloor].locked;
  const S = Math.max(
    1,
    Math.min((W - 76) / m.width, (H - 76) / m.depth) * zoom,
  );
  const pos = (e: Konva.KonvaEventObject<Event>) => {
    const stage = e.target.getStage()!,
      p = stage.getRelativePointerPosition()!;
    return [snap(p.x / S), snap(p.y / S)];
  };
  function complete() {
    if (vertices.length < 3 || !area(vertices)) return;
    if (tool === "Plot") edit({ ...m, boundary: vertices });
    else {
      const id = crypto.randomUUID();
      edit({
        ...m,
        items: [
          ...m.items,
          {
            id,
            kind: tool === "Polygon" ? "Room" : "Asset",
            asset: tool === "Polygon" ? "" : "extrude",
            name: tool === "Polygon" ? "Room" : "Custom solid",
            ...bounds(vertices),
            floor: currentFloor,
            parent: null,
            height: 1,
            color: "#daa678",
            state: "Planned",
          },
        ],
      });
      select(id);
    }
    finish();
  }
  function draw(p: number[], host?: Item, key = tool) {
    const spec = getAsset(key);
    if (spec && !["Door", "Window"].includes(spec.kind)) {
      const [x, y] = p,
        id = crypto.randomUUID(),
        { kind, asset, name, w, h, height, color } = spec;
      const room = items.find(
        (i) =>
          i.kind === "Room" &&
          i.x <= x &&
          i.y <= y &&
          i.x + i.w >= x + w &&
          i.y + i.h >= y + h,
      );
      edit({
        ...m,
        items: [
          ...m.items,
          {
            id,
            kind,
            asset,
            name,
            w,
            h,
            height,
            color,
            x,
            y,
            floor: currentFloor,
            state: "Planned",
            parent: room?.id || null,
          },
        ],
      });
      select(id);
      finish();
      return;
    }
    const openingKind = spec?.kind || tool;
    let [x, y] = start.length ? start : p,
      [w, h] = [p[0] - x, p[1] - y];
    if (sizes[tool]) [w, h] = sizes[tool];
    else if (["Door", "Window"].includes(openingKind)) {
      if (host?.kind !== "Wall") {
        let nearest = 0.151;
        for (const wall of items) {
          if (wall.kind !== "Wall") continue;
          const distance = Math.hypot(Math.max(wall.x-x, x-wall.x-wall.w, 0), Math.max(wall.y-y, y-wall.y-wall.h, 0));
          if (distance < nearest) { nearest = distance; host = wall; }
        }
      }
      if (host?.kind !== "Wall") return;
      const size = spec?.w || (openingKind === "Door" ? 0.9 : 1.2);
      if (host.w >= host.h) {
        w = size;
        h = host.h;
        y = host.y;
        x = Math.max(host.x, Math.min(host.x + host.w - w, x - w / 2));
      } else {
        h = size;
        w = host.w;
        x = host.x;
        y = Math.max(host.y, Math.min(host.y + host.h - h, y - h / 2));
      }
    } else if (!start.length || Math.hypot(w, h) < 0.1) return;
    else if (["Room", "Wall"].includes(tool)) {
      x = Math.min(x, p[0]);
      y = Math.min(y, p[1]);
      w = Math.abs(w);
      h = Math.abs(h);
      if (tool === "Wall") {
        if (w >= h) h = 0.15;
        else w = 0.15;
      }
      if (!w || !h) return;
    }
    const i = {
      x,
      y,
      w,
      h,
      kind: openingKind,
      asset: spec?.asset || "",
      name: spec?.name || openingKind,
      id: crypto.randomUUID(),
      state: "Planned",
      parent:
        ["Door", "Window"].includes(openingKind) ||
        (tool !== "Column" && host?.kind === "Room")
          ? host?.id || null
          : null,
      floor: Number(ref.current!.dataset.floor),
      color: tool === "Room" ? "#f8efdf" : "#cda576",
    };
    edit({ ...m, items: [...m.items, i] });
    select(i.id);
    finish();
  }
  function move(i: Item, dx: number, dy: number) {
    edit({
      ...m,
      items: m.items.map((j) =>
        j.id === i.id || j.parent === i.id
          ? j.parent === i.id && service(j)
            ? { ...j, w: j.w + dx, h: j.h + dy }
            : { ...j, x: j.x + dx, y: j.y + dy }
          : j,
      ),
    });
  }
  const line = (points: number[], stroke = "#b9c9c5") => (
    <Line points={points} stroke={stroke} strokeWidth={1} />
  );
  return (
    <div
      className="canvas"
      ref={ref}
      data-floor={currentFloor}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (locked) return;
        const key = e.dataTransfer.getData("text/plain");
        if (!getAsset(key)) return;
        const rect = e.currentTarget.getBoundingClientRect();
        draw(
          [
            snap((e.clientX - rect.left - (W - m.width * S) / 2 - pan.x) / S),
            snap((e.clientY - rect.top - (H - m.depth * S) / 2 - pan.y) / S),
          ],
          undefined,
          key,
        );
      }}
    >
      <Stage
        width={W}
        height={H}
        x={(W - m.width * S) / 2 + pan.x}
        y={(H - m.depth * S) / 2 + pan.y}
        draggable={tool === "Pan"}
        onDragEnd={(e) => {
          if (e.target === e.target.getStage())
            setPan({
              x: e.target.x() - (W - m.width * S) / 2,
              y: e.target.y() - (H - m.depth * S) / 2,
            });
        }}
        onWheel={(e) => {
          e.evt.preventDefault();
          z(Math.min(6, Math.max(0.5, zoom * (e.evt.deltaY > 0 ? 0.9 : 1.1))));
        }}
        onPointerDown={(e) => {
          let p = pos(e);
          at(p);
          if (tool === "Measure") {
            if (start.length && !lineEnd.length) end(p);
            else {
              set(p);
              end([]);
            }
            return;
          }
          if (locked && tool !== "Select") return;
          if (sketch) {
            points([...vertices, p as Point]);
            return;
          }
          if (tool === "Select") {
            if (e.target === e.target.getStage()) select("");
            return;
          }
          if (tool === "Pan") return;
          if (preset || sizes[tool] || ["Door", "Window"].includes(tool))
            draw(
              p,
              items.find((i) => i.id === e.target.getParent()?.id()),
            );
          else set(p);
        }}
        onPointerMove={(e) => at(pos(e))}
        onPointerUp={(e) => {
          if (tool === "Measure") return;
          if (start.length) draw(pos(e));
          set([]);
        }}
      >
        <Layer>
          <Group listening={false}>
            <Line
              points={footprint(m)
                .flat()
                .map((x) => x * S)}
              closed
              fill="#e1ebde"
              stroke="#588071"
              strokeWidth={1.6}
              dash={[6, 3]}
            />
            {Array.from({ length: Math.ceil(m.width) }, (_, n) => (
              <Group key={n}>{line([n * S, 0, n * S, m.depth * S])}</Group>
            ))}
            {Array.from({ length: Math.ceil(m.depth) }, (_, n) => (
              <Group key={n}>{line([0, n * S, m.width * S, n * S])}</Group>
            ))}
            <Text
              text={m.width.toFixed(3) + " m"}
              width={m.width * S}
              align="center"
              y={-23}
              fill="#536963"
            />
            <Text
              text={m.depth.toFixed(3) + " m"}
              rotation={-90}
              y={m.depth * S}
              width={m.depth * S}
              x={-24}
              align="center"
              fill="#536963"
            />
          </Group>
          {items.map((i) => {
            const a = i.w * S,
              b = i.h * S,
              t = marks[i.id] || color(i),
              sel = selected === i.id;
            return (
              <Group
                key={i.id}
                id={i.id}
                x={i.x * S}
                y={i.y * S}
                draggable={tool === "Select" && !locked}
                dragDistance={6}
                onPointerDown={() => {
                  if (tool === "Select") select(i.id);
                }}
                onDragEnd={(e) => {
                  const dx = snap(e.target.x() / S - i.x),
                    dy = snap(e.target.y() / S - i.y);
                  e.target.position({ x: i.x * S, y: i.y * S });
                  move(i, dx, dy);
                }}
              >
                {service(i) ? (
                  <Line
                    points={[0, 0, a, b]}
                    stroke={sel ? "#c93151" : t}
                    strokeWidth={sel ? 5 : 3}
                    dash={i.kind === "Wire" ? [7, 3] : []}
                    hitStrokeWidth={10}
                  />
                ) : (
                  <>
                    {i.profile?.length ? (
                      <Line
                        points={i.profile.flatMap(([x, y]) => [x * a, y * b])}
                        fill={t}
                        stroke={sel ? "#008379" : "#394c48"}
                        strokeWidth={sel ? 3 : 1}
                        closed
                      />
                    ) : (
                      <Rect
                        width={a}
                        height={b}
                        fill={t}
                        stroke={
                          sel
                            ? "#008379"
                            : i.kind === "Room"
                              ? "#a59e90"
                              : "#394c48"
                        }
                        strokeWidth={sel ? 3 : 0.65}
                        cornerRadius={["Bed", "Sofa"].includes(i.kind) ? 3 : 0}
                      />
                    )}
                    {i.kind === "Stair" &&
                      Array.from({ length: 16 }, (_, n) => (
                        <Line
                          key={n}
                          points={[0, (b * n) / 16, a, (b * n) / 16]}
                          stroke="#765538"
                          listening={false}
                        />
                      ))}
                    {i.kind === "Sofa" &&
                      [0, 1, 2].map((n) => (
                        <Rect
                          key={n}
                          listening={false}
                          x={a * (0.08 + n * 0.28)}
                          y={b * 0.19}
                          width={a * 0.28}
                          height={b * 0.75}
                          cornerRadius={3}
                          stroke="#4f635f"
                          strokeWidth={0.7}
                        />
                      ))}
                    {i.kind === "Asset" && (
                      <Text
                        text={i.name.slice(0, 9)}
                        listening={false}
                        width={a}
                        align="center"
                        fontSize={Math.min(10, a / 5)}
                        y={b * 0.35}
                      />
                    )}
                    {i.kind === "Room" && (
                      <Text
                        listening={false}
                        text={i.name + "\n" + roomArea(i).toFixed(2) + " m²"}
                        width={a}
                        y={b * 0.53}
                        fontSize={Math.min(13, a / 6.6)}
                        lineHeight={1.4}
                        align="center"
                        fill="#354342"
                      />
                    )}
                    {i.kind === "Bed" && (
                      <Rect
                        x={4}
                        y={4}
                        width={Math.max(a - 8, 1)}
                        height={b * 0.22}
                        cornerRadius={3}
                        fill="#fffaf4"
                      />
                    )}
                    {i.kind === "Door" && (
                      <Arc
                        listening={false}
                        innerRadius={Math.max(a, b) - 0.5}
                        outerRadius={Math.max(a, b)}
                        angle={90}
                        fill="#657979"
                      />
                    )}
                  </>
                )}
              </Group>
            );
          })}
          {preset && (
            <Rect
              listening={false}
              x={point[0] * S}
              y={point[1] * S}
              width={preset.w * S}
              height={preset.h * S}
              fill="#00796744"
              stroke="#00664c"
            />
          )}
          {sketch && (
            <Line
              points={[...vertices, point].flat().map((v) => v * S)}
              listening={false}
              stroke="#008875"
              strokeWidth={2}
            />
          )}
          {tool === "Plot" &&
            vertices.map(([x, y], j) => (
              <Circle
                key={j}
                x={x * S}
                y={y * S}
                radius={5}
                fill="#006755"
                draggable
                onPointerDown={(e) => {
                  e.cancelBubble = true;
                }}
                onDragEnd={(e) =>
                  points(
                    vertices.map((p, k) =>
                      j === k
                        ? [snap(e.target.x() / S), snap(e.target.y() / S)]
                        : p,
                    ),
                  )
                }
              />
            ))}
          {tool === "Measure" && start.length > 0 && (
            <Line
              stroke="#eb6428"
              strokeWidth={2}
              points={[...start, ...(lineEnd.length ? lineEnd : point)].map(
                (v) => v * S,
              )}
            />
          )}
          {tool !== "Measure" &&
            start.length > 0 &&
            (["Pipe", "Wire"].includes(tool) ? (
              line(
                [...start, ...point].map((n) => n * S),
                "#007868",
              )
            ) : (
              <Rect
                x={start[0] * S}
                y={start[1] * S}
                width={(point[0] - start[0]) * S}
                height={(point[1] - start[1]) * S}
                stroke="#008379"
              />
            ))}
        </Layer>
      </Stage>
      <button
        className="float"
        onClick={() => {
          z(1);
          setPan({ x: 0, y: 0 });
        }}
      >
        Fit · {Math.round(zoom * 100)}%
      </button>
      <small className="coords">
        {start.length
          ? measure(start, lineEnd.length ? lineEnd : point)
          : point.join(" , ") + " m · 100 mm snap"}
      </small>
      {sketch && (
        <div className="sketch bar">
          {tool === "Plot" && (
            <button onClick={() => points(footprint(m))}>Edit outline</button>
          )}
          <button onClick={() => points(vertices.slice(0, -1))}>
            Undo point
          </button>
          <small>
            {area(vertices).toFixed(2)} m² · {perimeter(vertices).toFixed(2)} m
          </small>
          <button
            disabled={vertices.length < 3 || !area(vertices) || locked}
            className="primary"
            onClick={complete}
          >
            Close shape
          </button>
        </div>
      )}
    </div>
  );
}
