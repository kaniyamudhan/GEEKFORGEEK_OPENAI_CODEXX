export type Point = [number, number];
export type Level = {
  id: string;
  name: string;
  height: number;
  slab: number;
  locked: boolean;
};
export type Item = {
  asset?: string;
  finish?: string;
  rotation?: number;
  height?: number;
  profile?: Point[];
  rise?: number;
  diameter?: number;
  id: string;
  kind: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  parent: string | null;
  state: string;
  color: string;
  floor: number;
};
export type Model = {
  survey?: {lon:number;lat:number;source:string;original:Point[];measured:number|null}|null;
  levels: Level[];
  base: number;
  boundary: Point[];
  schemaVersion: 1;
  width: number;
  depth: number;
  floors: number;
  items: Item[];
  rates: Record<string, number>;
  mix: number[];
  waste: number;
};
export type Impact = {
  collisions: string[][];
  networks: {
    floor: number;
    kind: string;
    nodes: number;
    components: number;
    junctions: number;
  }[];
  replacement: string;
  tasks: { day: number; element: string; task: string }[];
  details: { id: string; name: string; action: string; state: string }[];
  work: string[];
  purchased: string[];
  protected: string[];
  conflicts: string[][];
  delta: Record<string, number>;
  rework: string;
  cost: string;
  days: number;
  blocked: boolean;
  after: {
    total: string;
    costs: Record<string, string>;
    q: Record<string, number>;
    bricks: number;
    mix: number[];
  };
};
export type Project = {
  status: string;
  favourite: number;
  modified: string;
  id: string;
  name: string;
  location: string;
  budget: number;
  revision: number;
  model: Model;
  report: Impact;
};
export type Option = { name: string; model: Model; report: Impact };
export type Profile = {
  name: string;
  role: string;
  bio: string;
  location: string;
  public: boolean;
  properties: { name: string; year: string; details: string }[];
};
export type User = {
  id: string;
  profile: Profile;
  projects: Project[];
  certs: { name: string; id: string }[];
};
export const api = "/api/v1";
export async function request<T = void>(
  path: string,
  data?: unknown,
): Promise<T> {
  const file = data instanceof FormData;
  const r = await fetch(api + path, {
    method: data ? "POST" : "GET",
    headers: {
      "X-Sayo": "1",
      ...(file ? {} : { "Content-Type": "application/json" }),
    },
    body: file ? data : JSON.stringify(data),
  });
  const body = await r.json();
  if (!r.ok)
    throw new Error(
      typeof body.detail === "string"
        ? body.detail
        : body.detail?.[0]?.msg || "Check input",
    );
  return body;
}
export const inr = (v: string | number) =>
  Number(v).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
export const service = (i: Item) => ["Pipe", "Wire"].includes(i.kind);
export const opening = (i: Item) => ["Door", "Window"].includes(i.kind);
export const stages = [
  "Land",
  "Slabs",
  "Columns",
  "Walls",
  "Openings",
  "Stairs",
  "Water",
  "Power",
  "Furniture",
  "Roof",
];
export const finalStep = stages.length - 1;
export const phase = (i: Item) =>
  i.kind === "Room"
    ? 1
    : i.kind === "Column"
      ? 2
      : i.kind === "Wall"
        ? 3
        : opening(i)
          ? 4
          : i.kind === "Stair"
            ? 5
            : i.kind === "Pipe"
              ? 6
              : i.kind === "Wire"
                ? 7
                : 8;
export const stage = (i: Item) =>
  i.kind === "Room"
    ? 0
    : i.kind === "Column"
      ? 1
      : i.kind === "Wall" || opening(i)
        ? 2
        : service(i)
          ? 3
          : 4;
export const color = (i: Item) =>
  (
    ({
      Wall: "#34484a",
      Column: "#a26443",
      Pipe: "#007cca",
      Wire: "#ed8c17",
      Window: "#64c1d2",
      Door: "#fefdf8",
    }) as Record<string, string>
  )[i.kind] || i.color;
export type View = {
  roof?: boolean;
  model: Model;
  items: Item[];
  select: (s: string) => void;
  selected: string;
  marks: Record<string, string>;
};
