import { useState } from "react";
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
}: {
  pick: (s: string) => void;
  tool: string;
}) {
  const [cat, choose] = useState("All"),
    [query, search] = useState(""),
    [favs, save] = useState<string[]>(() =>
      JSON.parse(localStorage.getItem("sayo-stars") || "[]"),
    );
  return (
    <div className="shelf">
      <h3>Products</h3>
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
      {cat === "Custom" && (
        <button className="primary" onClick={() => pick("Extrude")}>
          Draw custom profile
        </button>
      )}
      {catalog
        .filter(
          (a) =>
            (cat === "All" ||
              a.category === cat ||
              (cat === "Favourites" && favs.includes(a.asset))) &&
            a.name.toLowerCase().includes(query.toLowerCase()),
        )
        .map((a) => (
          <div className="asset" key={a.asset}>
            <button
              className={tool === "@" + a.asset ? "active" : ""}
              draggable
              onDragStart={(e) =>
                e.dataTransfer.setData("text/plain", "@" + a.asset)
              }
              onClick={() => pick("@" + a.asset)}
            >
              <a.icon />
              <span>
                {a.name}
                <small>
                  {a.w} × {a.h} × {a.height} m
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
