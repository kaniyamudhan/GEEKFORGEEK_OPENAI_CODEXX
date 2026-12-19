"""Seed an isolated local profile. Reset creates a new directory."""

import os
import secrets
from pathlib import Path

from apps.api.main import (
    Project,
    Registration,
    Profile,
    register,
    save,
    create,
    Response,
    db,
    query,
)

target = Path(os.environ["SAYO_DATA"])

if (target / "access.txt").exists():
    raise SystemExit("Demo already exists. See " + str(target / "access.txt"))
password = secrets.token_urlsafe(18)
for j, role in enumerate(["Civil engineer", "Contractor", "Homeowner"]):
    name = ["Asha", "Arun", "Anu"][j] + " · Fictional demo"
    user = register(
        Registration(
            email=f"demo{j}@example.invalid", password=password, name=name, role=role
        ),
        Response(),
    )["id"]
    if j:
        continue
    save(
        Profile(
            name=name,
            role=role,
            public=True,
            location="Chennai",
            properties=[
                {
                    "name": "Courtyard House",
                    "year": "2025",
                    "details": "Fictional completed villa",
                }
            ],
        ),
        user,
    )
    for title, w, d, f, v in [
        ("Independent house", 30, 40, 1, 0),
        ("Modern duplex", 40, 55, 2, 2),
        ("Small office", 34, 45, 1, -1),
        ("Retail shop", 20, 40, 1, -1),
        ("G+1 residence", 30, 50, 2, 0),
    ]:
        create(
            Project(
                name=title + " · Demo",
                width=w * 0.3048,
                depth=d * 0.3048,
                floors=f,
                variant=v,
            ),
            user,
        )
with db.begin() as c:
    query(c, "delete from sessions")
(target / "access.txt").write_text(
    "demo0@example.invalid (engineer), demo1@example.invalid (contractor), demo2@example.invalid (homeowner)\n"
    + password
    + "\n"
)
print("Private demo logins in", target / "access.txt")
