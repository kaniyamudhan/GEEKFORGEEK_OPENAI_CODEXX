export type Item = {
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
export const stages = ["Base", "Columns", "Walls", "Services", "Furniture"];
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
  model: Model;
  items: Item[];
  select: (s: string) => void;
  selected: string;
  marks: Record<string, string>;
};
