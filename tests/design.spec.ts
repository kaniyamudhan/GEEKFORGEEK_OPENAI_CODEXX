import { test, expect } from "@playwright/test";
import {
  metres,
  area,
  perimeter,
  roomArea,
  elevation,
  normalize,
  measure,
} from "../apps/web/design";
import { walkEngine, blockers } from "../apps/web/walk";
import { PerspectiveCamera } from "three";
import type { Item, Model } from "../apps/web/model";
test("SI entry, dimensions and irregular area", () => {
  expect(metres("10 ft 6 in")).toBeCloseTo(3.2004);
  expect(metres("230 mm")).toBe(0.23);
  expect(metres("3.25 m")).toBe(3.25);
  expect(metres("20 cm")).toBe(0.2);
  expect(metres("not valid")).toBeNaN();
  expect(
    area([
      [0, 0],
      [3, 0],
      [3, 1],
      [1, 1],
      [1, 4],
      [0, 4],
    ]),
  ).toBe(6);
  expect(
    perimeter([
      [0, 0],
      [3, 0],
      [3, 4],
    ]),
  ).toBe(12);
  expect(measure([0, 0], [3, 4])).toContain("5.000 m");
  expect(
    roomArea({
      w: 4,
      h: 4,
      profile: [
        [0, 0],
        [1, 0],
        [1, 0.5],
        [0.5, 0.5],
        [0.5, 1],
        [0, 1],
      ],
    } as Item),
  ).toBe(12);
});
test("door collision gap, stair ascent, descent and locked furniture", () => {
  const item = (
    id: string,
    kind: string,
    x: number,
    y: number,
    w: number,
    h: number,
    floor = 0,
  ) => ({ id, kind, x, y, w, h, floor, name: id }) as Item;
  const wall = item("host", "Wall", 0, 4, 6, 0.2),
    door = { ...item("door", "Door", 1, 4, 1, 0.2), parent: "host" };
  expect(blockers([wall, door], 0, {})).toHaveLength(1);
  expect(blockers([wall, door], 0, { door: true }).map((i) => i.w)).toEqual([
    1, 4,
  ]);
  const m = normalize({
    floors: 2,
    items: [
      item("Living", "Room", 0, 0, 6, 6),
      item("Loft", "Room", 0, 0, 6, 6, 1),
      item("step", "Stair", 2, 1, 1, 4),
      item("seat", "Sofa", 0, 0, 1, 2),
    ],
  } as Model);
  expect(elevation(m, 1)).toBe(3.2);
  const p = { x: 2.5, z: 0.5, yaw: 0, pitch: 0, f: 0, seat: "" },
    keys = new Set(["KeyS"]);
  const c = new PerspectiveCamera(),
    player = walkEngine(m, c, [], {}, p, keys);
  for (let i = 0; i < 50; i++) player.update(0.05, 2);
  expect(p.f).toBe(1);
  expect(c.position.y).toBeCloseTo(4.79);
  keys.clear();
  keys.add("KeyW");
  for (let i = 0; i < 50; i++) player.update(0.05, 2);
  expect(p.f).toBe(0);
  keys.clear();
  keys.add("KeyA");
  for (let i = 0; i < 30; i++) player.update(0.05, 2);
  expect(p.x).toBeGreaterThan(1.14);
});

import { arrange } from "../apps/web/Furnish";
test("product recommendations fit around a door and keep existing assets", () => {
  const room = {
    id: "r",
    kind: "Room",
    x: 0,
    y: 0,
    w: 5,
    h: 5,
    floor: 0,
  } as Item;
  const door = { kind: "Door", x: 2, y: 0, w: 1, h: 0.14, floor: 0 } as Item;
  const m = { items: [room, door] } as Model;
  const options = arrange(
    m,
    room,
    "queen bed wardrobe study table and lighting",
  );
  expect(options[0].added.length).toBe(4);
  expect(
    options[0].added.every(
      (i) =>
        i.parent === "r" && (i.y >= 1.09 || i.x + i.w <= 1.05 || i.x >= 3.95),
    ),
  ).toBeTruthy();
  expect(m.items.length).toBe(2);
});

import {projection} from "../apps/web/Survey";
import {wings} from "../apps/web/exterior";
test("survey offsets and rectangular roof merging",()=>{
 const p=projection(80,0);
 expect(p.local([80.0001,-.0001])[0]).toBeCloseTo(11.13195,4);
 expect(p.local(p.world([10,14]))[1]).toBeCloseTo(14,7);
 expect(wings([0,4].map(x=>({kind:"Room",x,y:0,w:4,h:3} as import("../apps/web/model").Item)))).toEqual([{x:0,y:0,w:8,h:3}]);
});
