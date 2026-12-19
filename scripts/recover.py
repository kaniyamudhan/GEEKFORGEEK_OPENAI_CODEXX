"""Development-only operator reset. Requires access to this installation."""

from getpass import getpass
from apps.api.main import db, query, ph

email = input("Local account email ").strip().lower()
password = getpass("New password ")
if not 10 <= len(password) <= 256 or password != getpass("Repeat password "):
    raise SystemExit("Use matching passwords of 10 to 256 characters.")
with db.begin() as c:
    uid = query(c, "select id from users where email=:e", e=email).scalar()
    if not uid:
        raise SystemExit("Unknown account")
    query(c, "update users set password=:p where id=:u", p=ph.hash(password), u=uid)
    query(c, "delete from sessions where owner=:u", u=uid)
