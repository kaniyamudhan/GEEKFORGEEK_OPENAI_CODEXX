from decimal import ROUND_HALF_UP
from decimal import Decimal as D
from math import ceil, hypot
from typing import Literal
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field, model_validator
from shapely.geometry import LineString, box, Polygon
from shapely.ops import unary_union
from .network import networks


def uid():
    return str(uuid4())


class Strict(BaseModel):
    model_config = ConfigDict(
        extra="forbid", allow_inf_nan=False, validate_default=True
    )


class Element(Strict):
    id: str = Field(default_factory=uid)
    kind: Literal[
        "Room",
        "Wall",
        "Door",
        "Window",
        "Column",
        "Pipe",
        "Wire",
        "Bed",
        "Sofa",
        "Table",
        "Counter",
        "Asset",
        "Stair",
    ]
    name: str = Field(min_length=1, max_length=50)
    x: float
    y: float
    w: float
    h: float
    parent: str | None = None
    state: Literal[
        "Planned", "Approved", "Procured", "In progress", "Completed", "Field verified"
    ] = "Planned"
    color: str = Field(default="#c99d71", pattern="^#[0-9a-fA-F]{6}$")
    floor: int = Field(default=0, ge=0, le=7)
    asset: str = Field(default="", max_length=45)
    finish: Literal["Default", "Oak", "Tile", "Fabric", "Stone", "Metal", "Paint"] = (
        "Default"
    )
    height: float = Field(default=1, ge=0.01, le=8)
    rotation: Literal[0, 90, 180, 270] = 0
    profile: list[tuple[float, float]] = Field(default_factory=list, max_length=100)
    diameter: float = Field(default=0.055, ge=0.005, le=0.6)
    rise: float = Field(default=0, ge=-1, le=10)

    @model_validator(mode="after")
    def check(self):
        UUID(self.id)
        if self.profile:
            if (
                self.kind not in ("Room", "Asset")
                or len(self.profile) < 3
                or any(not (0 <= x <= 1 and 0 <= y <= 1) for x, y in self.profile)
                or not self.shape.is_valid
                or self.shape.area < 0.001
            ):
                raise ValueError(
                    "Use a closed, non-crossing profile with at least three corners"
                )
        if self.kind in services:
            if self.length < 0.01:
                raise ValueError("Service too short")
        elif min(self.w, self.h) < 0.03:
            raise ValueError("Positive dimensions required")
        return self

    @property
    def length(self):
        return hypot(self.w, self.h)

    @property
    def shape(self):
        if self.profile:
            return Polygon(
                [(self.x + u * self.w, self.y + v * self.h) for u, v in self.profile]
            )
        return (
            LineString([(self.x, self.y), (self.x + self.w, self.y + self.h)])
            if self.kind in services
            else box(self.x, self.y, self.x + self.w, self.y + self.h)
        )


services = ("Pipe", "Wire")
openings = ("Door", "Window")
rates = {
    "Floor": 850,
    "Wall": 5200,
    "Pipe": 320,
    "Wire": 130,
    "Column": 7500,
    "Rework": 250,
}


class Level(Strict):
    id: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=50)
    height: float = Field(default=3.2, ge=2.7, le=6)
    slab: float = Field(default=0.2, ge=0.08, le=0.45)
    locked: bool = False


class Survey(Strict):
    lon: float = Field(ge=-180, le=180)
    lat: float = Field(ge=-85, le=85)
    source: str = Field(min_length=1, max_length=100)
    original: list[tuple[float, float]] = Field(min_length=3, max_length=100)
    measured: float | None = Field(default=None, gt=0, le=10000)

    @model_validator(mode="after")
    def validate_ring(self):
        if (any(abs(x)>180 or abs(y)>85 for x,y in self.original)
                or not Polygon(self.original).is_valid):
            raise ValueError("Invalid survey coordinates")
        return self


class Model(Strict):
    survey: Survey | None = None
    schemaVersion: Literal[1] = 1
    width: float = Field(ge=2, le=100)
    depth: float = Field(ge=2, le=100)
    floors: int = Field(default=1, ge=1, le=8)
    levels: list[Level] = Field(default_factory=list, max_length=8)
    boundary: list[tuple[float, float]] = Field(default_factory=list, max_length=100)
    base: float = Field(default=0, ge=-30, le=30)
    items: list[Element] = Field(max_length=400)
    rates: dict[str, float] = Field(default_factory=lambda: rates.copy())
    waste: float = Field(default=5, ge=0, le=100)
    mix: tuple[float, float, float] = (1, 2, 4)

    @model_validator(mode="after")
    def check(self):
        if (
            self.rates.keys() != rates.keys()
            or any(not 0 <= v <= 1e7 for v in self.rates.values())
            or not all(0.1 <= n <= 100 for n in self.mix)
        ):
            raise ValueError("Invalid rates or mix")
        index = {i.id: i for i in self.items}
        if len(index) != len(self.items):
            raise ValueError("Repeated ID")
        if not self.levels:
            self.levels = [
                Level(id=f"level-{f}", name=f"Floor {f}" if f else "Ground")
                for f in range(self.floors)
            ]
        if (
            len(self.levels) != self.floors
            or len(set(level_info.id for level_info in self.levels)) != self.floors
        ):
            raise ValueError("Check floor count and unique floor IDs")
        plot = box(-1e-6, -1e-6, self.width + 1e-6, self.depth + 1e-6)
        if self.boundary:
            if len(self.boundary) < 3:
                raise ValueError("Plot needs at least three corners")
            ring = Polygon(self.boundary)
            if not ring.is_valid or ring.area < 1 or not plot.covers(ring):
                raise ValueError(
                    "Boundary crosses itself, leaves the site or encloses less than 1 m². Move or remove a corner."
                )
            plot = ring.buffer(1e-6)
        seen = []
        for i in self.items:
            if not plot.covers(i.shape) or i.floor >= self.floors:
                raise ValueError(
                    f"{i.name} leaves the plot or floor. Move it inside or enlarge the plot. |{i.id}"
                )
            p = index.get(i.parent)
            if i.parent and (
                not p
                or p.floor != i.floor
                or p.kind not in ("Room", "Wall")
                or i.kind in ("Room", "Wall", "Column")
            ):
                raise ValueError("Invalid dependency")
            if i.kind in openings and (
                not p
                or p.kind != "Wall"
                or not p.shape.buffer(1e-6).covers(i.shape)
                or (p.w >= p.h and abs(i.h - p.h) > 1e-6)
                or (p.h > p.w and abs(i.w - p.w) > 1e-6)
            ):
                raise ValueError("Fit opening inside host wall")
            if i.kind == "Room" or i.kind in openings:
                for j in seen:
                    if (
                        j.floor == i.floor
                        and (j.kind == "Room") == (i.kind == "Room")
                        and j.shape.intersection(i.shape).area > 1e-6
                    ):
                        amount = j.shape.intersection(i.shape).area
                        raise ValueError(
                            f"{j.name} and {i.name} overlap by {amount:.5g} m² on {self.levels[i.floor].name}. Move or resize one to the shared edge, or undo. |{j.id}|{i.id}"
                        )
                seen.append(i)
        return self


def generate(width, depth, floors, variant, bedrooms=3):
    items = []
    for floor in range(floors):

        def add(kind, name, x, y, w, h, parent=None, state="Planned", color="#c99d71"):
            i = Element(
                kind=kind,
                name=name,
                x=x,
                y=y,
                w=w,
                h=h,
                parent=parent,
                state=state,
                floor=floor,
                color=color,
            )
            items.append(i)
            return i.id

        names = [
            "Living",
            "Kitchen",
            "Bedroom 1",
            "Bath 1",
            "Pooja",
            "Parking",
            "Bath 2",
        ] + ["Bedroom " + str(k + 2) for k in range(bedrooms - 1)]
        if floor:
            names = ["Study" if n == "Parking" else n for n in names]
        cols = 3 if variant != 1 else 2
        rows = ceil(len(names) / cols)
        pad = (0.55, 0.85, 1.1)[variant]
        a = (width - 2 * pad) / cols
        b = (depth - 2 * pad) / rows
        if min(a, b) < 2:
            raise ValueError("Insufficient plot for 2 m bays and margins")
        if variant == 2:
            names[1], names[3] = names[3], names[1]
        for k, n in enumerate(names):
            x = pad + k % cols * a
            y = pad + k // cols * b
            r = add(
                "Room",
                n,
                x,
                y,
                a,
                b,
                state="Completed" if n == "Kitchen" else "Planned",
                color="#d9eeea" if n.startswith("Bath") else "#f6efe3",
            )
            if n == "Kitchen":
                add(
                    "Counter",
                    "Kitchen counter",
                    x + 0.28,
                    y + 0.3,
                    a - 0.55,
                    0.55,
                    r,
                    "Completed",
                )
                add(
                    "Pipe",
                    "Sink supply",
                    0.2,
                    y + 0.6,
                    x + 0.5 - 0.2,
                    0,
                    r,
                    "Completed",
                )
                add(
                    "Wire",
                    "Hob feed",
                    width - 0.2,
                    y + 0.9,
                    x + 0.9 - width + 0.2,
                    0,
                    r,
                    "Procured",
                )
            if n.startswith("Bedroom"):
                add("Bed", "Bed", x + 0.25, y + 0.28, 1.42, 1.65, r)
            if n == "Living":
                add("Sofa", "Sofa", x + 0.3, y + 0.4, 1.6, 0.75, r, color="#7f9f98")
            wall = add("Wall", "Partition", x, y, a, 0.14, state="Completed")
            add(
                "Window" if k < cols else "Door",
                "Window" if k < cols else "Door",
                x + 0.35,
                y,
                1,
                0.14,
                wall,
            )
        for c in range(cols + 1):
            x = pad + c * a
            wall = add("Wall", "Long wall", x, pad, 0.14, b * rows, state="Completed")
            if c < cols:
                add("Door", "Door", x, pad + b - 1.2, 0.14, 0.9, wall)
        add("Wall", "Rear wall", pad, pad + b * rows, a * cols, 0.14)
        add(
            "Column",
            "Frame",
            pad + a - 0.1,
            pad + b - 0.1,
            0.35,
            0.35,
            state="Approved",
        )
    return Model(width=width, depth=depth, floors=floors, items=items)


def money(x):
    return str(D(str(x)).quantize(D(".01"), rounding=ROUND_HALF_UP))


def quantities(m):
    q = dict.fromkeys(list(rates)[:-1], 0.0)
    for f in range(m.floors):
        level = [i for i in m.items if i.floor == f]

        def area(kind):
            return unary_union([i.shape for i in level if i.kind == kind]).area

        H = m.levels[f].height - m.levels[min(f + 1, m.floors - 1)].slab
        q["Floor"] += area("Room")
        q["Column"] += area("Column") * H
        q["Wall"] += H * area("Wall") - 2.1 * area("Door") - 1.2 * area("Window")
        for i in level:
            if i.kind in services:
                q[i.kind] += i.length
    q = {k: round(v, 6) for k, v in q.items()}
    costs = {k: money(D(str(v)) * D(str(m.rates[k]))) for k, v in q.items()}
    dry = q["Column"] * 1.54 * (1 + m.waste / 100)
    return dict(
        q=q,
        costs=costs,
        total=money(sum(map(D, costs.values()))),
        mix=[round(dry * v / sum(m.mix), 5) for v in m.mix],
        bricks=ceil(q["Wall"] * 500 * (1 + m.waste / 100)),
    )


def impact(old, new):
    a = {i.id: i for i in old.items}
    b = {i.id: i for i in new.items}
    changed = {k for k in a.keys() | b.keys() if a.get(k) != b.get(k)}

    def physical(m, i):
        level_info = m.levels[i.floor]
        return (
            round(m.base + sum(x.height for x in m.levels[: i.floor]), 6),
            level_info.height,
            level_info.slab,
        )

    shifted = {
        k for k in a.keys() & b.keys() if physical(old, a[k]) != physical(new, b[k])
    }
    changed |= shifted
    groups, links = networks(new)
    _, old_links = networks(old)
    affected = changed.copy()
    while True:
        more = {i.id for i in old.items + new.items if i.parent in affected} - affected
        more.update(
            n for k in affected for n in links[k] + old_links[k] if n not in affected
        )
        if not more:
            break
        affected.update(more)
    conflicts = []
    for i in new.items:
        if i.kind in services:
            for j in new.items:
                if (
                    j.kind == "Column"
                    and j.floor == i.floor
                    and i.shape.intersects(j.shape)
                ):
                    conflicts.append([i.id, j.id])
    protected = [
        k
        for k in changed
        if k in a
        and (
            a[k].state == "Field verified"
            or (a[k].kind == "Column" and a[k].state != "Planned")
        )
        and (
            k not in b
            or k in shifted
            or a[k].model_dump(exclude={"state"}) != b[k].model_dump(exclude={"state"})
            or b[k].state == "Planned"
            or a[k].state == "Field verified"
        )
    ]
    for f, level_info in enumerate(old.levels):
        if level_info.locked and (
            f >= new.floors
            or level_info.id != new.levels[f].id
            or level_info.height != new.levels[f].height
            or level_info.slab != new.levels[f].slab
            or any(i.id in changed for i in old.items + new.items if i.floor == f)
        ):
            protected.append(level_info.id)
    work = []
    purchased = []
    details = []
    for k in sorted(affected):
        i = a.get(k) or b[k]
        action = (
            "Added"
            if k not in a
            else "Removed"
            if k not in b
            else "Dependent"
            if k not in changed
            else "Modified"
        )
        if k in a and (
            k not in b
            or k in shifted
            or i.model_dump(exclude={"state", "name", "color"})
            != b[k].model_dump(exclude={"state", "name", "color"})
        ):
            if i.state in ("Completed", "Field verified", "In progress"):
                work.append(k)
            if i.state == "Procured":
                purchased.append(k)
        details.append(dict(id=k, name=i.name, action=action, state=i.state))
    collisions = []
    fixtures = [
        i
        for i in new.items
        if i.kind in ("Asset", "Sofa", "Bed", "Table", "Counter", "Stair")
    ]
    for i in fixtures:
        for j in new.items:
            if (
                i.floor != j.floor
                or i.id == j.id
                or j.kind in services + openings + ("Room",)
            ):
                continue
            if j.kind not in ("Wall", "Column") and j.id < i.id:
                continue
            if i.shape.intersection(j.shape).area > 1e-5:
                collisions.append([i.id, j.id])
    before = quantities(old)
    after = quantities(new)
    delta = D(after["total"]) - D(before["total"])
    rework = money(D(str(new.rates["Rework"])) * len(work))
    # Installed service runs are sunk cost. Replacing a route requires a new run.
    lost = {
        k: round(sum(i.length for i in old.items if i.id in work and i.kind == k), 6)
        for k in services
    }
    replacement = money(sum(D(str(v)) * D(str(new.rates[k])) for k, v in lost.items()))
    tasks = [
        dict(day=1 + j // 2, element=k, task="Rework " + a[k].name)
        for j, k in enumerate(sorted(work))
    ]
    return dict(
        collisions=collisions,
        networks=groups,
        tasks=tasks,
        lost=lost,
        replacement=replacement,
        details=details,
        work=work,
        purchased=purchased,
        protected=protected,
        conflicts=conflicts,
        before=before,
        after=after,
        delta={k: round(v - before["q"][k], 6) for k, v in after["q"].items()},
        rework=rework,
        cost=money(delta + D(rework) + D(replacement)),
        days=ceil(len(work) / 2),
        blocked=bool(protected or conflicts),
    )


def options(m, key):
    room = next((i for i in m.items if i.id == key and i.kind == "Room"), None)
    if not room:
        raise ValueError("Select a room")
    out = []
    for other in [
        i
        for i in m.items
        if i.kind == "Room"
        and i.floor == room.floor
        and i.id != key
        and not any(e.kind == "Stair" and e.parent in (key, i.id) for e in m.items)
    ][:16]:
        data = m.model_dump()
        for i in data["items"]:
            for src, dst in [(room, other), (other, room)]:
                if i["id"] == src.id or i["parent"] == src.id:
                    u, v = ("w", "h") if i["kind"] in services else ("x", "y")
                    i[u] += dst.x - src.x
                    i[v] += dst.y - src.y
                    if i["id"] == src.id:
                        i.update(w=dst.w, h=dst.h, profile=dst.profile)
                    elif (
                        i["kind"] not in services
                        and abs(src.w - dst.w) + abs(src.h - dst.h) > 1e-5
                    ):
                        for axis, size in (("x", "w"), ("y", "h")):
                            origin = getattr(dst, axis)
                            i[axis] = min(
                                i[axis], origin + getattr(dst, size) - i[size] - 0.12
                            )
        try:
            candidate = Model.model_validate(data)
        except ValueError:
            continue
        zones = {
            i.id: i.shape.buffer(1e-6)
            for i in candidate.items
            if i.id in (key, other.id)
        }
        if any(
            i.parent in zones
            and i.kind not in services
            and not zones[i.parent].covers(i.shape)
            for i in candidate.items
        ):
            continue
        result = impact(m, candidate)
        if result["collisions"]:
            continue
        out.append(dict(name=other.name, model=candidate, report=result))
    return sorted(
        out,
        key=lambda x: (
            x["report"]["blocked"],
            x["report"]["days"],
            D(x["report"]["cost"]),
        ),
    )
