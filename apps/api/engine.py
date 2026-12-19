from decimal import ROUND_HALF_UP
from decimal import Decimal as D
from math import ceil, hypot
from typing import Literal
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field, model_validator
from shapely.geometry import LineString, box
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
    floor: int = Field(default=0, ge=0, le=2)

    @model_validator(mode="after")
    def check(self):
        UUID(self.id)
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


class Model(Strict):
    schemaVersion: Literal[1] = 1
    width: float = Field(ge=2, le=100)
    depth: float = Field(ge=2, le=100)
    floors: int = Field(default=1, ge=1, le=3)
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
        plot = box(-1e-6, -1e-6, self.width + 1e-6, self.depth + 1e-6)
        seen = []
        for i in self.items:
            if not plot.covers(i.shape) or i.floor >= self.floors:
                raise ValueError(i.name + " outside plot or floor")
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
                        raise ValueError("Overlap at " + i.name)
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

        q["Floor"] += area("Room")
        q["Column"] += area("Column") * 3
        q["Wall"] += 3 * area("Wall") - 2.1 * area("Door") - 1.2 * area("Window")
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
            or a[k].model_dump(exclude={"state"}) != b[k].model_dump(exclude={"state"})
            or b[k].state == "Planned"
            or a[k].state == "Field verified"
        )
    ]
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
            or i.model_dump(exclude={"state", "name", "color"})
            != b[k].model_dump(exclude={"state", "name", "color"})
        ):
            if i.state in ("Completed", "Field verified", "In progress"):
                work.append(k)
            if i.state == "Procured":
                purchased.append(k)
        details.append(dict(id=k, name=i.name, action=action, state=i.state))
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
        and abs(i.w - room.w) + abs(i.h - room.h) < 1e-5
    ][:16]:
        data = m.model_dump()
        for i in data["items"]:
            for src, dst in [(room, other), (other, room)]:
                if i["id"] == src.id or i["parent"] == src.id:
                    u, v = ("w", "h") if i["kind"] in services else ("x", "y")
                    i[u] += dst.x - src.x
                    i[v] += dst.y - src.y
        try:
            candidate = Model.model_validate(data)
        except ValueError:
            continue
        result = impact(m, candidate)
        out.append(dict(name=other.name, model=candidate, report=result))
    return sorted(
        out,
        key=lambda x: (
            x["report"]["blocked"],
            x["report"]["days"],
            D(x["report"]["cost"]),
        ),
    )
