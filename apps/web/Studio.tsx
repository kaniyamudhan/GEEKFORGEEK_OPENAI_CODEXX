import { lazy, Suspense, useEffect, useState } from "react";
import {
  Undo2,
  Redo2,
  MousePointer2,
  Hand,
  BrickWall,
  SquareDashed,
  DoorOpen,
  AppWindow,
  Columns2,
  Cable,
  Plug,
  Sofa,
  Bed,
  Table,
  PanelTop,
  Box,
  Map,
  Download,
  ChevronLeft,
} from "lucide-react";
import {
  type Model,
  type Item,
  type Option,
  type Impact,
  type Project,
  api,
  request,
  inr,
  stages,
  stage,
  service,
} from "./model";
import Site from "./Site";
import Plan from "./Plan";
const Three = lazy(() => import("./Three"));
const tools = {
  Select: MousePointer2,
  Pan: Hand,
  Room: SquareDashed,
  Wall: BrickWall,
  Door: DoorOpen,
  Window: AppWindow,
  Column: Columns2,
  Pipe: Cable,
  Wire: Plug,
  Bed,
  Sofa,
  Table,
  Counter: PanelTop,
};
const states = [
  "Planned",
  "Approved",
  "Procured",
  "In progress",
  "Completed",
  "Field verified",
];
function Num({
  label,
  n,
  set,
}: {
  label: string;
  n: number;
  set: (n: number) => void;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        step="any"
        key={n}
        defaultValue={+n.toFixed(6)}
        onBlur={(e) => {
          if (e.target.value && +e.target.value !== +n.toFixed(6))
            set(+e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </label>
  );
}
export default function Studio({
  project: p,
  back,
  reload,
}: {
  project: Project;
  back: () => void;
  reload: () => Promise<void>;
}) {
  const path = "/projects/" + p.id,
    cache = p.id + "-" + p.revision;
  const [m, model] = useState<Model>(
    () => JSON.parse(localStorage.getItem(cache) || "null") || p.model,
  );
  const [past, history] = useState<Model[]>([]),
    [future, redo] = useState<Model[]>([]);
  const [tool, setTool] = useState("Select"),
    [selected, select] = useState(""),
    [floor, level] = useState(0),
    [three, view] = useState(false),
    [step, time] = useState(4);
  const [tab, open] = useState("Design"),
    [pipes, plumb] = useState(true),
    [wires, wire] = useState(true);
  const [r, report] = useState<Impact>(),
    [error, warn] = useState(""),
    [opts, options] = useState<Option[]>([]),
    [busy, wait] = useState(false);
  const dirty = JSON.stringify(p.model) !== JSON.stringify(m),
    item = m.items.find((i) => i.id === selected);
  const edit = (next: Model) => {
    history([...past.slice(-40), m]);
    redo([]);
    model(next);
  };
  const undo = () => {
    if (past.length) {
      redo([m, ...future]);
      model(past.at(-1)!);
      history(past.slice(0, -1));
    }
  };
  const forward = () => {
    if (future.length) {
      history([...past, m]);
      model(future[0]);
      redo(future.slice(1));
    }
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === "z") {
        e.preventDefault();
        undo();
      }
      if (e.ctrlKey && e.key === "y") forward();
      if (e.key === "Escape") {
        setTool("Select");
        select("");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    let active = true;
    if (dirty) localStorage.setItem(cache, JSON.stringify(m));
    else localStorage.removeItem(cache);
    report(undefined);
    warn("");
    const id = setTimeout(
      () =>
        request<Impact>(path + "/review", { model: m, revision: p.revision })
          .then((v) => {
            if (active) report(v);
          })
          .catch((e) => {
            if (active) warn(e.message);
          }),
      180,
    );
    return () => {
      active = false;
      clearTimeout(id);
    };
  }, [m]);
  const change = (patch: Partial<Item>) => {
    if (!item) return;
    const dx = (patch.x ?? item.x) - item.x,
      dy = (patch.y ?? item.y) - item.y;
    edit({
      ...m,
      items: m.items.map((i) =>
        i.id === selected
          ? { ...i, ...patch }
          : i.parent !== selected
            ? i
            : service(i)
              ? { ...i, w: i.w + dx, h: i.h + dy }
              : { ...i, x: i.x + dx, y: i.y + dy },
      ),
    });
  };
  const items = m.items.filter(
    (i) =>
      i.floor === floor &&
      stage(i) <= step &&
      (pipes || i.kind !== "Pipe") &&
      (wires || i.kind !== "Wire"),
  );
  const order = (i: Item) =>
    i.kind === "Room" ? 0 : i.kind === "Wall" ? 1 : service(i) ? 3 : 2;
  items.sort((a, b) => order(a) - order(b));
  const marks: Record<string, string> = {};
  if (tab === "Impact" && r) {
    for (const d of r.details)
      marks[d.id] = r.work.includes(d.id)
        ? "#f2ad77"
        : d.action === "Added"
          ? "#6ece95"
          : "#86c8e1";
    for (const id of [...r.conflicts.flat(), ...r.protected])
      marks[id] = "#e04c54";
  }
  const props = { model: m, items, select, selected, marks };
  const q = r?.after;
  const show = dirty ? r : p.report.details ? p.report : r;
  async function run(fn: () => Promise<void>) {
    wait(true);
    try {
      await fn();
    } catch (e) {
      warn(String(e));
    } finally {
      wait(false);
    }
  }
  const room =
    item?.kind === "Room"
      ? item
      : p.model.items.find((i) => i.floor === floor && i.name === "Kitchen");
  return (
    <main className="studio">
      <div className="bar">
        <button onClick={back}>
          <ChevronLeft />
          Projects
        </button>
        <strong>{p.name}</strong>
        <small>
          R{p.revision} · {dirty ? "Local draft" : "Saved"}
        </small>
        <span className="grow" />
        <button aria-label="Undo" disabled={!past.length} onClick={undo}>
          <Undo2 />
        </button>
        <button aria-label="Redo" disabled={!future.length} onClick={forward}>
          <Redo2 />
        </button>
        <button className={!three ? "active" : ""} onClick={() => view(false)}>
          <Map />
          Plan
        </button>
        <button className={three ? "active" : ""} onClick={() => view(true)}>
          <Box />
          3D
        </button>
        <button
          onClick={() => {
            const canvas =
              document.querySelector<HTMLCanvasElement>(".viewport canvas");
            if (canvas) {
              const anchor = document.createElement("a");
              anchor.href = canvas.toDataURL();
              anchor.download =
                "SAYO-study-R" + p.revision + "-floor" + floor + ".png";
              anchor.click();
            }
          }}
        >
          <Download />
          PNG
        </button>
        <button className="primary" onClick={() => open("Impact")}>
          Review changes
        </button>
      </div>
      <div className="bench">
        {!three && (
          <nav className="tools">
            {Object.entries(tools).map(([t, I]) => (
              <button
                key={t}
                className={t === tool ? "active" : ""}
                onClick={() => {
                  setTool(t);
                  time(4);
                  plumb(true);
                  wire(true);
                }}
              >
                <I />
                {t}
              </button>
            ))}
          </nav>
        )}
        <section className="drawing">
          <div className="bar sub">
            <select
              aria-label="Floor"
              value={floor}
              onChange={(e) => {
                level(+e.target.value);
                select("");
                options([]);
              }}
            >
              {Array.from({ length: m.floors }, (_, i) => (
                <option key={i} value={i}>
                  {i ? "Floor " + i : "Ground"}
                </option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                checked={pipes}
                onChange={() => plumb(!pipes)}
              />{" "}
              Water
            </label>
            <label>
              <input
                type="checkbox"
                checked={wires}
                onChange={() => wire(!wires)}
              />{" "}
              Power
            </label>
            <small>
              {three
                ? "Drag to orbit · Scroll to zoom"
                : tool === "Select"
                  ? "Select or drag an object"
                  : ["Door", "Window"].includes(tool)
                    ? "Click host wall"
                    : ["Pipe", "Wire", "Wall", "Room"].includes(tool)
                      ? "Drag from start to end"
                      : tool === "Pan"
                        ? "Drag to pan"
                        : "Click to place"}
            </small>
          </div>
          <div className="viewport">
            <Suspense fallback="Loading studio…">
              {three ? (
                <Three {...props} />
              ) : (
                <Plan
                  {...props}
                  currentFloor={floor}
                  tool={tool}
                  edit={edit}
                  finish={() => setTool("Select")}
                />
              )}
            </Suspense>
          </div>
          <div className="bar sub">
            Build sequence
            <input
              aria-label="Build sequence"
              type="range"
              min="0"
              max="4"
              value={step}
              onChange={(e) => time(+e.target.value)}
            />
            {stages[step]}
          </div>
        </section>
        <aside>
          <div className="tabs">
            {["Design", "Kalavai", "Impact", "Site"].map((t) => (
              <button
                key={t}
                className={t === tab ? "active" : ""}
                onClick={() => open(t)}
              >
                {t}
              </button>
            ))}
          </div>
          {error && <p className="error">{error}</p>}
          {tab === "Design" && (
            <>
              <h3>Site dimensions</h3>
              <div className="pair">
                <Num
                  label="Width · m"
                  n={m.width}
                  set={(width) => edit({ ...m, width })}
                />
                <Num
                  label="Depth · m"
                  n={m.depth}
                  set={(depth) => edit({ ...m, depth })}
                />
              </div>
              <p>
                {(m.width * m.depth).toFixed(2)} m² ·{" "}
                {((m.width * m.depth) / 0.09290304).toFixed(1)} ft²
              </p>
              <h3>Inspector</h3>
              <select
                aria-label="Element"
                value={selected}
                onChange={(e) => select(e.target.value)}
              >
                <option value="">Select element</option>
                {items.map((i, n) => (
                  <option key={i.id} value={i.id}>
                    {n + 1} · {i.name}
                  </option>
                ))}
              </select>
              {item && (
                <>
                  <label>
                    Name
                    <input
                      key={item.id + item.name}
                      defaultValue={item.name}
                      onBlur={(e) => {
                        if (e.target.value) change({ name: e.target.value });
                      }}
                    />
                  </label>
                  <div className="pair">
                    {(["x", "y", "w", "h"] as const).map((k, i) => (
                      <Num
                        key={k}
                        label={
                          (service(item)
                            ? ["Start X", "Start Y", "ΔX", "ΔY"]
                            : ["X", "Y", "Width", "Depth"])[i] + " · m"
                        }
                        n={item[k]}
                        set={(v) => change({ [k]: v })}
                      />
                    ))}
                  </div>
                  <label>
                    Construction state
                    <select
                      value={item.state}
                      onChange={(e) => change({ state: e.target.value })}
                    >
                      {states.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  {(service(item) || stage(item) === 4) && (
                    <label>
                      Follows room
                      <select
                        value={item.parent || ""}
                        onChange={(e) =>
                          change({ parent: e.target.value || null })
                        }
                      >
                        <option value="">Independent</option>
                        {items
                          .filter((i) => i.kind === "Room")
                          .map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  {service(item) && (
                    <button
                      className="outline"
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          const path = await request<number[][]>(
                            "/route/" + item.id,
                            m,
                          );
                          if (path.length === 2) {
                            warn("Direct path is clear of columns.");
                            return;
                          }
                          const segments = path.slice(1).map(([ex, ey], j) => {
                            const [x, y] = path[j],
                              last = j === path.length - 2;
                            return {
                              ...item,
                              x,
                              y,
                              w: ex - x,
                              h: ey - y,
                              parent: last ? item.parent : null,
                              id: last ? item.id : crypto.randomUUID(),
                              state: last ? item.state : "Planned",
                            };
                          });
                          edit({
                            ...m,
                            items: [
                              ...m.items.filter((i) => i.id !== item.id),
                              ...segments,
                            ],
                          });
                          open("Impact");
                        })
                      }
                    >
                      Route around columns
                    </button>
                  )}
                  {[0, 4].includes(stage(item)) && (
                    <label>
                      Finish
                      <input
                        type="color"
                        value={item.color}
                        onChange={(e) => change({ color: e.target.value })}
                      />
                    </label>
                  )}
                  <button
                    onClick={() => {
                      edit({
                        ...m,
                        items: m.items.filter(
                          (i) => i.id !== selected && i.parent !== selected,
                        ),
                      });
                      select("");
                    }}
                  >
                    Remove with dependents
                  </button>
                </>
              )}
              {p.revision > 1 && (
                <label>
                  Load snapshot as draft
                  <select
                    value=""
                    onChange={(e) => {
                      const n = e.target.value;
                      if (n)
                        run(async () => {
                          const snapshot = await request<Project>(
                            path + "?revision=" + n,
                          );
                          edit(snapshot.model);
                          select("");
                          level(0);
                          open("Impact");
                        });
                    }}
                  >
                    <option value="">Revision history</option>
                    {Array.from({ length: p.revision - 1 }, (_, i) => (
                      <option value={i + 1} key={i}>
                        R{i + 1}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <h3>Service connections</h3>
              {r?.networks
                .filter((n) => n.floor === floor)
                .map((n) => (
                  <p key={n.kind}>
                    {n.kind} · {n.nodes} endpoints · {n.junctions} joints ·{" "}
                    {n.components > 1
                      ? n.components + " separate networks"
                      : "connected"}
                  </p>
                ))}
              <small>
                Join runs at a shared endpoint. Crossings do not connect.
              </small>
              <h3>Construction</h3>
              {states.map((s) => (
                <div className="row" key={s}>
                  {s}
                  <b>{m.items.filter((i) => i.state === s).length}</b>
                </div>
              ))}
            </>
          )}
          {tab === "Site" && <Site project={p} />}
          {tab === "Kalavai" && (
            <>
              <h3>Bill of quantities</h3>
              <p>Illustrative INR rates · All floors</p>
              {q && (
                <>
                  {Object.entries(q.q).map(([k, v]) => (
                    <div className="row" key={k}>
                      {k} · {+v.toFixed(3)}{" "}
                      {k === "Floor"
                        ? "m²"
                        : ["Wire", "Pipe"].includes(k)
                          ? "m"
                          : "m³"}{" "}
                      <b>{inr(q.costs[k])}</b>
                    </div>
                  ))}
                  <h3>{inr(q.total)}</h3>
                  <small>Partial estimate · Budget {inr(p.budget)}</small>
                  <h3>Kalavai · கலவை</h3>
                  <p>
                    Nominal column mix only. Dry volume = {q.q.Column} m³ × 1.54
                    × {1 + m.waste / 100}. Split by parts below.
                  </p>
                  <div className="pair">
                    {["Cement · சிமெண்ட்", "Sand · மணல்", "Aggregate · ஜல்லி"].map(
                      (k, j) => (
                        <Num
                          key={k}
                          label={k + " (" + q.mix[j] + " m³)"}
                          n={m.mix[j]}
                          set={(n) =>
                            edit({
                              ...m,
                              mix: m.mix.map((v, i) => (i === j ? n : v)),
                            })
                          }
                        />
                      ),
                    )}
                  </div>
                  <p>
                    {q.bricks} bricks · net wall m³ × 500 + waste, rounded up.
                  </p>
                </>
              )}
              <Num
                label="Waste %"
                n={m.waste}
                set={(waste) => edit({ ...m, waste })}
              />
              <h3>Unit rates</h3>
              <div className="pair">
                {Object.entries(m.rates).map(([k, n]) => (
                  <Num
                    key={k}
                    label={k}
                    n={n}
                    set={(v) => edit({ ...m, rates: { ...m.rates, [k]: v } })}
                  />
                ))}
              </div>
              <p>
                Rule v1 · Wall footprint union × 3 m less door × 2.1 m and
                window × 1.2 m footprints. Columns × 3 m. Room area and straight
                runs. Preliminary only.
              </p>
            </>
          )}
          {tab === "Impact" && (
            <>
              <h3>Build intelligence</h3>
              {!dirty && room && (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const candidates = await request<Option[]>(
                        path + "/options/" + room.id,
                      );
                      if (!candidates.length)
                        warn("No equal-sized room on this level.");
                      options(candidates);
                    })
                  }
                >
                  Compare moves · {room.name}
                </button>
              )}
              {opts.length > 0 && (
                <>
                  <p>
                    Swap equal bays from saved plan. Ranked by clashes, delay
                    and cost. Preview replaces draft.
                  </p>
                  {opts.map((o, j) => (
                    <button
                      className="option"
                      key={j}
                      onClick={() => {
                        edit(o.model);
                        select("");
                      }}
                    >
                      {o.name}
                      <b>
                        {o.report.blocked
                          ? "Clash"
                          : inr(o.report.cost) + " · +" + o.report.days + "d"}
                      </b>
                    </button>
                  ))}
                </>
              )}
              {show && (
                <>
                  <h3>
                    {dirty ? "Candidate" : "Saved"} · R
                    {p.revision + (dirty ? 1 : 0)}
                  </h3>
                  <div className="metric">{inr(show.cost)}</div>
                  <p>
                    Net change including {inr(show.rework)} rework and{" "}
                    {inr(show.replacement || 0)} installed runs (no reuse) · +
                    {show.days} days
                  </p>
                  <p>
                    {show.work.length} rework items · {show.purchased.length}{" "}
                    procured affected. Two items/day, {inr(m.rates.Rework)} per
                    item.
                  </p>
                  {Object.entries(show.delta)
                    .filter(([, v]) => v)
                    .map(([k, v]) => (
                      <p key={k}>
                        {k} Δ {v}{" "}
                        {k === "Floor"
                          ? "m²"
                          : ["Pipe", "Wire"].includes(k)
                            ? "m"
                            : "m³"}
                      </p>
                    ))}
                  {show.tasks?.map((t) => (
                    <div className="row" key={t.element}>
                      Day {t.day}
                      <b>{t.task}</b>
                    </div>
                  ))}
                  {show.work.length + show.purchased.length > 0 && dirty && (
                    <p>
                      Affected installed and procured items return to Planned on
                      approval.
                    </p>
                  )}
                  {show.blocked && (
                    <p className="error">
                      {show.conflicts.length} service / column conflicts ·{" "}
                      {show.protected.length} protected changes
                    </p>
                  )}
                  {dirty && (
                    <button
                      className="primary"
                      disabled={busy || show.blocked}
                      onClick={() =>
                        run(async () => {
                          await request(path + "/review", {
                            revision: p.revision,
                            model: m,
                            approve: true,
                          });
                          localStorage.removeItem(cache);
                          await reload();
                        })
                      }
                    >
                      Approve revision
                    </button>
                  )}
                  <p>Orange rework · Blue change · Red conflict</p>
                  {show.details.map((d) => (
                    <div className="row" key={d.id}>
                      {d.name}
                      <small>
                        {d.action} · {d.state}
                      </small>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
          {dirty && <button onClick={() => edit(p.model)}>Reset draft</button>}
          <a className="button" href={api + path + "/report.pdf"}>
            <Download />
            Saved R{p.revision} · PDF
          </a>
          <p>
            Draft study only. Qualified engineering review required. Approval
            records a design choice.
          </p>
        </aside>
      </div>
    </main>
  );
}
