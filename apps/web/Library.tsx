import { useEffect, useState } from "react";
import {
  Armchair,
  BedDouble,
  Car,
  ChefHat,
  Flower2,
  Tv,
  Dumbbell,
  Bath,
  Lamp,
  DoorOpen,
  Box,
  Table2,
  Monitor,
  Refrigerator,
  Sofa,
  Footprints,
  Star,
  Toilet,
  Droplets,
  Waves,
  Fan,
  Lightbulb,
  Plug,
  Pipette,
  AppWindow,
  PanelTop,
  Cable,
} from "lucide-react";
import type { Item, Model } from "./model";
import { copy, newLevel, elevation } from "./design";
const stock = (
  category: string,
  asset: string,
  name: string,
  w: number,
  h: number,
  height: number,
  icon: typeof Sofa,
  color = "#af8056",
  kind = "Asset",
) => ({ category, asset, name, w, h, height, icon, color, kind });
export const catalog = [
  stock(
    "Living",
    "sofa",
    "Linen sofa",
    2.3,
    0.93,
    0.91,
    Sofa,
    "#92aca0",
    "Sofa",
  ),
  stock(
    "Living",
    "loveseat",
    "Two-seat sofa",
    1.65,
    0.86,
    0.86,
    Sofa,
    "#be8766",
    "Sofa",
  ),
  stock(
    "Living",
    "chair",
    "Armchair",
    0.93,
    0.87,
    0.87,
    Armchair,
    "#c4975b",
    "Sofa",
  ),
  stock("Living", "tv", "Television", 1.76, 0.29, 1.55, Tv),
  stock(
    "Living",
    "coffee",
    "Coffee table",
    1.15,
    0.58,
    0.42,
    Table2,
    "#a27d5e",
    "Table",
  ),
  stock(
    "Bedroom",
    "queen",
    "Queen bed",
    1.65,
    2.06,
    1.04,
    BedDouble,
    "#7796a2",
    "Bed",
  ),
  stock(
    "Bedroom",
    "single",
    "Single bed",
    1,
    2,
    0.95,
    BedDouble,
    "#c08c77",
    "Bed",
  ),
  stock("Bedroom", "wardrobe", "Wardrobe", 1.5, 0.63, 2.2, DoorOpen),
  stock(
    "Kitchen",
    "sink",
    "Sink & cabinets",
    2.4,
    0.67,
    0.92,
    ChefHat,
    "#b79264",
    "Counter",
  ),
  stock(
    "Kitchen",
    "fridge",
    "Refrigerator",
    0.82,
    0.76,
    1.88,
    Refrigerator,
    "#abb5b4",
  ),
  stock(
    "Kitchen",
    "island",
    "Island",
    1.8,
    0.84,
    0.91,
    Table2,
    "#45635b",
    "Counter",
  ),
  stock(
    "Dining",
    "dining",
    "Dining table",
    1.8,
    0.94,
    0.76,
    Table2,
    "#a27d5e",
    "Table",
  ),
  stock("Dining", "stool", "Oak stool", 0.43, 0.43, 0.49, Armchair),
  stock("Bathroom", "toilet", "Western toilet", 0.58, 0.78, 0.77, Toilet),
  stock("Bathroom", "basin", "Washbasin", 0.8, 0.56, 0.9, Bath),
  stock("Bathroom", "shower", "Glass shower", 0.96, 0.96, 2.12, Bath),
  stock("Kitchen", "kitchen-tap", "Kitchen mixer tap", 0.34, 0.28, 0.38, Pipette, "#aab7b6"),
  stock("Kitchen", "ventilator", "Kitchen ventilator", 0.45, 0.18, 0.32, Fan, "#e6e6df"),
  stock("Kitchen", "kitchen-window", "Kitchen window", 1.2, 0.12, 1.1, AppWindow, "#8eb6bc", "Window"),
  stock("Kitchen", "kitchen-door", "Kitchen door", 0.9, 0.12, 2.1, DoorOpen, "#a77b54", "Door"),
  stock("Kitchen", "granite-slab", "Granite countertop", 2.4, 0.67, 0.92, PanelTop, "#8b8e88", "Counter"),
  stock("Kitchen", "base-cabinets", "Modular base cabinets", 2.4, 0.62, 0.84, ChefHat, "#a77b5d"),
  stock("Kitchen", "wall-cabinets", "Wall-mounted cabinets", 2.1, 0.38, 0.72, ChefHat, "#b58e6c"),
  stock("Kitchen", "cooktop", "Gas cooktop", 0.75, 0.52, 0.12, ChefHat, "#555b5a"),
  stock("Kitchen", "chimney", "Kitchen chimney hood", 0.9, 0.52, 0.55, Fan, "#8b9291"),
  stock("Kitchen", "microwave", "Microwave oven", 0.52, 0.42, 0.32, Box, "#777e80"),
  stock("Bathroom", "bathtub", "Freestanding bathtub", 1.7, 0.76, 0.62, Bath, "#f4f0e8"),
  stock("Bathroom", "bathroom-tap", "Shower mixer and tap", 0.18, 0.16, 0.3, Pipette, "#aab7b6"),
  stock("Bathroom", "floor-drain", "Bathroom floor drain", 0.15, 0.15, 0.04, Waves, "#838d8d"),
  stock("Bathroom", "bathroom-vent", "Bathroom ventilator", 0.35, 0.15, 0.3, Fan, "#e6e6df"),
  stock("Bathroom", "geyser", "Water heater", 0.45, 0.32, 0.72, Droplets, "#e6e6df"),
  stock("Bathroom", "bathroom-mirror", "Bathroom mirror", 0.75, 0.08, 0.9, AppWindow, "#a7bdc0"),
  stock("Bathroom", "health-faucet", "Health faucet", 0.12, 0.12, 0.2, Pipette, "#aab7b6"),
  stock("Water", "overhead-tank", "Overhead water tank", 1.1, 1.1, 1.25, Droplets, "#6d9ca0"),
  stock("Water", "sump", "Underground sump", 1.8, 1.8, 1.5, Droplets, "#76979a"),
  stock("Water", "water-pump", "Water pump", 0.42, 0.35, 0.42, Droplets, "#798b8b"),
  stock("Water", "water-inlet", "Municipal water inlet", 0.14, 0.14, 0.5, Droplets, "#278db3"),
  stock("Water", "cold-water-route", "Cold water pipe route", 1, 0, 0.055, Cable, "#278db3", "Pipe"),
  stock("Water", "hot-water-route", "Hot water pipe route", 1, 0, 0.055, Cable, "#d66f54", "Pipe"),
  stock("Drainage", "wastewater-route", "Wastewater pipe route", 1, 0, 0.11, Waves, "#688d71", "Pipe"),
  stock("Rainwater", "rainwater-route", "Rainwater pipe route", 1, 0, 0.075, Waves, "#438cab", "Pipe"),
  stock("Rainwater", "roof-gutter", "Roof collection gutter", 2, 0.12, 0.12, Waves, "#708789"),
  stock("Rainwater", "downpipe", "Rainwater downpipe", 0.12, 0.12, 3, Waves, "#438cab"),
  stock("Rainwater", "leaf-filter", "Leaf filter", 0.3, 0.3, 0.35, Waves, "#8b9a86"),
  stock("Rainwater", "first-flush", "First-flush diverter", 0.2, 0.2, 0.65, Waves, "#647b7d"),
  stock("Rainwater", "filter-chamber", "Rainwater filter chamber", 0.8, 0.8, 0.8, Waves, "#899a8f"),
  stock("Rainwater", "recharge-pit", "Recharge pit", 1, 1, 1.5, Waves, "#b49a72"),
  stock("Rainwater", "collection-tank", "Rainwater collection tank", 1.5, 1.5, 1.6, Droplets, "#619098"),
  stock("Drainage", "inspection-chamber", "Inspection chamber", 0.6, 0.6, 0.6, Waves, "#9a8e7a"),
  stock("Drainage", "septic-tank", "Septic tank · preliminary", 2, 1.2, 1.3, Waves, "#958d7f"),
  stock("Electrical", "socket", "Double power socket", 0.12, 0.06, 0.12, Plug, "#ede9dd"),
  stock("Electrical", "ceiling-light", "Ceiling light point", 0.2, 0.2, 0.08, Lightbulb, "#e9c778"),
  stock("Electrical", "ceiling-fan", "Ceiling fan", 1.2, 1.2, 0.28, Fan, "#d8dedc"),
  stock("Bedroom", "bedside", "Bedside table", 0.5, 0.42, 0.53, Table2, "#a27d5e", "Table"),
  stock("Bedroom", "air-conditioner", "Split air conditioner", 0.9, 0.24, 0.3, Fan, "#e6e6df"),
  stock("Bedroom", "curtains", "Window curtains", 1.5, 0.12, 2.1, Flower2, "#c9ad91"),
  stock("Living", "main-door", "Main entrance door", 1.05, 0.14, 2.2, DoorOpen, "#9a6d4d", "Door"),
  stock("Architecture", "standard-door", "Door · attach to a wall", 0.9, 0.14, 2.1, DoorOpen, "#9a6d4d", "Door"),
  stock("Architecture", "standard-window", "Window · attach to a wall", 1.2, 0.14, 1.1, AppWindow, "#8eb6bc", "Window"),
  stock("Pooja", "mandir", "Teak mandir", 1.2, 0.58, 1.98, Flower2),
  stock("Pooja", "diya", "Brass lamp", 0.32, 0.32, 0.84, Lamp),
  stock("Gym", "treadmill", "Treadmill", 0.9, 1.85, 1.37, Dumbbell),
  stock("Gym", "weights", "Dumbbell rack", 1.36, 0.5, 0.8, Dumbbell),
  stock("Gym", "mat", "Yoga mat", 0.68, 1.8, 0.026, Footprints, "#74998f"),
  stock("Parking", "car", "City car", 1.8, 4.1, 1.48, Car, "#627889"),
  stock("Garden", "plant", "Potted palm", 0.65, 0.65, 1.36, Flower2),
  stock("Office", "desk", "Workstation", 1.42, 0.72, 1.28, Monitor),
  stock("Lighting", "lamp", "Reading light", 0.42, 0.42, 1.6, Lamp),
  stock(
    "Architecture",
    "stairs",
    "Straight stair",
    1.12,
    3.8,
    3.2,
    Footprints,
    "#b49068",
    "Stair",
  ),
  stock("Custom", "box", "Box", 1, 1, 1, Box),
  stock("Custom", "cylinder", "Cylinder", 0.7, 0.7, 1, Box),
  stock("Custom", "sphere", "Sphere", 0.7, 0.7, 0.7, Box),
  stock("Custom", "cone", "Cone", 0.7, 0.7, 1, Box),
];
export const getAsset = (key: string) =>
  catalog.find((a) => key === "@" + a.asset);
export function Library({
  pick,
  tool,
  room,
  context,
  items = [],
}: {
  pick: (s: string) => void;
  tool: string;
  room?: string;
  context?: string;
  items?: Item[];
}) {
  const [cat, choose] = useState("All"),
    [query, search] = useState(""),
    [favs, save] = useState<string[]>(() =>
      JSON.parse(localStorage.getItem("sayo-stars") || "[]"),
    );
  useEffect(() => choose("All"), [room, context]);
  const roomAssets: Record<string, string[]> = {
    Kitchen: ["sink", "fridge", "island", "kitchen-tap", "ventilator", "kitchen-window", "kitchen-door", "granite-slab", "base-cabinets", "wall-cabinets", "cooktop", "chimney", "microwave", "water-inlet", "floor-drain", "socket", "ceiling-light"],
    Bedroom: ["queen", "single", "wardrobe", "tv", "lamp", "bedside", "air-conditioner", "curtains", "socket", "ceiling-light", "ceiling-fan", "kitchen-window", "kitchen-door"],
    Bathroom: ["toilet", "basin", "shower", "bathtub", "bathroom-tap", "floor-drain", "bathroom-vent", "geyser", "bathroom-mirror", "health-faucet", "kitchen-door", "kitchen-window"],
    Living: ["sofa", "loveseat", "chair", "tv", "coffee", "main-door", "kitchen-window", "socket", "ceiling-light", "ceiling-fan"],
    Pooja: ["mandir", "diya", "kitchen-door", "ventilator", "ceiling-light"],
    Water: ["water-inlet", "sump", "overhead-tank", "water-pump", "sink", "kitchen-tap", "bathroom-tap", "geyser", "cold-water-route", "hot-water-route"],
    Rainwater: ["roof-gutter", "downpipe", "leaf-filter", "first-flush", "filter-chamber", "collection-tank", "recharge-pit", "inspection-chamber", "rainwater-route"],
    Drainage: ["floor-drain", "inspection-chamber", "septic-tank", "recharge-pit", "wastewater-route"],
  };
  const roomType = room ? (room.includes("Bath") || room.includes("Toilet") ? "Bathroom" : room.includes("Kitchen") ? "Kitchen" : room.includes("Bedroom") || room.includes("Bed") ? "Bedroom" : room.includes("Pooja") ? "Pooja" : room.includes("Living") || room.includes("Hall") ? "Living" : room) : "";
  const allowed = roomType ? roomAssets[roomType] : context ? roomAssets[context] || catalog.filter((a) => a.category === context).map((a) => a.asset) : undefined;
  const title = room ? `${room} · room kit` : context ? `${context} · catalogue` : "Products";
  const waterProducts = new Set(["water-inlet", "sump", "overhead-tank", "water-pump", "sink", "kitchen-tap", "bathroom-tap", "geyser"]);
  const rainProducts = new Set(roomAssets.Rainwater);
  const present = new Set(items.map((i) => i.asset));
  const rainCount = [...rainProducts].filter((key) => present.has(key)).length;
  const [catchment, setCatchment] = useState("100"), [rainfall, setRainfall] = useState("800"), [coefficient, setCoefficient] = useState("0.8"), [efficiency, setEfficiency] = useState("0.9");
  const yieldLitres = Number(catchment) * Number(rainfall) * Number(coefficient) * Number(efficiency);
  return (
    <div className="shelf">
      <h3>{title}</h3>
      {room && <p className="context-note">Room-first selection · architecture, products and services for this space.</p>}
      <input
        placeholder="Find sofa, tap, bed…"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <select
        aria-label="Product category"
        value={cat}
        onChange={(e) => choose(e.target.value)}
      >
        {["All", "Favourites", ...new Set(catalog.map((i) => i.category))].map(
          (k) => (
            <option key={k}>{k}</option>
          ),
        )}
      </select>
      <p>Drag onto the plan or select and click to place.</p>
      {context === "Rainwater" && <section className="readiness">
        <strong>Preliminary rainwater estimate</strong>
        <p>Enter project assumptions; SAYO does not supply local rainfall data.</p>
        <label>Roof catchment · m²<input type="number" min="0" value={catchment} onChange={e => setCatchment(e.target.value)} /></label>
        <label>Annual rainfall · mm<input type="number" min="0" value={rainfall} onChange={e => setRainfall(e.target.value)} /></label>
        <label>Runoff coefficient<input type="number" min="0" max="1" step="0.01" value={coefficient} onChange={e => setCoefficient(e.target.value)} /></label>
        <label>Collection efficiency<input type="number" min="0" max="1" step="0.01" value={efficiency} onChange={e => setEfficiency(e.target.value)} /></label>
        <b>{Number.isFinite(yieldLitres) ? Math.round(yieldLitres).toLocaleString() : "—"} L potential annual collection</b>
        <small>Area × rainfall depth × runoff coefficient × efficiency. Site storage and recharge need local review.</small>
        <small>Collection path catalogue: {rainCount}/8 components placed.</small>
      </section>}
      {context === "Water" && <section className="readiness"><strong>Whole-home water checklist</strong><p>{[...waterProducts].filter(k => present.has(k)).length}/8 source, storage, pumping and fixture components placed.</p><small>Proposed pipe routes are conceptual and require qualified review.</small></section>}
      {cat === "Custom" && (
        <button className="primary" onClick={() => pick("Extrude")}>
          Draw custom profile
        </button>
      )}
      {catalog
        .filter(
          (a) =>
            (!allowed || allowed.includes(a.asset)) &&
            (cat === "All" ||
              a.category === cat ||
              (cat === "Favourites" && favs.includes(a.asset))) &&
            a.name.toLowerCase().includes(query.toLowerCase()),
        )
        .map((a) => (
          <div className="asset" key={a.asset}>
            <button
              className={tool === "@" + a.asset ? "active" : ""}
              draggable={!(["Pipe", "Wire"].includes(a.kind))}
              onDragStart={(e) =>
                e.dataTransfer.setData("text/plain", ["Pipe", "Wire"].includes(a.kind) ? a.kind : "@" + a.asset)
              }
              onClick={() => pick(["Pipe", "Wire"].includes(a.kind) ? a.kind : "@" + a.asset)}
            >
              <a.icon />
              <span>
                {a.name}
                <small>
                  {["Pipe", "Wire"].includes(a.kind) ? "Select to draw a connected route" : `${a.w} × ${a.h} × ${a.height} m`}
                </small>
              </span>
            </button>
            <button
              aria-label={"Favourite " + a.name}
              onClick={() => {
                const next = favs.includes(a.asset)
                  ? favs.filter((v) => v !== a.asset)
                  : [...favs, a.asset];
                save(next);
                localStorage.setItem("sayo-stars", JSON.stringify(next));
              }}
            >
              <Star fill={favs.includes(a.asset) ? "#daa85b" : "none"} />
            </button>
          </div>
        ))}
    </div>
  );
}
export function Levels({
  m,
  f,
  edit,
  go,
  item,
}: {
  m: Model;
  f: number;
  edit: (m: Model) => void;
  go: (f: number) => void;
  item?: Item;
}) {
  const l = m.levels[f];
  function patch(data: Partial<typeof l>) {
    edit({
      ...m,
      levels: m.levels.map((v, j) => (j === f ? { ...v, ...data } : v)),
    });
  }
  function add(duplicate: boolean) {
    const n = m.floors,
      items = duplicate
        ? [
            ...m.items,
            ...copy(
              m.items.filter((i) => i.floor === f),
              n,
            ),
          ]
        : m.items;
    edit({ ...m, levels: [...m.levels, newLevel(n)], floors: n + 1, items });
    go(n);
  }
  function reorder(to: number) {
    const order = m.levels.map((_, i) => i);
    order.splice(f, 1);
    if (to >= 0) order.splice(to, 0, f);
    edit({
      ...m,
      levels: order.map((i) => m.levels[i]),
      floors: order.length,
      items: m.items
        .filter((i) => order.includes(i.floor))
        .map((i) => ({ ...i, floor: order.indexOf(i.floor) })),
    });
    go(Math.max(to, 0));
  }
  return (
    <div className="shelf" key={l.id}>
      <h3>Storeys</h3>
      {m.levels.map((v, n) => (
        <button
          key={v.id}
          className={"option " + (n === f ? "active" : "")}
          onClick={() => go(n)}
        >
          {v.name}
          <small>
            {elevation(m, n).toFixed(2)} m {v.locked ? "· locked" : ""}
          </small>
        </button>
      ))}
      <label>
        Floor name
        <input
          key={l.name}
          defaultValue={l.name}
          onBlur={(e) => {
            if (e.target.value) patch({ name: e.target.value });
          }}
        />
      </label>
      {(["height", "slab"] as const).map((k) => (
        <label key={k}>
          {k === "height" ? "Floor-to-floor" : "Slab"} · m
          <input
            type="number"
            step=".05"
            defaultValue={l[k]}
            onBlur={(e) => patch({ [k]: +e.target.value })}
          />
        </label>
      ))}
      <label>
        Base elevation · m
        <input
          type="number"
          step=".1"
          defaultValue={m.base}
          onBlur={(e) => edit({ ...m, base: +e.target.value })}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={l.locked}
          onChange={() => patch({ locked: !l.locked })}
        />{" "}
        Lock floor
      </label>
      <button disabled={m.floors >= 8} onClick={() => add(false)}>
        Add floor
      </button>
      <button disabled={m.floors >= 8} onClick={() => add(true)}>
        Duplicate floor
      </button>
      <button disabled={!f || l.locked} onClick={() => reorder(f - 1)}>
        Lower
      </button>
      <button
        disabled={f === m.floors - 1 || l.locked}
        onClick={() => reorder(f + 1)}
      >
        Raise
      </button>
      <button
        disabled={l.locked || m.floors === 1}
        onClick={() => {
          if (confirm("Remove this floor and its contents from the draft?"))
            reorder(-1);
        }}
      >
        Remove floor
      </button>
      {item && !["Door", "Window"].includes(item.kind) && (
        <label>
          Copy selection to
          <select
            value=""
            onChange={(e) => {
              if (e.target.value !== "")
                edit({
                  ...m,
                  items: [
                    ...m.items,
                    ...copy(
                      m.items.filter(
                        (i) => i.id === item.id || i.parent === item.id,
                      ),
                      +e.target.value,
                    ),
                  ],
                });
            }}
          >
            <option value="">Choose floor</option>
            {m.levels.map(
              (v, j) =>
                j !== f &&
                !v.locked && (
                  <option value={j} key={v.id}>
                    {v.name}
                  </option>
                ),
            )}
          </select>
        </label>
      )}
    </div>
  );
}
