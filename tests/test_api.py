import os
import tempfile
import io

os.environ["SAYO_DATA"] = tempfile.mkdtemp()
from fastapi.testclient import TestClient
from apps.api.main import app, api
from apps.api.engine import generate, quantities, impact, options, Model
from PIL import Image
import pytest


def test_flow():
    a, b = [TestClient(app, headers={"x-sayo": "1"}) for _ in range(2)]
    for i, c in enumerate([a, b]):
        login = dict(email=f"m{i}@example.org", password="fictional only")
        assert c.post(
            api + "/register", json=dict(**login, name="Test", role="Engineer")
        ).is_success
        assert c.post(api + "/logout").is_success
        assert c.get(api + "/me").status_code == 401
        assert c.post(api + "/login", json=login).is_success
    assert a.post(
        api + "/profile",
        json={"name": "Test", "properties": [{"name": "Villa"}], "public": True},
    ).is_success
    assert b.get(api + "/directory").json()[0]["properties"][0]["name"] == "Villa"
    assert a.post(api + "/cert", files={"file": ("bad.pdf", b"no")}).status_code == 400
    buf = io.BytesIO()
    Image.new("RGB", (2, 2)).save(buf, "PNG")
    assert a.post(
        api + "/cert", files={"file": ("../../x.png", buf.getvalue())}
    ).is_success
    cert = api + "/cert/" + a.get(api + "/me").json()["certs"][0]["id"]
    assert b.get(cert).status_code == 404 and a.get(cert).content == buf.getvalue()
    path = api + "/projects"
    key = a.post(
        path, json=dict(name="Test", width=9.144, depth=15.24, floors=2, variant=0)
    ).json()["id"]
    path += "/" + key
    assert b.get(path).status_code == 404
    m = a.get(path).json()["model"]
    room = next(i["id"] for i in m["items"] if i["name"] == "Kitchen")
    opts = a.get(path + "/options/" + room).json()
    for o, expected in [(opts[-1], 409), (opts[0], 200), (opts[0], 409)]:
        payload = dict(model=o["model"], revision=1, approve=True)
        assert b.post(path + "/review", json=payload).status_code == 404
        assert a.post(path + "/review", json=payload).status_code == expected
    assert a.get(path).json()["revision"] == 2
    assert a.get(path + "/report.pdf").content.startswith(b"%PDF")
    assert TestClient(app).post(api + "/logout").status_code == 403


def test_calc():
    m = generate(9.144, 15.24, 1, 0)
    q = quantities(m)
    assert q["q"]["Column"] == 0.3675 and q["q"]["Floor"] == pytest.approx(
        8.044 * 14.14
    )
    assert sum(q["mix"]) == pytest.approx(0.3675 * 1.54 * 1.05, abs=0.00002)
    assert q["bricks"] == 17682
    assert q["total"] == "276318.99"
    r = options(m, next(i.id for i in m.items if i.name == "Kitchen"))
    assert len(r[0]["report"]["work"]) == 3 and r[0]["report"]["days"] == 2
    assert r[-1]["report"]["conflicts"]
    n = m.model_copy(deep=True)
    n.items.pop()
    assert impact(m, n)["blocked"]
    n.items[0].w += 0.1
    with pytest.raises(ValueError):
        Model.model_validate(n.model_dump())


def test_wall():
    m = Model(
        width=5, depth=5, items=[dict(name="W", kind="Wall", x=0, y=0, w=4, h=0.2)]
    )
    from apps.api.engine import Element

    m.items.append(
        Element(name="D", kind="Door", parent=m.items[0].id, x=1, y=0, w=1, h=0.2)
    )
    assert quantities(m)["q"]["Wall"] == 1.98


def test_account():
    c = TestClient(app, headers={"x-sayo": "1"})
    data = {"email": "private@example.test", "password": "a long secret"}
    c.post(api + "/register", json={**data, "name": "Owner", "role": "Administrator"})
    assert c.get(api + "/export").json()["email"] == data["email"]
    assert (
        c.post(api + "/account", json={"password": "bad", "delete": True}).status_code
        == 403
    )
    assert c.post(
        api + "/account",
        json={"password": data["password"], "newPassword": "another secret"},
    ).is_success
    assert c.post(api + "/login", json=data).status_code == 401
    assert c.post(
        api + "/account", json={"password": "another secret", "delete": True}
    ).is_success
    assert c.get(api + "/me").status_code == 401


def test_brief():
    from apps.api.brief import parse

    assert parse("30 by 50 feet G+1 three bedrooms 35 lakh") == dict(
        width=30, depth=50, unit="ft", floors=2, bedrooms=3, budget=3500000
    )
    assert parse("guess dimensions") == {}


def test_variants():
    for v in range(3):
        m = generate(30 * 0.3048, 50 * 0.3048, 1, v)
        assert len([i for i in m.items if i.kind == "Room"]) == 9
    with pytest.raises(ValueError):
        generate(3, 4, 1, 0)


def test_dependency():
    m = generate(9.144, 15.24, 1, 0)
    n = m.model_copy(deep=True)
    room = next(i for i in n.items if i.name == "Kitchen")
    room.name = "Pantry"
    r = impact(m, n)
    assert len(r["details"]) == 4 and not r["work"]
    o = options(m, room.id)[0]["report"]
    assert (
        o["lost"]["Pipe"] == pytest.approx(3.531333) and o["replacement"] == "1130.03"
    )


def test_route_and_connectivity():
    from apps.api.network import networks, route
    from apps.api.engine import Element
    from shapely.geometry import LineString

    m = Model(
        width=10,
        depth=10,
        items=[
            dict(kind="Column", name="Pier", x=4, y=4, w=2, h=2),
            dict(kind="Wire", name="Wire", x=1, y=5, w=8, h=0),
        ],
    )
    path = route(m, m.items[1].id)
    assert len(path) == 4 and not LineString(path).intersects(m.items[0].shape)
    assert impact(m, m)["conflicts"]
    m.items.append(Element(kind="Wire", name="Wire 2", x=9, y=5, w=0, h=3))
    assert networks(m)[0][0]["junctions"] == 1
    n = m.model_copy(deep=True)
    n.items[2].x = 8
    assert networks(n)[0][0]["components"] == 2
    assert len(impact(m, n)["details"]) == 2


def test_ledger():
    a, b = [TestClient(app, headers={"x-sayo": "1"}) for _ in range(2)]
    for j, c in enumerate([a, b]):
        c.post(
            api + "/register",
            json=dict(
                name="Test",
                role="Engineer",
                password="only for test",
                email=f"ledger{j}@example.test",
            ),
        ).raise_for_status()
    path = (
        api
        + "/projects/"
        + a.post(
            api + "/projects",
            json=dict(name="Plot", width=12, depth=14, variant=-1, floors=1),
        ).json()["id"]
        + "/site"
    )
    payload = dict(
        day="2026-01-01",
        kind="Receipt",
        label="Pipe m",
        quantity="2.5",
        rate="10.01",
        revision=1,
    )
    assert b.get(path).status_code == 404
    assert b.post(path, json=payload).status_code == 404
    a.post(path, json=payload).raise_for_status()
    a.post(path, json=dict(payload, quantity="1", kind="Waste")).raise_for_status()
    data = a.get(path).json()
    assert data["stock"]["Pipe m"] == "1.5" and data["spent"] == 2503
    assert len(a.get(api + "/export").json()["site"]) == 2


def test_full_catalog():
    from apps.api.templates import catalog, layout

    assert len(catalog()) >= 20
    for d in catalog():
        m = layout(d["id"], d["width"], d["depth"], d["floors"])
        assert len(m.boundary) >= 4
        assert quantities(m)["q"]["Floor"] == d["area"]


def test_polygon_area_and_overlap():
    from apps.api.engine import Element

    a = Element(
        kind="Room",
        x=0,
        y=0,
        w=4,
        h=4,
        name="Living",
        profile=[(0, 0), (1, 0), (1, 0.5), (0.5, 0.5), (0.5, 1), (0, 1)],
    )
    b = Element(kind="Room", x=2, y=2, w=2, h=2, name="Bedroom 2")
    m = Model(width=5, depth=5, items=[a, b])
    assert a.shape.area == 12 and quantities(m)["q"]["Floor"] == 16
    b.x -= 0.1
    with pytest.raises(ValueError, match="Living and Bedroom 2 overlap by 0.2"):
        Model.model_validate(m.model_dump())
    with pytest.raises(ValueError, match="crosses"):
        Model(width=5, depth=5, items=[], boundary=[(0, 0), (4, 4), (4, 0), (0, 4)])
    m = Model(width=5, depth=5, items=[], floors=2)
    assert len(m.levels) == 2


def test_project_lifecycle():
    a, b = [TestClient(app, headers={"x-sayo": "1"}) for _ in range(2)]
    for j, c in enumerate([a, b]):
        c.post(
            api + "/register",
            json=dict(
                name="Test",
                role="Engineer",
                password="only for test",
                email=f"manage{j}@example.test",
            ),
        ).raise_for_status()
    path = (
        api
        + "/projects/"
        + a.post(
            api + "/projects",
            json=dict(
                name="Duplex", width=12.4, depth=16.6, variant=-1, floors=2, template=0
            ),
        ).json()["id"]
    )
    m = a.get(path).json()["model"]
    for action in ("edit", "Trash", "purge", "duplicate", "Completed", "favourite"):
        assert b.post(path + "/manage", json=dict(action=action)).status_code == 404
    for action in (
        "favourite",
        "duplicate",
        "Archived",
        "Active",
        "Completed",
        "Trash",
    ):
        a.post(path + "/manage", json=dict(action=action)).raise_for_status()
    assert a.get(path).status_code == 409
    assert a.post(path + "/manage", json={"action": "purge"}).status_code == 409
    a.post(path + "/manage", json={"action": "Active"}).raise_for_status()
    assert a.get(path).json()["model"] == m
    a.post(path + "/manage", json={"action": "Trash"}).raise_for_status()
    a.post(
        path + "/manage", json={"action": "purge", "confirm": "Duplex"}
    ).raise_for_status()
    assert a.get(path).status_code == 404


def test_floor_sizing_and_protection():
    from apps.api.templates import layout

    m = layout(0, 12.4, 16.6, 2)
    n = m.model_copy(deep=True)
    n.levels[0].height = 3.6
    assert impact(m, n)["protected"]
    assert quantities(n)["q"]["Wall"] > quantities(m)["q"]["Wall"]
    opts = options(m, next(i.id for i in m.items if i.name == "Kitchen"))
    assert len(opts) >= 2
    assert not any(o["report"]["collisions"] for o in opts)
    m.levels[0].locked = True
    n = m.model_copy(deep=True)
    n.items[0].name = "Modified"
    assert impact(m, n)["blocked"]


def test_survey_survives_local_corrections():
    from apps.api.engine import Model
    from pydantic import ValidationError
    import pytest

    survey = dict(lon=80, lat=13, measured=98, source="Example",
                  original=[(80,13),(80.0001,13),(80.0001,12.9999),(80,12.9999)])
    model = Model(width=12, depth=12, items=[], survey=survey)
    model.boundary = [(0,0),(11,0),(10,10),(0,10)]
    saved = Model.model_validate_json(model.model_dump_json())
    assert saved.survey.original == survey["original"]
    with pytest.raises(ValidationError):
        Model(width=12, depth=12, items=[], survey={**survey, "lat":91})
