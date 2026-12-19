"""Room bands. Each letter spans a bay, repeated letters extend that room."""

from functools import lru_cache
from shapely.geometry import box
from shapely.ops import unary_union
from .engine import Element, Model, quantities

designs = [
    ("Courtyard duplex", "L-shaped", "LLK/BDP/AT.", 2),
    ("Garden villa", "U-shaped", "LLKA/BDQT/P..G", 2),
    ("Family terrace", "G+2", "LLK/BTD/AGP", 3),
    ("South veranda", "Traditional", "LLQP/BDKT", 1),
    ("Quiet nest", "1 BHK", "LK/BT", 1),
    ("Orchard", "2 BHK", "LLT/BAK", 1),
    ("Lake house", "3 BHK", "LLK/BAT/CDD", 1),
    ("Long veranda", "4 BHK", "LLKK/BATQ/CDEN", 1),
    ("Studio loft", "Studio", "LL/KT", 1),
    ("East court", "T-shaped", "KLLB/.DT./.AP.", 1),
    ("Twin wings", "H-shaped", "B..K/LLDD/A..T", 2),
    ("Corner house", "Corner", "LL./DKT/BAP", 1),
    ("Palm mews", "Narrow", "L/D/K/B/T", 1),
    ("Hill view", "Stepped", "LL../DKT./BAGP", 1),
    ("Compact rental", "Rental", "LB/KT", 1),
    ("Atelier", "Home office", "LLS/DKT/BBP", 1),
    ("Practice", "Clinic", "RRX/YST", 1),
    ("Showroom", "Retail", "MMM/OSS", 1),
    ("Work loft", "Office", "OOS/SRT", 1),
    ("Open square", "Square", "LLK/DBT/QAP", 1),
    ("Monsoon", "Independent", "LLDK/BBTA", 1),
    ("Roof garden", "Triplex", "LL/KB/AT", 3),
]
names = dict(
    L="Living",
    K="Kitchen",
    D="Dining",
    B="Bedroom 1",
    A="Bedroom 2",
    C="Bedroom 3",
    E="Bedroom 4",
    T="Bathroom",
    P="Parking",
    G="Gym",
    Q="Pooja",
    S="Study",
    O="Office",
    R="Reception",
    X="Consultation",
    Y="Exam room",
    M="Showroom",
    N="Utility",
)


def defaults(j):
    name, style, plan, f = designs[j]
    rows = plan.split("/")
    w = len(rows[0]) * 3.8 + 1
    d = len(rows) * 5.2 + 1
    if style == "Square":
        w = d
    return name, style, w, d, f


def layout(j, width, depth, floors):
    if not 0 <= j < len(designs):
        raise ValueError("Unknown template")
    rows = designs[j][2].split("/")
    nx = len(rows[0])
    a = (width - 1) / nx
    b = (depth - 1) / len(rows)
    if a < 3 or b < (4.8 if floors > 1 else 3.5):
        raise ValueError(
            f"Increase plot to at least {nx * 3 + 1} × {len(rows) * (4.8 if floors > 1 else 3.5) + 1:g} m for this design"
        )
    # Give front living and social zones more depth than rear service rooms.
    extra = min(0.46, (b - 3.5) * 0.35)
    heights = [b] * len(rows)
    if len(rows) > 1:
        heights[0] += extra
        heights[-1] -= extra
    widths = [a] * nx
    if nx > 2:
        widths[0] += min(0.5, (a - 3) * 0.6)
        widths[1] -= min(0.5, (a - 3) * 0.6)
    parts = []
    items = []
    for f in range(floors):

        def add(
            k,
            n,
            x,
            y,
            w,
            h,
            parent=None,
            asset="",
            color="#c99d71",
            state="Planned",
            height=1,
        ):
            e = Element(
                kind=k,
                name=n,
                x=x,
                y=y,
                w=w,
                h=h,
                parent=parent,
                asset=asset,
                color=color,
                state=state,
                floor=f,
                height=height,
            )
            items.append(e)
            return e.id

        stair = False
        for z, row in enumerate(rows):
            for col, ch in enumerate(row):
                if ch == ".":
                    continue
                a, b = widths[col], heights[z]
                x = 0.5 + sum(widths[:col])
                y = 0.5 + sum(heights[:z])
                if not f:
                    parts.append(box(x - 0.3, y - 0.3, x + a + 0.3, y + b + 0.3))
                first = not col or row[col - 1] != ch
                if first:
                    end = col + 1
                    while end < nx and row[end] == ch:
                        end += 1
                    w = sum(widths[col:end])
                    label = names[ch] if not f or ch != "P" else "Balcony"
                    r = add(
                        "Room",
                        label,
                        x,
                        y,
                        w,
                        b,
                        color="#cce4e2"
                        if ch == "T"
                        else "#efdfc8"
                        if ch in "LBDAC"
                        else "#eee8dd",
                        state="Completed" if ch == "K" else "Planned",
                    )
                    xx = x + 0.32
                    yy = y + 0.3
                    if ch == "L":
                        add("Sofa", "Linen sofa", xx, yy, 2.3, 0.93, r, color="#8caaa0")
                        add(
                            "Asset",
                            "Television",
                            xx + 0.27,
                            y + b - 0.48,
                            1.76,
                            0.29,
                            r,
                            "tv",
                        )
                        add("Table", "Coffee table", xx + 0.56, y + 1.85, 1.18, 0.58, r)
                        add(
                            "Asset",
                            "Reading light",
                            xx + min(2.52, w - 0.83),
                            yy,
                            0.42,
                            0.42,
                            r,
                            "lamp",
                        )
                        if floors > 1 and not stair and f < floors - 1 and w > 4.6:
                            add(
                                "Stair",
                                "Oak stair",
                                x + w - 1.53 - (f % 2) * 1.65,
                                y + 0.65,
                                1.18,
                                b - 1.5,
                                r,
                            )
                            stair = True
                    if ch in "BACE":
                        add("Bed", "Queen bed", xx, yy, 1.65, 2.06, r, color="#7796a2")
                    if ch == "K":
                        add(
                            "Counter",
                            "Kitchen counter",
                            xx,
                            yy,
                            w - 0.64,
                            0.67,
                            r,
                            state="Completed",
                        )
                        add(
                            "Pipe",
                            "Sink supply",
                            x - 0.15,
                            y + 0.69,
                            0.75,
                            0,
                            r,
                            state="Completed",
                        )
                        add(
                            "Wire",
                            "Hob feed",
                            x + w + 0.15,
                            y + 0.91,
                            0.65 - w,
                            0,
                            r,
                            state="Procured",
                        )
                        add(
                            "Column",
                            "Frame",
                            x - 0.085,
                            y - 0.085,
                            0.18,
                            0.18,
                            state="Approved",
                        )
                    if ch == "T":
                        add("Asset", "Toilet", xx, yy, 0.58, 0.78, r, "toilet")
                        add("Asset", "Washbasin", xx + 1.05, yy, 0.8, 0.56, r, "basin")
                    if ch == "Q":
                        add("Asset", "Mandir", xx, yy, 1.2, 0.58, r, "mandir")
                    if ch == "G":
                        add("Asset", "Treadmill", xx, yy, 0.9, 1.85, r, "treadmill")
                    if ch == "P" and not f and b >= 4.7:
                        add("Asset", "Car", xx, yy, 1.8, 4.1, r, "car")
                    if ch in "DORSXYM":
                        add("Table", "Worktop", xx + 0.25, yy + 0.5, 1.65, 0.85, r)

                def wall(horizontal, x0, y0, door):
                    length = a if horizontal else b
                    t = 0.14
                    wid = add(
                        "Wall",
                        "Wall",
                        x0,
                        y0,
                        length if horizontal else t,
                        t if horizontal else length,
                        color="#f4edde",
                    )
                    span = 1 if door else min(2, length * 0.57)
                    pad = (length - span) / 2
                    if door and horizontal and z > 0:
                        pad = length - 1.24
                    if (
                        door
                        and not horizontal
                        and col
                        and row[col - 1] == "L"
                        and floors > 1
                    ):
                        pad = length - 1.26
                    add(
                        "Door" if door else "Window",
                        "Oak door" if door else "Picture window",
                        x0 + pad if horizontal else x0,
                        y0 if horizontal else y0 + pad,
                        span if horizontal else t,
                        t if horizontal else span,
                        wid,
                    )

                if first:
                    wall(
                        False,
                        x - 0.07,
                        y,
                        col > 0
                        and row[col - 1] != "."
                        or col == 0
                        and z == 0
                        and f == 0,
                    )
                if col == nx - 1 or row[col + 1] == ".":
                    wall(False, x + a - 0.07, y, False)
                wall(True, x, y - 0.07, z > 0 and rows[z - 1][col] != ".")
                if z == len(rows) - 1 or rows[z + 1][col] == ".":
                    wall(True, x, y + b - 0.07, False)
    poly = unary_union(parts).simplify(0.001)
    return Model(
        width=width,
        depth=depth,
        floors=floors,
        boundary=list(poly.exterior.coords)[:-1],
        items=items,
    )


@lru_cache
def catalog():
    out = []
    for j in range(len(designs)):
        name, style, w, d, f = defaults(j)
        m = layout(j, w, d, f)
        q = quantities(m)
        rooms = [
            (i.x, i.y, i.w, i.h, i.name)
            for i in m.items
            if i.kind == "Room" and i.floor == 0
        ]
        out.append(
            dict(
                id=j,
                name=name,
                style=style,
                width=w,
                depth=d,
                floors=f,
                rooms=rooms,
                area=q["q"]["Floor"],
                cost=q["total"],
                boundary=m.boundary,
            )
        )
    return out
