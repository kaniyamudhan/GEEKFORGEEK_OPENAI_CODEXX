import { useState } from "react";
import { getAsset } from "./Library";
import { type Item, type Model, service } from "./model";
const briefs: Record<string, string> = {
  Bedroom: "queen wardrobe desk lamp",
  Living: "sofa tv coffee lamp",
  Kitchen: "sink fridge island",
  Bathroom: "toilet basin shower",
  Pooja: "mandir diya",
  Gym: "treadmill weights mat",
  Parking: "car",
  Office: "desk chair plant",
};
const words: Record<string, string> = {
  bed: "queen",
  lighting: "lamp",
  light: "lamp",
  study: "desk",
  television: "tv",
  refrigerator: "fridge",
  washbasin: "basin",
  dumbbells: "weights",
  yoga: "mat",
  couch: "sofa",
};
export function arrange(m: Model, room: Item, brief: string) {
  const wanted = [
    ...new Set(
      brief
        .toLowerCase()
        .match(/[a-z]+/g)
        ?.map((w) => words[w] || w)
        .filter((k) => getAsset("@" + k)) || [],
    ),
  ].slice(0, 10);
  const fixed = m.items.filter(
    (i) => i.floor === room.floor && i.kind !== "Room" && !service(i),
  );
  const possibilities: { added: Item[]; missing: string[]; score: number }[] =
    [];
  for (let phase = 0; phase < 4; phase++) {
    const added: Item[] = [],
      missing: string[] = [];
    let score = 0;
    for (const name of wanted) {
      const {
        kind,
        w,
        h,
        asset,
        name: label,
        height,
        color,
      } = getAsset("@" + name)!;
      let best: Item | undefined,
        max = -Infinity;
      for (let edge = 0; edge < 4; edge++) {
        const turn = (edge + phase) % 4,
          W = turn % 2 ? h : w,
          D = turn % 2 ? w : h;
        if (room.w < W + 0.46 || room.h < D + 0.46) continue;
        for (let j = 0; j < 9; j++) {
          const u = turn === 1 ? 1 : turn === 3 ? 0 : j / 8,
            v = turn === 0 ? 0 : turn === 2 ? 1 : j / 8;
          const x = room.x + 0.23 + (room.w - W - 0.46) * u,
            y = room.y + 0.23 + (room.h - D - 0.46) * v;
          const occupied = [...fixed, ...added].some((i) => {
            const pad =
              i.kind === "Door"
                ? 0.95
                : i.kind === "Window" && height > 1
                  ? 0.4
                  : 0.08;
            return (
              i.x < x + W + pad &&
              i.x + i.w + pad > x &&
              i.y < y + D + pad &&
              i.y + i.h + pad > y
            );
          });
          if (occupied) continue;
          const dist = Math.hypot(
            room.x + room.w / 2 - x - W / 2,
            room.y + room.h / 2 - y - D / 2,
          );
          const quality = dist - edge * 0.05;
          if (quality <= max) continue;
          max = quality;
          best = {
            kind,
            id: crypto.randomUUID(),
            name: label,
            asset,
            x,
            y,
            w: W,
            h: D,
            height,
            color,
            rotation: turn * 90,
            floor: room.floor,
            parent: room.id,
            state: "Planned",
          };
        }
      }
      if (best) {
        added.push(best);
        score += max;
      } else missing.push(label);
    }
    if (added.length) possibilities.push({ added, missing, score });
  }
  return possibilities.sort(
    (a, b) => b.added.length - a.added.length || b.score - a.score,
  );
}
export function Furnish({
  m,
  room,
  edit,
}: {
  m: Model;
  room: Item;
  edit: (m: Model) => void;
}) {
  const category =
    Object.keys(briefs).find((k) => room.name.includes(k)) || "Bedroom";
  const [brief, set] = useState(briefs[category]),
    [results, show] = useState<ReturnType<typeof arrange>>();
  return (
    <details>
      <summary>Furnish this room</summary>
      {room.profile?.length ? (
        <p>Use manual placement for polygon rooms.</p>
      ) : (
        <>
          <select
            aria-label="Room pack"
            defaultValue={category}
            onChange={(e) => {
              set(briefs[e.target.value]);
              show(undefined);
            }}
          >
            {Object.keys(briefs).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <input
            aria-label="Furnishing request"
            value={brief}
            onChange={(e) => {
              set(e.target.value);
              show(undefined);
            }}
          />
          <button
            className="outline"
            onClick={() => show(arrange(m, room, brief))}
          >
            Suggest arrangements
          </button>
          <small>
            Local product keywords. Ranked by fit count and distance from the
            centre. Check circulation.
          </small>
          {results && !results.length && (
            <p>No matching products fit the clear space.</p>
          )}
          {results?.map((r, j) => (
            <button
              key={j}
              onClick={() => {
                edit({ ...m, items: [...m.items, ...r.added] });
                show(undefined);
              }}
            >
              Preview {j + 1} · {r.added.map((i) => i.name).join(", ")}{" "}
              {r.missing.length ? " · skipped " + r.missing.join(", ") : ""}
            </button>
          ))}
        </>
      )}
    </details>
  );
}
