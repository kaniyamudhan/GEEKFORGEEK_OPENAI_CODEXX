import { useState } from "react";
import type { Point, Model } from "./model";
import { area, footprint } from "./design";

export function projection(lon: number, lat: number) {
  const rad = Math.PI / 180,
    p = lat * rad,
    e = 0.00669437999014,
    q = 1 - e * Math.sin(p) ** 2;
  const east = (6378137 * rad * Math.cos(p)) / Math.sqrt(q),
    south = (6378137 * rad * (1 - e)) / q ** 1.5;
  return {
    local: ([x, y]: Point): Point => [(x - lon) * east, (lat - y) * south],
    world: ([x, y]: Point): Point => [lon + x / east, lat - y / south],
  };
}
export default function Survey({
  m,
  edit,
}: {
  m: Model;
  edit: (m: Model) => void;
}) {
  const s = m.survey,
    ring = footprint(m);
  const [origin, setOrigin] = useState(s ? [s.lon, s.lat].join(",") : ""),
    [csv, input] = useState(""),
    [source, label] = useState(s?.source || "Manual"),
    [measured, set] = useState(String(s?.measured ?? "")),
    [error, warn] = useState("");
  function apply() {
    try {
      const parse = (line: string): Point => {
        const parts = line.split(",");
        if (
          parts.length !== 2 ||
          parts.some((v) => !v.trim() || !Number.isFinite(+v))
        )
          throw Error();
        const [x, y] = parts.map(Number);
        if (Math.abs(x) > 180 || Math.abs(y) > 85) throw Error();
        return [x, y];
      };
      const imported = csv.trim() ? csv.trim().split(/\r?\n/).map(parse) : null;
      if (imported && String(imported[0]) === String(imported.at(-1)))
        imported.pop();
      const [lon, lat] = imported
        ? [
            Math.min(...imported.map((p) => p[0])),
            Math.max(...imported.map((p) => p[1])),
          ]
        : parse(origin);
      const proj = projection(lon, lat),
        boundary = imported?.map(proj.local) ?? ring;
      const width = Math.max(...boundary.map((p) => p[0])),
        depth = Math.max(...boundary.map((p) => p[1]));
      if (
        boundary.length < 3 ||
        boundary.length > 100 ||
        area(boundary) < 1 ||
        width > 100 ||
        depth > 100 ||
        !source.trim() ||
        (measured && !(+measured > 0 && +measured <= 10000))
      )
        throw Error();
      edit({
        ...m,
        ...(imported
          ? { boundary, width: Math.max(2, width), depth: Math.max(2, depth) }
          : {}),
        survey: {
          lon,
          lat,
          source,
          measured: measured ? +measured : null,
          original: imported ?? s?.original ?? ring.map(proj.world),
        },
      });
      setOrigin([lon, lat].join(","));
      input("");
      warn("");
    } catch {
      warn(
        "Check decimal longitude, latitude, source and area. Use 3–100 corners within 100 × 100 m.",
      );
    }
  }
  const geo = s && projection(s.lon, s.lat),
    pts = geo && ring.map(geo.world);
  return (
    <details>
      <summary>Land · WGS84 survey</summary>
      <p>
        Private preliminary coordinates · north up. No ownership or legal
        verification. CSV replaces the draft boundary and anchors its northwest
        bounds.
      </p>
      <label>
        Origin · longitude, latitude
        <input value={origin} onChange={(e) => setOrigin(e.target.value)} />
      </label>
      <label>
        Survey CSV · lon,lat per line
        <textarea
          style={{ width: "100%" }}
          value={csv}
          onChange={(e) => input(e.target.value)}
        />
      </label>
      <label>
        Source
        <input
          maxLength={100}
          value={source}
          onChange={(e) => label(e.target.value)}
        />
      </label>
      <label>
        Field area · m²
        <input
          type="number"
          value={measured}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button onClick={apply}>Apply survey</button>
      {error && <p className="error">{error}</p>}
      {s && geo && pts && (
        <>
          <svg
            width="100%"
            height="175"
            viewBox={[-1, -1, m.width + 2, m.depth + 2].join(" ")}
            style={{ background: "#e2efec" }}
          >
            <polygon
              points={ring.join(" ")}
              fill="#99cdc1"
              stroke="#12685e"
              strokeWidth=".08"
            />
            {m.items
              .filter((i) => i.floor === 0 && i.kind === "Room")
              .map((i) => (
                <polygon
                  key={i.id}
                  points={(i.profile?.length
                    ? i.profile
                    : [
                        [0, 0],
                        [1, 0],
                        [1, 1],
                        [0, 1],
                      ]
                  )
                    .map(([x, y]) => [i.x + x * i.w, i.y + y * i.h])
                    .join(" ")}
                  fill="#fffbef"
                  stroke="#576b6c"
                  strokeWidth=".05"
                />
              ))}
            <polygon
              points={s.original.map(geo.local).join(" ")}
              stroke="#b46221"
              fill="none"
              strokeWidth=".12"
              strokeDasharray=".3 .16"
            />
          </svg>
          <p>
            Survey in amber · ground rooms in white ·{" "}
            {(area(ring) / 40.468564224).toFixed(3)} cent{" "}
            {s.measured != null &&
              " · design − field " +
                (area(ring) - s.measured).toFixed(2) +
                " m²"}
          </p>
          {ring.map(([x, y], j) => {
            const [u, v] = ring[(j + 1) % ring.length];
            return (
              <div key={j}>
                {j + 1} → {((j + 1) % ring.length) + 1} ·{" "}
                {Math.hypot(u - x, v - y).toFixed(2)} m ·{" "}
                {(
                  (360 + (Math.atan2(u - x, y - v) * 180) / Math.PI) %
                  360
                ).toFixed(1)}
                °
              </div>
            );
          })}
          <a
            download="site.geojson"
            href={
              "data:application/geo+json;charset=utf-8," +
              encodeURIComponent(
                JSON.stringify({
                  type: "Feature",
                  properties: { source: s.source, preliminary: true },
                  geometry: {
                    type: "Polygon",
                    coordinates: [[...pts, pts[0]]],
                  },
                }),
              )
            }
          >
            Export private GeoJSON
          </a>
        </>
      )}
    </details>
  );
}
