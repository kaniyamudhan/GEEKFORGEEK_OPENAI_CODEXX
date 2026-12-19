import { useState, useEffect } from "react";
import { Ellipsis, Star, Plus, Upload, Check } from "lucide-react";
import { request, inr, type Project, type Point } from "./model";
type Template = {
  id: number;
  name: string;
  width: number;
  depth: number;
  style: string;
  area: number;
  cost: string;
  rooms: [number, number, number, number, string][];
  floors: number;
  boundary: Point[];
};
function Preview({
  w,
  h,
  rooms,
  boundary,
}: {
  w: number;
  h: number;
  rooms: Template["rooms"];
  boundary: Point[];
}) {
  return (
    <svg className="thumb" viewBox={[-0.5, -0.5, w + 1, h + 1].join(" ")}>
      <polygon
        points={
          boundary?.length
            ? boundary.map((p) => p.join(",")).join(" ")
            : "0,0 " + w + ",0 " + w + "," + h + " 0," + h
        }
        fill="#bdcfc0"
      />
      {rooms.map(([x, y, a, b, k], i) => (
        <g key={i}>
          <rect
            x={x}
            y={y}
            width={a}
            height={b}
            stroke="#293f40"
            strokeWidth={0.13}
            fill={
              k === "Living"
                ? "#ebd6af"
                : k.includes("Bath")
                  ? "#b9dce0"
                  : k === "Parking"
                    ? "#cecfc9"
                    : "#fff9eb"
            }
          />
          <text
            x={x + a / 2}
            y={y + b / 2}
            textAnchor="middle"
            fontSize={Math.min(a / 6, b / 3, 0.46)}
            fill="#344"
          >
            {k.slice(0, 5)}
          </text>
        </g>
      ))}
    </svg>
  );
}
export function Templates({
  choose,
  id,
}: {
  choose: (t: Template) => void;
  id: number;
}) {
  const [all, set] = useState<Template[]>([]),
    [s, find] = useState(""),
    [err, fail] = useState("");
  useEffect(() => {
    request<Template[]>("/templates")
      .then(set)
      .catch((e) => fail(e.message));
  }, []);
  return (
    <section className="library">
      <h2>Choose a layout</h2>
      <input
        placeholder="Search L-shaped, office, 2 BHK…"
        value={s}
        onChange={(e) => find(e.target.value)}
      />
      <p>
        North up · Ground plan · All-floor area and illustrative partial BOQ at
        default dimensions
      </p>
      {!all.length && (err || "Loading designs…")}
      <div className="tiles">
        {all
          .filter((t) =>
            (t.name + t.style).toLowerCase().includes(s.toLowerCase()),
          )
          .map((t) => (
            <button
              key={t.id}
              type="button"
              className={"tile " + (id === t.id ? "chosen" : "")}
              onClick={() => choose(t)}
            >
              <Preview
                w={t.width}
                h={t.depth}
                rooms={t.rooms}
                boundary={t.boundary}
              />
              <b>
                {id === t.id && <Check />}
                {t.name}
              </b>
              <small>
                {t.style} · {t.floors}F · {t.rooms.length} zones/floor{" "}
                {t.rooms.some((r) => r[4] === "Parking") ? "· Parking" : ""}
              </small>
              <small>
                {+t.width.toFixed(2)} × {+t.depth.toFixed(2)} m ·{" "}
                {+t.area.toFixed(1)} m²
              </small>
              <small>{inr(t.cost)}</small>
            </button>
          ))}
      </div>
    </section>
  );
}
function Thumbnail({ p }: { p: Project }) {
  const [data, set] = useState<Project>();
  useEffect(() => {
    if (p.status !== "Trash")
      request<Project>("/projects/" + p.id)
        .then(set)
        .catch(() => set(undefined));
  }, [p.id, p.revision, p.status]);
  const m = data?.model;
  return m ? (
    <Preview
      w={m.width}
      h={m.depth}
      boundary={m.boundary}
      rooms={m.items
        .filter((i) => !i.floor && i.kind === "Room")
        .map((i) => [i.x, i.y, i.w, i.h, i.name])}
    />
  ) : null;
}
export function Projects({
  projects,
  load,
  refresh,
  create,
  start,
}: {
  projects: Project[];
  load: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
  create: (p: object) => Promise<void>;
  start: () => void;
}) {
  const [filter, set] = useState("Recent"),
    [s, find] = useState(""),
    [menu, more] = useState(""),
    [err, warn] = useState(""),
    [sort, order] = useState(false);
  const [editing, edit] = useState<Project>();
  async function run(fn: () => Promise<void>) {
    warn("");
    try {
      await fn();
    } catch (e) {
      warn(String(e));
    }
  }
  async function action(p: Project, a: string, extra = {}) {
    await run(async () => {
      const path = "/projects/" + p.id;
      if (a === "Export") {
        const { model, name, location, budget } = await request<Project>(path);
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify({ name, location, budget, model })], {
            type: "application/json",
          }),
        );
        link.download = name + ".sayo.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        return;
      }
      if (a === "edit" && !Object.keys(extra).length) {
        edit(p);
        return;
      }
      let confirm = "";
      if (a === "purge") {
        confirm =
          prompt(
            "Permanently delete all revisions and site records? Type " +
              p.name +
              " to confirm.",
          ) || "";
        if (confirm !== p.name) return;
      }
      await request(path + "/manage", { action: a, confirm, ...extra });
      if (a === "purge")
        for (const k of Object.keys(localStorage))
          if (k.startsWith(p.id + "-") || k === "tour-" + p.id)
            localStorage.removeItem(k);
      edit(undefined);
      await refresh();
      more("");
    });
  }
  const matches = projects.filter(
    (p) =>
      (filter === "Recent"
        ? ["Active", "Completed"].includes(p.status)
        : filter === "Favourites"
          ? p.favourite && p.status !== "Trash"
          : p.status === filter) &&
      (p.name + " " + p.location).toLowerCase().includes(s.toLowerCase()),
  );
  if (sort) matches.sort((a, b) => a.name.localeCompare(b.name));
  return (
    <main className="wrap">
      <div className="heading">
        <h2>Projects</h2>
        <div className="actions">
          <label className="button">
            <Upload size={16} />
            Import design
            <input
              hidden
              type="file"
              accept=".json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file)
                  run(async () => {
                    if (file.size > 5000000) throw Error("5 MB maximum");
                    const { model, name, location, budget } = JSON.parse(
                      await file.text(),
                    );
                    await create({
                      model,
                      name,
                      location,
                      budget,
                      width: model.width,
                      depth: model.depth,
                      floors: model.floors,
                      variant: -1,
                    });
                  });
              }}
            />
          </label>
          <button className="primary" onClick={start}>
            <Plus />
            New project
          </button>
        </div>
      </div>
      <div className="bar">
        {["Recent", "Favourites", "Completed", "Archived", "Trash"].map((t) => (
          <button
            key={t}
            className={filter === t ? "active" : ""}
            onClick={() => {
              set(t);
              more("");
            }}
          >
            {t}
          </button>
        ))}
        <button onClick={() => order(!sort)}>
          {sort ? "A–Z" : "Newest first"}
        </button>
      </div>
      <input
        placeholder="Search projects"
        value={s}
        onChange={(e) => find(e.target.value)}
      />
      {err && <p className="error">{err}</p>}
      {editing && (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            action(
              editing,
              "edit",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
          }}
        >
          <h3>Edit project</h3>
          {(["name", "location", "budget"] as const).map((k) => (
            <label key={k}>
              {k}
              <input
                name={k}
                defaultValue={editing[k]}
                required={k !== "location"}
              />
            </label>
          ))}
          <button className="primary">Save details</button>
          <button type="button" onClick={() => edit(undefined)}>
            Cancel
          </button>
        </form>
      )}
      {!matches.length && (
        <div className="empty">
          No projects here.{" "}
          {filter === "Recent" &&
            "Start with a template or draw your own plot."}
        </div>
      )}
      <div className="tiles">
        {matches.map((p) => (
          <article className="tile" key={p.id}>
            <div className="row">
              <small>
                {p.status} · R{p.revision}
              </small>
              <span className="grow" />
              {p.status !== "Trash" && (
                <button
                  aria-label="Favourite"
                  onClick={() => action(p, "favourite")}
                >
                  <Star fill={p.favourite ? "#d29a43" : "none"} />
                </button>
              )}
              <button
                aria-label={"Manage " + p.name}
                onClick={() => more(menu === p.id ? "" : p.id)}
              >
                <Ellipsis />
              </button>
            </div>
            {menu === p.id ? (
              <div className="commands">
                {(p.status === "Trash"
                  ? [
                      ["Active", "Restore"],
                      ["purge", "Delete permanently"],
                    ]
                  : [
                      ["edit", "Edit details"],
                      ["duplicate", "Duplicate design"],
                      ["Export", "Export design"],
                      p.status === "Active"
                        ? ["Completed", "Mark completed"]
                        : ["Active", "Restore active"],
                      ["Archived", "Archive"],
                      ["Trash", "Move to Trash"],
                    ]
                ).map(([a, t]) => (
                  <button key={a} onClick={() => action(p, a)}>
                    {t}
                  </button>
                ))}
              </div>
            ) : (
              <button
                disabled={p.status === "Trash"}
                className="openProject"
                onClick={() => run(() => load(p.id))}
              >
                <Thumbnail p={p} />
                <strong>{p.name}</strong>
              </button>
            )}
            <small>
              {p.location} · {inr(p.budget)}
            </small>
            <small>{p.modified} UTC</small>
          </article>
        ))}
      </div>
    </main>
  );
}
