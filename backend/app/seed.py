"""Creates the database and tables, then loads demo data.

    .venv\\Scripts\\python -m app.seed            add demo data if the database is empty
    .venv\\Scripts\\python -m app.seed --reset    drop everything and start over
    .venv\\Scripts\\python -m app.seed --catalogue-only
        the menu and pantry only, with no demo accounts, sales or orders

Demo accounts all use the password haileys2026. Never load them on a live
site: anyone who has read this file could sign in as the manager.
"""

import argparse
import json
import random
from datetime import datetime, time, timedelta, timezone
from pathlib import Path

from sqlalchemy import create_engine, select, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from .config import get_settings
from .database import Base, connect_args, engine
from .models import (
    Customer,
    Ingredient,
    Order,
    OrderItem,
    Product,
    ProductSize,
    Sale,
    SaleItem,
    User,
)
from .security import hash_password
from .services import local_now, sale_totals, shop_tz

DEMO_PASSWORD = "haileys2026"

USERS = [
    # name, email, role, shift, joined, active
    ("Hailey Marquez", "hailey@haileystaste.ph", "manager", "Open", "2019-03-04", True),
    ("Rico Delgado", "rico@haileystaste.ph", "cashier", "Open", "2022-07-18", True),
    ("Mira Santos", "mira@haileystaste.ph", "cashier", "Close", "2023-01-09", True),
    ("Paolo Fajardo", "paolo@haileystaste.ph", "staff", "Bake", "2021-11-22", True),
    ("Bea Ocampo", "bea@haileystaste.ph", "staff", "Bake", "2024-05-06", True),
    ("Nico Ramos", "nico@haileystaste.ph", "staff", "Close", "2025-02-17", False),
    ("Elena Roxas", "elena.roxas@example.com", "customer", None, "2024-10-02", True),
]

# How many shelf units one of each size uses.
SIZE_UNITS = {"box4": 4, "box6": 6, "box9": 9, "box12": 12, "pair": 2, "tray": 6}

PAR = {"cake": 10, "drink": 60}

INGREDIENTS = [
    ("Bread flour", "kg", 42, 75), ("Rye flour", "kg", 11, 20), ("Cultured butter", "kg", 9, 25),
    ("Sugar", "kg", 30, 40), ("Eggs", "pcs", 180, 360), ("Fresh milk", "L", 14, 30),
    ("Ube halaya", "kg", 3, 8), ("Barako beans", "kg", 6, 10), ("Dark chocolate", "kg", 7, 12),
    ("Sea salt", "kg", 4, 5), ("Calamansi", "kg", 2.5, 4),
]


def ensure_database() -> None:
    """Creates the MySQL database itself if it does not exist yet."""
    url = make_url(get_settings().database_url)
    if not url.drivername.startswith("mysql"):
        return
    server = create_engine(url.set(database=""), isolation_level="AUTOCOMMIT",
                           connect_args=connect_args(get_settings().database_url))
    with server.connect() as conn:
        conn.execute(text(
            f"CREATE DATABASE IF NOT EXISTS `{url.database}` "
            "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        ))
    server.dispose()


def local_to_utc(moment: datetime) -> datetime:
    return moment.replace(tzinfo=shop_tz()).astimezone(timezone.utc).replace(tzinfo=None)


def seed_products(db: Session) -> list[Product]:
    data = json.loads((Path(__file__).parent / "seed_data" / "products.json").read_text("utf-8"))
    products = []
    for item in data:
        # The database assigns ids. The file is in id order, so a fresh
        # database gives the same numbers, and TiDB, which hands out ids in
        # blocks per server, never meets an id it did not issue itself.
        product = Product(
            slug=item["slug"], name=item["name"], category=item["category"],
            price=item["price"], tagline=item["tagline"], description=item["description"],
            allergens=item["allergens"], bake_time=item["bakeTime"], rating=item["rating"],
            featured=bool(item.get("featured")), shape=item["shape"], palette=item["palette"],
            photo=item.get("photo"), stock=item["stock"],
            par=PAR.get(item["category"], 45),
            unit="cups" if item["category"] == "drink" else "pcs",
        )
        product.sizes = [
            ProductSize(code=s["id"], label=s["label"], price_delta=s["delta"],
                        units=SIZE_UNITS.get(s["id"], 1), position=i)
            for i, s in enumerate(item["sizes"])
        ]
        db.add(product)
        products.append(product)
    return products


def seed_ingredients(db: Session) -> None:
    for name, unit, on_hand, par in INGREDIENTS:
        db.add(Ingredient(name=name, unit=unit, on_hand=on_hand, par=par))


def seed_users(db: Session) -> dict[str, User]:
    hashed = hash_password(DEMO_PASSWORD)
    users = {}
    for name, email, role, shift, joined, active in USERS:
        user = User(name=name, email=email, role=role, shift=shift, active=active,
                    password_hash=hashed,
                    created_at=datetime.fromisoformat(joined + "T08:00:00"))
        db.add(user)
        users[email] = user
    db.flush()
    elena = users["elena.roxas@example.com"]
    db.add(Customer(user_id=elena.id, name=elena.name, email=elena.email, phone="09171234567"))
    return users


def seed_sales(db: Session, products: list[Product], cashiers: list[User]) -> None:
    """Fourteen days of counter sales, from a fixed seed so figures are stable."""
    rng = random.Random(20260910)
    weights = {"bread": 1.35, "pastry": 1.6, "cake": 0.5, "cookie": 0.9, "drink": 0.8}
    pool = [p for p in products for _ in range(round(weights[p.category] * 4))]
    today = local_now().date()
    number = 100000
    for back in range(13, -1, -1):
        day = today - timedelta(days=back)
        weekend = day.weekday() >= 5
        count = rng.randint(34, 48) if weekend else rng.randint(24, 36)
        if back == 0:
            # Only the part of today that has already happened.
            elapsed = max(0, min(12, local_now().hour - 6))
            count = count * elapsed // 12
        for _ in range(count):
            basket = {}
            for _ in range(rng.choice([1, 1, 2, 2, 3])):
                product = rng.choice(pool)
                basket[product.id] = basket.get(product.id, 0) + rng.choice([1, 1, 2])
            gross = sum(next(p for p in products if p.id == pid).price * qty
                        for pid, qty in basket.items())
            discount_pct = rng.choice([0] * 9 + [10])
            totals = sale_totals(gross, discount_pct)
            method = rng.choice(["cash", "cash", "gcash", "card"])
            tendered = (-(-totals.total // 10000)) * 10000 if method == "cash" else totals.total
            minute = rng.randint(6 * 60 + 5, 17 * 60 + 50)
            stamp = datetime.combine(day, time(minute // 60, minute % 60))
            number += 1
            sale = Sale(reference=f"RCPT-{number}", channel="counter",
                        cashier_id=rng.choice(cashiers).id, payment_method=method,
                        gross=totals.gross, discount=totals.discount, net=totals.net,
                        vat=totals.vat, total=totals.total, tendered=tendered,
                        change=tendered - totals.total, created_at=local_to_utc(stamp))
            items = list(basket.items())
            allocated = 0
            for index, (pid, qty) in enumerate(items):
                product = next(p for p in products if p.id == pid)
                if index == len(items) - 1:
                    amount = totals.total - allocated
                else:
                    amount = round(product.price * qty * totals.total / gross)
                    allocated += amount
                sale.items.append(SaleItem(product_id=pid, name=product.name,
                                           category=product.category, unit_price=product.price,
                                           qty=qty, amount=amount))
            db.add(sale)


def seed_orders(db: Session, products: list[Product]) -> None:
    """A few open orders so the prep queue has something on it."""
    by_slug = {p.slug: p for p in products}
    tickets = [
        ("Elena Roxas", "elena.roxas@example.com", "09171234567", "pickup", "received",
         [("dawn-croissant", "box4", 1), ("barako-cold-brew", "regular", 2)]),
        ("Tomas Alvarez", "tomas.alvarez@example.com", "09182345678", "delivery", "baking",
         [("country-sourdough", "whole", 2), ("milk-pan-loaf", "single", 1)]),
        ("Marisol Cruz", "marisol.cruz@example.com", "09193456789", "pickup", "baking",
         [("ube-crown-cake", "six", 1)]),
        ("Jun Bautista", "jun.bautista@example.com", "09204567890", "pickup", "received",
         [("chocolate-eclair", "box4", 1), ("calamansi-macaron", "single", 3)]),
        ("Andrea Lim", "andrea.lim@example.com", "09215678901", "delivery", "ready",
         [("strawberry-shortcake", "six", 1), ("dark-rye-cookie", "single", 6)]),
    ]
    elena_user = db.scalar(select(User).where(User.email == "elena.roxas@example.com"))
    # Orders already in the oven or ready have a time; the two newest are
    # still waiting for staff to schedule them.
    tomorrow = (local_now().date() + timedelta(days=1)).isoformat()
    schedules = [("", ""), (tomorrow, "10:30"), (tomorrow, "09:00"), ("", ""), (tomorrow, "13:00")]
    for index, (name, email, phone, fulfilment, status, lines) in enumerate(tickets):
        if email == elena_user.email:
            customer = db.scalar(select(Customer).where(Customer.user_id == elena_user.id))
        else:
            customer = Customer(name=name, email=email, phone=phone)
            db.add(customer)
        slot_date, slot = schedules[index]
        order = Order(
            reference=f"HTB-{448120 + index}", customer=customer,
            user_id=elena_user.id if email == elena_user.email else None,
            fulfilment=fulfilment, slot_date=slot_date, slot=slot,
            address="22 Rizal Avenue, Poblacion" if fulfilment == "delivery" else "",
            payment_method="gcash", subtotal=0, delivery_fee=0, total=0, status=status,
            placed_at=datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=90 - index * 15),
        )
        subtotal = 0
        for slug, size_code, qty in lines:
            product = by_slug[slug]
            size = next(s for s in product.sizes if s.code == size_code)
            price = product.price + size.price_delta
            subtotal += price * qty
            order.items.append(OrderItem(product_id=product.id, size_code=size.code,
                                         size_label=size.label, name=product.name,
                                         unit_price=price, qty=qty, units=size.units))
        delivery = 8000 if fulfilment == "delivery" and subtotal < 100000 else 0
        order.subtotal, order.delivery_fee, order.total = subtotal, delivery, subtotal + delivery
        db.add(order)


def seed_catalogue(db: Session) -> list[Product]:
    """The menu and the pantry: real data a live shop starts from."""
    products = seed_products(db)
    seed_ingredients(db)
    db.flush()
    return products


def seed_demo(db: Session, products: list[Product]) -> dict[str, User]:
    """Demo accounts, two weeks of counter sales and a few open orders."""
    users = seed_users(db)
    db.flush()
    cashiers = [u for u in users.values() if u.role == "cashier"]
    seed_sales(db, products, cashiers)
    seed_orders(db, products)
    return users


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reset", action="store_true", help="drop all tables first")
    parser.add_argument("--catalogue-only", action="store_true",
                        help="load the menu and pantry without demo accounts or sales")
    args = parser.parse_args()

    ensure_database()
    if args.reset:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    with Session(engine) as db:
        if db.scalar(select(Product.id).limit(1)) is not None:
            print("Database already has data. Use --reset to start over.")
            return
        products = seed_catalogue(db)
        if args.catalogue_only:
            db.commit()
            print(f"Seeded {len(products)} products and the pantry. No accounts were created;"
                  " add a manager with: python -m app.manage create-manager")
            return
        users = seed_demo(db, products)
        db.commit()
        print(f"Seeded {len(products)} products, {len(users)} users, "
              f"{db.query(Sale).count()} sales and {db.query(Order).count()} open orders.")
        print(f"Demo accounts use the password {DEMO_PASSWORD}.")


if __name__ == "__main__":
    main()
