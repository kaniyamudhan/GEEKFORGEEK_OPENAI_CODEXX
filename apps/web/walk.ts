import * as T from "three";
import { type Item, type Model, type Point, service, opening } from "./model";
import { inside, elevation } from "./design";
import { type Action } from "./meshes";
export function contains(i: Item, x: number, z: number) {
  return i.profile?.length
    ? inside([(x - i.x) / i.w, (z - i.y) / i.h], i.profile)
    : x >= i.x && x <= i.x + i.w && z >= i.y && z <= i.y + i.h;
}
export function blockers(
  items: Item[],
  f: number,
  states: Record<string, boolean>,
) {
  const list = items.filter((i) => i.floor === f);
  const boxes: Item[] = [];
  for (const i of list) {
    if (
      i.kind === "Room" ||
      i.kind === "Stair" ||
      service(i) ||
      opening(i) ||
      i.asset === "mat"
    )
      continue;
    if (i.kind !== "Wall") {
      boxes.push(i);
      continue;
    }
    const horizontal = i.w > i.h;
    const doors = list
      .filter((d) => d.kind === "Door" && d.parent === i.id && states[d.id])
      .sort((a, b) => (horizontal ? a.x - b.x : a.y - b.y));
    let pos = horizontal ? i.x : i.y;
    function add(end: number) {
      if (end > pos)
        boxes.push(
          horizontal
            ? { ...i, x: pos, w: end - pos }
            : { ...i, y: pos, h: end - pos },
        );
    }
    for (const d of doors) {
      add(horizontal ? d.x : d.y);
      pos = horizontal ? d.x + d.w : d.y + d.h;
    }
    add(horizontal ? i.x + i.w : i.y + i.h);
  }
  return boxes;
}
export type Position = {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  f: number;
  seat: string;
};
export function walkEngine(
  m: Model,
  c: T.PerspectiveCamera,
  actions: Action[],
  state: Record<string, boolean>,
  p: Position,
  keys: Set<string>,
) {
  const rooms = m.items.filter((i) => i.kind === "Room"),
    stairs = m.items.filter(
      (i) => i.kind === "Stair" && i.floor < m.floors - 1,
    );
  const on = (f: number, x: number, z: number) =>
    rooms.find((i) => i.floor === f && contains(i, x, z));
  let b = blockers(m.items, p.f, state);
  const clear = (x: number, z: number) =>
    !!on(p.f, x, z) &&
    !b.some(
      (i) =>
        x > i.x - 0.16 &&
        x < i.x + i.w + 0.16 &&
        z > i.y - 0.16 &&
        z < i.y + i.h + 0.16,
    );
  function jump(id: string, f: number) {
    const landing = stairs.find((i) => i.id === id);
    if (landing) {
      const x = landing.x + landing.w / 2,
        z = landing.y - 0.27,
        old = p.f;
      p.f = landing.floor;
      b = blockers(m.items, p.f, state);
      if (!clear(x, z)) {
        p.f = old;
        b = blockers(m.items, old, state);
        return false;
      }
      Object.assign(p, { x, z, yaw: Math.PI, pitch: 0.12, seat: "" });
      return true;
    }
    const room =
      rooms.find((i) => i.id === id) ||
      rooms.find((i) => i.floor === f && i.name === "Living") ||
      rooms.find((i) => i.floor === f);
    if (!room) return false;
    const old = p.f;
    p.f = room.floor;
    b = blockers(m.items, p.f, state);
    const pts: Point[] = [
      [room.x + 1.52, room.y + 1.58],
      [room.x + room.w / 2, room.y + room.h / 2],
    ];
    for (let x = 0.4; x < room.w; x += 0.4)
      for (let z = 0.4; z < room.h; z += 0.4)
        pts.push([room.x + x, room.y + z]);
    const dest = pts.find(
      ([x, z]) =>
        contains(room, x, z) &&
        clear(x, z) &&
        !stairs.some((s) => contains(s, x, z)),
    );
    if (!dest) {
      p.f = old;
      b = blockers(m.items, old, state);
      return false;
    }
    Object.assign(p, {
      x: dest[0],
      z: dest[1],
      yaw: Math.PI,
      pitch: -0.15,
      seat: "",
    });
    return true;
  }
  if (!Number.isFinite(p.x) || !on(p.f, p.x, p.z)) jump("", p.f);
  let returnTo = { ...p };
  if (p.seat) {
    const seat = p.seat;
    if (jump("", p.f)) {
      returnTo = { ...p };
      const i = m.items.find((i) => i.id === seat);
      if (i) Object.assign(p, { seat, x: i.x + i.w / 2, z: i.y + i.h * 0.53 });
    }
  }
  function nearby() {
    const here = on(p.f, p.x, p.z);
    if (p.seat)
      return actions.filter(
        (a) =>
          a.item.id === p.seat ||
          (a.item.asset === "tv" && a.item.parent === here?.id),
      );
    const distance = (i: Item) =>
      Math.hypot(p.x - i.x - i.w / 2, p.z - i.y - i.h / 2);
    return actions
      .filter(
        ({ item: i, type }) =>
          i.floor === p.f &&
          distance(i) < (type === "TV" ? 4 : 2.45) &&
          (!i.parent || type === "Door" || i.parent === here?.id),
      )
      .sort((a, b) => distance(a.item) - distance(b.item));
  }
  function action(a: Action) {
    const i = a.item;
    if (a.type === "Seat") {
      if (p.seat) Object.assign(p, returnTo);
      else {
        returnTo = { ...p };
        Object.assign(p, {
          x: i.x + i.w / 2,
          z: i.y + i.h * 0.53,
          seat: i.id,
          pitch: -0.04,
          yaw: Math.PI - ((i.rotation || 0) * Math.PI) / 180,
        });
      }
    } else {
      if (
        a.type === "Door" &&
        state[i.id] &&
        p.x >= i.x - 0.17 &&
        p.x <= i.x + i.w + 0.17 &&
        p.z >= i.y - 0.17 &&
        p.z <= i.y + i.h + 0.17
      )
        return false;
      state[i.id] = !state[i.id];
      b = blockers(m.items, p.f, state);
    }
    return true;
  }
  function update(dt: number, speed: number) {
    const u = Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
      v = Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
    const length =
      (Math.min(dt, 0.05) * speed * (keys.has("ShiftLeft") ? 1.6 : 1)) /
      Math.max(1, Math.hypot(u, v));
    const dx = (u * Math.cos(p.yaw) + v * Math.sin(p.yaw)) * length,
      dz = (v * Math.cos(p.yaw) - u * Math.sin(p.yaw)) * length;
    const flight = stairs.find(
      (i) =>
        (i.floor === p.f && contains(i, p.x, p.z)) ||
        (i.floor === p.f - 1 && contains(i, p.x, p.z)),
    );
    if (!p.seat) {
      const test = (x: number, z: number) => {
        if (
          flight &&
          z >= flight.y &&
          z <= flight.y + flight.h &&
          (x < flight.x || x > flight.x + flight.w)
        )
          return false;
        for (const i of stairs)
          if (
            contains(i, x, z) &&
            !contains(i, p.x, p.z) &&
            ((i.floor === p.f && p.z > i.y + 0.18) ||
              (i.floor === p.f - 1 && p.z < i.y + i.h - 0.18))
          )
            return false;
        return clear(x, z);
      };
      if (test(p.x + dx, p.z)) p.x += dx;
      if (test(p.x, p.z + dz)) p.z += dz;
      if (flight && !contains(flight, p.x, p.z)) {
        const f = flight.floor + (p.z >= flight.y + flight.h ? 1 : 0);
        if (f !== p.f && on(f, p.x, p.z)) {
          p.f = f;
          b = blockers(m.items, f, state);
        }
      }
    }
    const s = stairs.find(
      (i) => (i.floor === p.f || i.floor === p.f - 1) && contains(i, p.x, p.z),
    );
    const Y = s
      ? elevation(m, s.floor) + ((p.z - s.y) / s.h) * m.levels[s.floor].height
      : elevation(m, p.f);
    c.position.set(p.x, Y + (p.seat ? 1.12 : 1.59), p.z);
    c.rotation.set(p.pitch, p.yaw, 0, "YXZ");
    return s ? "Stair" : on(p.f, p.x, p.z)?.name || "Landing";
  }
  return { jump, nearby, action, update };
}
