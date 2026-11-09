"""One-time setup that runs before the API workers start.

    python -m app.prestart

It is safe to run on every deploy, and the Docker image does exactly that:

1. Waits for the database to accept connections, since a fresh MySQL
   container can take a while on first boot.
2. Creates the database and any missing tables. Existing data is never
   touched.
3. Loads the menu and pantry if the products table is empty.
4. With SEED_DEMO=true, loads the demo accounts, sales and orders if there
   are no accounts yet. Leave it off on a live site.
5. With INITIAL_MANAGER_EMAIL and INITIAL_MANAGER_PASSWORD set, creates that
   manager if the shop has no manager yet, so a fresh install can be signed
   into without demo accounts.
"""

import logging
import sys
import time

from sqlalchemy import select, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from .config import get_settings
from .database import Base, engine
from .models import Product, User
from .security import hash_password

log = logging.getLogger("haileys.prestart")


UNKNOWN_DATABASE = 1049  # MySQL: the server is up but the database is missing


def wait_for_database(timeout: float = 90, interval: float = 2) -> None:
    """Retries until the database answers. Creates the database only when the
    server says it is missing, because a hosted MySQL account usually may use
    its database but not create new ones."""
    from .seed import ensure_database

    deadline = time.monotonic() + timeout
    while True:
        try:
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            return
        except OperationalError as exc:
            code = exc.orig.args[0] if getattr(exc.orig, "args", None) else None
            if code == UNKNOWN_DATABASE:
                try:
                    ensure_database()
                    log.info("created the database")
                    continue
                except Exception as create_error:  # noqa: BLE001
                    raise SystemExit(f"The database does not exist and could not be created: "
                                     f"{create_error}. Create it, then deploy again.")
            if time.monotonic() >= deadline:
                raise SystemExit(f"Database still unreachable after {timeout:.0f}s: {exc.orig}")
            log.info("waiting for the database: %s", exc.orig)
            time.sleep(interval)


def create_initial_manager(db: Session) -> str | None:
    """Creates the first manager from settings. Returns what it did, if anything."""
    settings = get_settings()
    email = settings.initial_manager_email.strip().lower()
    if not email:
        return None
    if db.scalar(select(User.id).where(User.role == "manager", User.active.is_(True))):
        return None
    if db.scalar(select(User.id).where(User.email == email)):
        return f"{email} already exists and is not an active manager; left unchanged."
    password = settings.initial_manager_password
    if len(password) < 8:
        raise SystemExit("INITIAL_MANAGER_PASSWORD must be at least 8 characters.")
    db.add(User(name=settings.initial_manager_name.strip() or "Store Manager", email=email,
                role="manager", shift="Open", password_hash=hash_password(password)))
    return f"Created manager {email}."


def run() -> list[str]:
    from .seed import seed_catalogue, seed_demo

    settings = get_settings()
    done: list[str] = []
    wait_for_database()
    Base.metadata.create_all(bind=engine)
    done.append("Tables are up to date.")

    with Session(engine) as db:
        products = db.scalars(select(Product)).all()
        if not products:
            products = seed_catalogue(db)
            done.append(f"Loaded the menu ({len(products)} products) and the pantry.")
        if settings.seed_demo and not db.scalar(select(User.id).limit(1)):
            users = seed_demo(db, list(products))
            done.append(f"Loaded demo data: {len(users)} accounts, sales and open orders.")
        note = create_initial_manager(db)
        if note:
            done.append(note)
        db.commit()

        if not db.scalar(select(User.id).where(User.role == "manager", User.active.is_(True))):
            done.append("WARNING: no active manager. Set INITIAL_MANAGER_EMAIL and "
                        "INITIAL_MANAGER_PASSWORD, or run: python -m app.manage create-manager")
    return done


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    for line in run():
        print(line)
    sys.stdout.flush()


if __name__ == "__main__":
    main()
