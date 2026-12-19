import hashlib
import io
import json
import os
import secrets
import time
from collections import deque
from pathlib import Path

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import Depends, FastAPI, HTTPException, Request, Response, UploadFile
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image
from pydantic import Field
from pypdf import PdfReader
from reportlab.pdfgen.canvas import Canvas
from sqlalchemy import create_engine, event, text
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .site import Entry, ledger
from decimal import ROUND_HALF_UP
from .engine import Model, Strict, generate, impact, options, uid

root = Path(__file__).resolve().parents[2]
folder = Path(os.getenv("SAYO_DATA", root / "local-data"))
folder.mkdir(mode=0o700, parents=True, exist_ok=True)
(folder / "sayo.db").touch(mode=0o600, exist_ok=True)
(folder / "sayo.db").chmod(0o600)
db = create_engine("sqlite:///" + str(folder / "sayo.db"))


@event.listens_for(db, "connect")
def config(conn, _):
    conn.execute("PRAGMA foreign_keys=ON")


with db.begin() as c:
    version = c.connection.execute("pragma user_version").fetchone()[0]
    if version > 3:
        raise RuntimeError("Unsupported database version")
    for revision in range(version + 1, 4):
        script = Path(__file__).with_name(f"{revision:03d}.sql").read_text()
        c.connection.executescript("BEGIN;" + script + "COMMIT;")
app = FastAPI()
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
ph = PasswordHasher()
attempts = deque()


def fail(msg="Unavailable", code=400):
    raise HTTPException(code, msg)


@app.middleware("http")
async def guard(req, call_next):
    if req.method not in ("GET", "HEAD"):
        if req.headers.get("x-sayo") != "1" or req.headers.get(
            "origin", str(req.base_url).rstrip("/")
        ) != str(req.base_url).rstrip("/"):
            return JSONResponse({"detail": "Origin rejected"}, 403)
        if (
            not req.headers.get("content-length", "").isdigit()
            or int(req.headers["content-length"]) > 5_250_000
            or "transfer-encoding" in req.headers
        ):
            return JSONResponse({"detail": "Maximum 5 MB"}, 413)
        if req.url.path.endswith(("/login", "/register", "/account")):
            now = time.time()
            while attempts and attempts[0] < now - 60:
                attempts.popleft()
            if len(attempts) >= 30:
                return JSONResponse({"detail": "Wait one minute"}, 429)
            attempts.append(now)
    r = await call_next(req)
    r.headers.update(
        {
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store",
            "X-Frame-Options": "DENY",
            "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'"
            if req.url.path != "/docs"
            else "frame-ancestors 'none'",
        }
    )
    return r


def query(c, sql, **p):
    return c.execute(text(sql), p)


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


def current(req: Request):
    with db.connect() as c:
        user = query(
            c,
            "select owner from sessions where token=:t and expires>:n",
            t=digest(req.cookies.get("sid", "")),
            n=time.time(),
        ).scalar()
        return user or fail("Sign in required", 401)


auth = Depends(current)
api = "/api/v1"


class Login(Strict):
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=200)
    password: str = Field(min_length=10, max_length=256)


class Property(Strict):
    name: str = Field(min_length=1, max_length=120)
    year: str = Field(default="", max_length=12)
    details: str = Field(default="", max_length=2500)


class Profile(Strict):
    name: str = Field(min_length=1, max_length=100)
    role: str = Field(max_length=80, default="Civil engineer")
    bio: str = Field(default="", max_length=2000)
    location: str = Field(default="", max_length=200)
    public: bool = False
    properties: list[Property] = Field(default_factory=list, max_length=50)


class Registration(Login):
    name: str = Field(min_length=1, max_length=100)
    role: str = Field(max_length=80)


def session(c, u, res):
    s = secrets.token_urlsafe(40)
    query(
        c,
        "insert into sessions values(:t,:u,:n)",
        t=digest(s),
        u=u,
        n=time.time() + 43200,
    )
    res.set_cookie("sid", s, max_age=43200, httponly=True, samesite="strict")
    return {"id": u}


@app.get(api + "/health")
def health():
    with db.connect() as c:
        return {"ok": bool(query(c, "select 1").scalar())}


@app.post(api + "/register")
def register(data: Registration, res: Response):
    with db.begin() as c:
        u = uid()
        if not query(
            c,
            "insert or ignore into users values(:u,:e,:p,:b)",
            u=u,
            e=data.email.lower(),
            p=ph.hash(data.password),
            b=Profile(name=data.name, role=data.role).model_dump_json(),
        ).rowcount:
            fail("Email in use", 409)
        return session(c, u, res)


@app.post(api + "/login")
def login(data: Login, res: Response):
    with db.begin() as c:
        row = query(
            c, "select id,password from users where email=:e", e=data.email.lower()
        ).first()
        if not row:
            fail("Invalid login", 401)
        try:
            ph.verify(row.password, data.password)
        except VerificationError:
            fail("Invalid login", 401)
        return session(c, row.id, res)


@app.post(api + "/logout")
def logout(req: Request, res: Response, u=auth):
    with db.begin() as c:
        query(c, "delete from sessions where token=:t", t=digest(req.cookies["sid"]))
    res.delete_cookie("sid")


@app.get(api + "/me")
def me(u=auth):
    with db.connect() as c:
        return dict(
            id=u,
            profile=json.loads(
                query(c, "select profile from users where id=:u", u=u).scalar()
            ),
            certs=query(c, "select id,name from certificates where owner=:u", u=u)
            .mappings()
            .all(),
            projects=query(
                c,
                "select * from projects where owner=:u order by modified desc,rowid desc",
                u=u,
            )
            .mappings()
            .all(),
        )


@app.post(api + "/profile")
def save(p: Profile, u=auth):
    with db.begin() as c:
        query(c, "update users set profile=:p where id=:u", p=p.model_dump_json(), u=u)


@app.get(api + "/directory")
def directory():
    with db.connect() as c:
        return [
            dict(id=r.id, **json.loads(r.profile))
            for r in query(
                c,
                "select id,profile from users where json_extract(profile,'$.public')=1 limit 100",
            )
        ]


@app.post(api + "/cert")
def upload(file: UploadFile, u=auth):
    data = file.file.read(5000001)
    if len(data) > 5000000:
        fail("File too large")
    try:
        if data.startswith(b"%PDF-"):
            if not PdfReader(io.BytesIO(data), strict=True).pages:
                raise ValueError()
            mime = "application/pdf"
        else:
            with Image.open(io.BytesIO(data)) as image:
                mime = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}[
                    image.format
                ]
                if image.width * image.height > 16000000:
                    raise ValueError()
                image.verify()
    except Exception:
        fail("Use a valid image or PDF")
    with db.begin() as c:
        query(
            c,
            "insert into certificates values(:i,:u,:n,:m,:d)",
            i=uid(),
            u=u,
            n=Path(file.filename or "Document").name[:120],
            m=mime,
            d=data,
        )


@app.get(api + "/cert/{key}")
def download(key: str, u=auth):
    with db.connect() as c:
        row = query(
            c, "select data,mime from certificates where id=:i and owner=:u", i=key, u=u
        ).first() or fail(code=404)
        return Response(
            row.data,
            media_type=row.mime,
            headers={
                "Content-Disposition": 'attachment; filename="certificate.'
                + row.mime.split("/")[1]
                + '"'
            },
        )


class Project(Strict):
    name: str = Field(min_length=1, max_length=120)
    location: str = Field(max_length=150, default="")
    budget: int = Field(ge=0, le=10**12, default=3500000)
    width: float = Field(ge=2, le=100)
    depth: float = Field(ge=2, le=100)
    floors: int = Field(ge=1, le=8)
    model: Model | None = None
    template: int | None = None
    variant: int = Field(ge=-1, le=2)
    bedrooms: int = Field(default=3, ge=1, le=5)


@app.post(api + "/projects")
def create(p: Project, u=auth):
    key = uid()
    try:
        m = p.model or (
            generate(p.width, p.depth, p.floors, p.variant, p.bedrooms)
            if p.variant >= 0
            else Model(width=p.width, depth=p.depth, floors=p.floors, items=[])
        )
        if p.template is not None:
            from .templates import layout

            m = layout(p.template, p.width, p.depth, p.floors)
    except ValueError as e:
        fail(str(e))
    with db.begin() as c:
        query(
            c,
            "insert into projects(id,owner,name,location,budget,revision,modified) values(:i,:u,:n,:l,:b,1,CURRENT_TIMESTAMP)",
            i=key,
            u=u,
            n=p.name,
            l=p.location,
            b=p.budget,
        )
        query(
            c,
            "insert into revisions(project,revision,model,report) values(:i,1,:m,'{}')",
            i=key,
            m=m.model_dump_json(),
        )
    return {"id": key}


def load(c, key, u, rev=None):
    p = query(
        c, "select * from projects where id=:i and owner=:u", i=key, u=u
    ).mappings().first() or fail(code=404)
    if p.status == "Trash":
        fail("Restore this project from Trash first", 409)
    r = query(
        c,
        "select * from revisions where project=:i and revision=:r",
        i=key,
        r=rev or p.revision,
    ).first() or fail(code=404)
    return dict(
        **p,
        model=Model.model_validate_json(r.model),
        report=json.loads(r.report),
        created=r.created,
    )


@app.get(api + "/projects/{key}")
def read(key: str, revision: int | None = None, u=auth):
    with db.connect() as c:
        return load(c, key, u, revision)


class Candidate(Strict):
    revision: int
    model: Model
    approve: bool = False


@app.post(api + "/projects/{key}/review")
def review(key: str, data: Candidate, u=auth):
    with db.begin() as c:
        p = load(c, key, u)
        if p["revision"] != data.revision:
            fail("Revision changed. Reopen project before editing.", 409)
        result = impact(p["model"], data.model)
        if data.approve:
            for i in data.model.items:
                if i.id in result["work"] or i.id in result["purchased"]:
                    i.state = "Planned"
            if result["blocked"]:
                fail("Resolve protected work or service clashes first", 409)
            if not query(
                c,
                "update projects set revision=revision+1 where id=:i and owner=:u and revision=:r",
                i=key,
                u=u,
                r=data.revision,
            ).rowcount:
                fail("Stale model", 409)
            query(
                c,
                "insert into revisions(project,revision,model,report) values(:i,:r,:m,:a)",
                i=key,
                r=data.revision + 1,
                m=data.model.model_dump_json(),
                a=json.dumps(result),
            )
        return result


@app.get(api + "/projects/{key}/options/{room}")
def alternatives(key: str, room: str, u=auth):
    with db.connect() as c:
        try:
            return options(load(c, key, u)["model"], room)
        except ValueError as e:
            fail(str(e))


@app.get(api + "/projects/{key}/report.pdf")
def report(key: str, u=auth):
    with db.connect() as c:
        p = load(c, key, u)
    m = p["model"]
    r = p["report"] or impact(m, m)
    buf = io.BytesIO()
    pdf = Canvas(buf)
    lines = [
        "SAYO   /   Land to Living.",
        p["name"],
        f"Revision {p['revision']}   {p['created']} UTC   /   Preliminary - professional review required",
        "Illustrative rates in INR   /   Schedule assumes two rework items per day",
        "Scope: room finishes, walls, columns and direct service runs only.",
        (
            "Quantity rule v2"
            if not p["report"] or "collisions" in p["report"]
            else "Quantity rule v1"
        )
        + "   /   SI   /   See ENGINEERING_ASSUMPTIONS.md",
    ]
    for k, v in r["after"]["q"].items():
        lines.append(
            f"{k}   {v} {units(k)}   x {m.rates[k]} = {r['after']['costs'][k]}    Change {r['delta'][k]}"
        )
    lines.extend(
        [
            f"BOQ total INR {r['after']['total']}   /   Bricks {r['after']['bricks']}",
            f"Nominal column mix {m.mix}   dry factor 1.54   waste {m.waste}%",
            f"Cement, sand, aggregate in m3 {r['after']['mix']}",
            f"Net change incl. rework INR {r['cost']}   /   Rework INR {r['rework']}   /   +{r['days']} days",
            f"Rework items {len(r['work'])}   /   Procured items affected {len(r['purchased'])}",
        ]
    )
    lines.extend(
        f"{d['action']}   {d['name']}   {d['state']}   {d['id'][:8]}"
        for d in r["details"]
    )
    lines.append(f"Installed run allowance INR {r.get('replacement', '0')} (no reuse)")
    for task in r.get("tasks", []):
        lines.append(f"Day {task['day']}  {task['task']}")
    for j, line in enumerate(lines):
        if j and j % 35 == 0:
            pdf.showPage()
        pdf.setFont("Helvetica", 10)
        pdf.drawString(36, 790 - j % 35 * 21, line[:96])
    pdf.save()
    return Response(
        buf.getvalue(),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=sayo.pdf"},
    )


def units(k):
    return "m2" if k == "Floor" else "m" if k in ("Wire", "Pipe") else "m3"


@app.get(api + "/session")
def active(req: Request):
    try:
        return me(current(req))
    except HTTPException:
        return None


class Account(Strict):
    password: str = Field(max_length=256)
    newPassword: str | None = Field(default=None, min_length=10, max_length=256)
    delete: bool = False


@app.post(api + "/account")
def account(req: Account, res: Response, u=auth):
    with db.begin() as c:
        stored = query(c, "select password from users where id=:u", u=u).scalar()
        try:
            ph.verify(stored, req.password)
        except VerificationError:
            fail("Incorrect password", 403)
        query(c, "delete from sessions where owner=:u", u=u)
        if req.delete:
            query(c, "delete from users where id=:u", u=u)
            res.delete_cookie("sid")
            return
        if req.newPassword:
            query(
                c,
                "update users set password=:p where id=:u",
                p=ph.hash(req.newPassword),
                u=u,
            )
        return session(c, u, res)


@app.get(api + "/export")
def export(u=auth):
    import base64

    data = me(u)
    with db.connect() as c:
        data["site"] = [
            dict(r)
            for r in query(
                c,
                "select * from site_entries where project in (select id from projects where owner=:u)",
                u=u,
            ).mappings()
        ]
        data["email"] = query(c, "select email from users where id=:u", u=u).scalar()
        data["projects"] = [
            dict(
                **p,
                history=[
                    dict(r)
                    for r in query(
                        c, "select * from revisions where project=:p", p=p.id
                    ).mappings()
                ],
            )
            for p in data["projects"]
        ]
        data["certs"] = [
            dict(
                **f,
                base64=base64.b64encode(
                    query(
                        c,
                        "select data from certificates where id=:i and owner=:u",
                        i=f.id,
                        u=u,
                    ).scalar()
                ).decode(),
            )
            for f in data["certs"]
        ]
    return Response(
        json.dumps(data),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=sayo.json"},
    )


class Brief(Strict):
    text: str = Field(max_length=500)


@app.post(api + "/brief")
def brief(body: Brief, u=auth):
    from .brief import parse

    return parse(body.text)


@app.post(api + "/route/{key}")
def route_service(key: str, m: Model, u=auth):
    from .network import route

    try:
        return route(m, key)
    except ValueError as e:
        fail(str(e))


@app.get(api + "/projects/{key}/site")
def site(key: str, u=auth):
    with db.connect() as c:
        p = load(c, key, u)
        rows = [
            dict(r)
            for r in query(
                c,
                "select * from site_entries where project=:p order by day desc,rowid desc",
                p=key,
            ).mappings()
        ]
        return ledger(rows, p["budget"])


@app.post(api + "/projects/{key}/site")
def log_site(key: str, e: Entry, u=auth):
    with db.begin() as c:
        p = load(c, key, u)
        if p["revision"] != e.revision:
            fail("Refresh project before adding a record", 409)
        amount = (
            int((100 * e.quantity * e.rate).to_integral_value(rounding=ROUND_HALF_UP))
            if e.kind in ("Receipt", "Labour", "Expense", "Client payment")
            else 0
        )
        if amount > 10**14:
            fail("Amount too large")
        query(
            c,
            "insert into site_entries(id,project,revision,day,kind,label,note,quantity,amount) values(:i,:p,:r,:d,:k,:l,:n,:q,:a)",
            i=uid(),
            p=key,
            r=e.revision,
            d=e.day.isoformat(),
            k=e.kind,
            l=e.label,
            n=e.note,
            q=str(e.quantity),
            a=amount,
        )


class Manage(Strict):
    action: str
    name: str = Field(default="", max_length=120)
    location: str = Field(default="", max_length=150)
    budget: int = Field(default=0, ge=0, le=10**12)
    confirm: str = ""


@app.post(api + "/projects/{key}/manage")
def manage(key: str, d: Manage, u=auth):
    with db.begin() as c:
        p = query(
            c, "select * from projects where id=:k and owner=:u", k=key, u=u
        ).mappings().first() or fail(code=404)
        if d.action == "purge":
            if p.status != "Trash" or d.confirm != p.name:
                fail("Move to Trash and confirm the exact name", 409)
            query(
                c,
                "delete from projects where id=:k and owner=:u and status='Trash'",
                k=key,
                u=u,
            )
        elif d.action == "Active" or (
            p.status != "Trash" and d.action in ("Archived", "Trash", "Completed")
        ):
            query(
                c,
                "update projects set status=:s where id=:k and owner=:u",
                s=d.action,
                k=key,
                u=u,
            )
        elif p.status == "Trash":
            fail("Restore project first", 409)
        elif d.action == "edit" and d.name.strip():
            query(
                c,
                "update projects set name=:n, location=:l,budget=:b where id=:k and owner=:u",
                n=d.name,
                l=d.location,
                b=d.budget,
                k=key,
                u=u,
            )
        elif d.action == "favourite":
            query(
                c,
                "update projects set favourite=1-favourite where id=:k and owner=:u",
                k=key,
                u=u,
            )
        elif d.action == "duplicate":
            new = uid()
            query(
                c,
                "insert into projects(id,owner,name,location,budget,revision,modified) values(:k,:u,:n,:l,:b,1,CURRENT_TIMESTAMP)",
                k=new,
                u=u,
                n=p.name[:112] + " · Copy",
                l=p.location,
                b=p.budget,
            )
            query(
                c,
                "insert into revisions(project,revision,model,report) select :n,1,model,'{}' from revisions where project=:k and revision=:r",
                n=new,
                k=key,
                r=p.revision,
            )
            return {"id": new}
        else:
            fail("Invalid project action")


@app.get(api + "/templates")
def library(u=auth):
    from .templates import catalog

    return catalog()


app.mount(
    "/", StaticFiles(directory=root / "apps/web/dist", html=True, check_dir=False)
)
