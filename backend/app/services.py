"""Business logic shared by the routers: stock, orders, sales and reporting.

Everything that decides money or stock lives here and runs on the server, so
the browser cannot change a price, skip a stock check or book a slot that has
already passed.
"""

import secrets
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from . import notifications
from .config import get_settings
from .models import (
    CATEGORIES,
    Customer,
    Order,
    OrderItem,
    Product,
    Sale,
    SaleItem,
    StockMovement,
    User,
    utcnow,
)

# Time -----------------------------------------------------------------------


def shop_tz() -> ZoneInfo:
    return ZoneInfo(get_settings().timezone)


def local_now() -> datetime:
    return datetime.now(shop_tz())


def to_local(moment: datetime) -> datetime:
    """Stored timestamps are naive UTC."""
    return moment.replace(tzinfo=timezone.utc).astimezone(shop_tz())


def utc_bounds(day: date) -> tuple[datetime, datetime]:
    """The naive-UTC range covering one local calendar day."""
    start = datetime(day.year, day.month, day.day, tzinfo=shop_tz())
    end = start + timedelta(days=1)
    as_utc = lambda d: d.astimezone(timezone.utc).replace(tzinfo=None)  # noqa: E731
    return as_utc(start), as_utc(end)


def clock_minutes(text: str) -> int:
    """'09:30' to minutes after midnight."""
    hours, minutes = (int(part) for part in text.split(":"))
    return hours * 60 + minutes


def clock_label(text: str) -> str:
    """'13:30' to '1:30 PM'. Orders saved before staff scheduling stored
    times as '9:00 AM' already, and those pass through unchanged."""
    if text.upper().endswith(("AM", "PM")):
        return text
    hours, minutes = divmod(clock_minutes(text), 60)
    return f"{hours % 12 or 12}:{minutes:02d} {'AM' if hours < 12 else 'PM'}"


def schedule_label(day_iso: str, time_text: str) -> str | None:
    """'Today, 9:30 AM', 'Tomorrow, 9:30 AM' or 'Nov 12, 9:30 AM'. None until
    the shop has scheduled the order."""
    if not day_iso or not time_text:
        return None
    day = date.fromisoformat(day_iso)
    today = local_now().date()
    if day == today:
        prefix = "Today"
    elif day == today + timedelta(days=1):
        prefix = "Tomorrow"
    else:
        prefix = f"{day.strftime('%a, %b')} {day.day}"
    return f"{prefix}, {clock_label(time_text)}"


def new_reference(prefix: str) -> str:
    return f"{prefix}-{secrets.randbelow(900000) + 100000}"


# Stock ----------------------------------------------------------------------


def stock_status(on_hand: float, par: float) -> str:
    if par <= 0:
        return "good"
    ratio = on_hand / par
    if ratio <= 0.2:
        return "critical"
    if ratio <= get_settings().low_stock_ratio:
        return "low"
    return "good"


def move_stock(db: Session, product: Product, change: int, reason: str,
               user: User | None = None, reference: str | None = None) -> None:
    """Applies a stock change and records it. Sends a low-stock email the
    moment a product first drops into the low band, not on every sale after."""
    if change == 0:
        return
    before = stock_status(product.stock, product.par)
    if product.stock + change < 0:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"Only {product.stock} {product.name} left today.",
        )
    product.stock += change
    db.add(StockMovement(product_id=product.id, change=change, reason=reason,
                         reference=reference, user_id=user.id if user else None))
    after = stock_status(product.stock, product.par)
    if before == "good" and after != "good":
        notifications.low_stock_alert(db, product)


def load_products(db: Session, ids: set[int]) -> dict[int, Product]:
    rows = db.scalars(
        select(Product)
        .where(Product.id.in_(ids))
        .options(selectinload(Product.sizes))
        .with_for_update()
    ).all()
    found = {p.id: p for p in rows}
    missing = ids - found.keys()
    if missing:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Some items are no longer on the menu.")
    inactive = [p.name for p in rows if not p.active]
    if inactive:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"{inactive[0]} is not available today.")
    return found


# Orders ---------------------------------------------------------------------

STAGES = {
    "received": ("Order received", "We have your order and payment is confirmed."),
    "baking": ("In the oven", "Your items joined the next bake."),
    "ready": ("Ready", "Boxed and waiting at the counter."),
    "transit": ("Out for delivery", "On its way to your address."),
    "complete": ("Complete", "Picked up. Enjoy it while it is warm."),
    "cancelled": ("Cancelled", "This order was cancelled and any payment is refunded."),
}


def flow_for(order: Order) -> list[str]:
    if order.fulfilment == "delivery":
        return ["received", "baking", "ready", "transit", "complete"]
    return ["received", "baking", "ready", "complete"]


def order_stages(order: Order) -> tuple[list[dict], int]:
    flow = ["received", "cancelled"] if order.status == "cancelled" else flow_for(order)
    stages = [{"id": s, "label": STAGES[s][0], "blurb": STAGES[s][1]} for s in flow]
    return stages, flow.index(order.status)


def serialize_order(order: Order) -> dict:
    stages, index = order_stages(order)
    return {
        "id": order.reference,
        "status": order.status,
        "customer": {
            "name": order.customer.name,
            "email": order.customer.email,
            "phone": order.customer.phone or "",
        },
        "fulfilment": order.fulfilment,
        # Empty until the shop schedules the order.
        "slot": schedule_label(order.slot_date, order.slot),
        "slot_date": order.slot_date or None,
        "slot_time": order.slot or None,
        "address": order.address,
        "notes": order.notes,
        "payment": {"card": "Card", "gcash": "GCash", "counter": "Pay at counter"}.get(
            order.payment_method, order.payment_method
        ),
        "subtotal": order.subtotal,
        "delivery": order.delivery_fee,
        "total": order.total,
        "placed_at": order.placed_at.replace(tzinfo=timezone.utc),
        "items": [
            {
                "product_id": item.product_id,
                "size_id": item.size_code,
                "size_label": item.size_label,
                "name": item.name,
                "unit_price": item.unit_price,
                "qty": item.qty,
                "slug": item.product.slug,
                "shape": item.product.shape,
                "palette": item.product.palette,
                "photo": item.product.photo,
            }
            for item in order.items
        ],
        "stages": stages,
        "stage_index": index,
    }


def order_query():
    return select(Order).options(
        selectinload(Order.items).selectinload(OrderItem.product),
        selectinload(Order.customer),
    )


def create_order(db: Session, data, user: User | None) -> Order:
    settings = get_settings()
    if data.fulfilment == "delivery" and len(data.address.strip()) < 8:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Give us a full delivery address.")
    products = load_products(db, {line.product_id for line in data.items})

    # Price and stock come from the database, never from the request.
    lines = []
    units_needed: dict[int, int] = defaultdict(int)
    for line in data.items:
        product = products[line.product_id]
        size = next((s for s in product.sizes if s.code == line.size_id), None)
        if size is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY,
                                f"{product.name} does not come in that size.")
        units_needed[product.id] += size.units * line.qty
        lines.append((product, size, line.qty))

    for product_id, units in units_needed.items():
        product = products[product_id]
        if units > product.stock:
            raise HTTPException(status.HTTP_409_CONFLICT,
                                f"Only {product.stock} {product.name} left today.")

    subtotal = sum((p.price + s.price_delta) * qty for p, s, qty in lines)
    delivery = (settings.delivery_fee
                if data.fulfilment == "delivery" and subtotal < settings.free_delivery_over else 0)

    customer = _customer_for(db, data.customer, user,
                             data.address.strip() if data.fulfilment == "delivery" else None)
    order = Order(
        reference=_unique_reference(db, Order, "HTB"),
        customer=customer,
        user_id=user.id if user else None,
        fulfilment=data.fulfilment,
        # The customer does not pick a time. Staff schedule it once they have
        # seen the order and the day's workload; see schedule_order.
        slot_date="",
        slot="",
        address=data.address.strip() if data.fulfilment == "delivery" else "",
        notes=data.notes.strip(),
        payment_method=data.payment,
        subtotal=subtotal,
        delivery_fee=delivery,
        total=subtotal + delivery,
        status="received",
    )
    for product, size, qty in lines:
        order.items.append(OrderItem(
            product_id=product.id, product=product, size_code=size.code, size_label=size.label,
            name=product.name, unit_price=product.price + size.price_delta, qty=qty, units=size.units,
        ))
    db.add(order)
    db.flush()

    for product_id, units in units_needed.items():
        move_stock(db, products[product_id], -units, "order", user, order.reference)

    notifications.order_confirmation(db, order)
    return order


def schedule_order(db: Session, order: Order, day: date, time_text: str, user: User) -> Order:
    """Sets, or moves, when an order will be ready for pickup or delivered.

    Staff and managers do this after an order comes in. The time has to be
    in the future and inside opening hours, and the customer is told by
    email and text each time it is set or changed."""
    if order.status in ("complete", "cancelled"):
        raise HTTPException(status.HTTP_409_CONFLICT,
                            f"This order is already {order.status} and cannot be scheduled.")
    settings = get_settings()
    minutes = clock_minutes(time_text)
    opens, closes = clock_minutes(settings.opening_time), clock_minutes(settings.closing_time)
    if not opens <= minutes <= closes:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            f"Pick a time between {clock_label(settings.opening_time)} and "
            f"{clock_label(settings.closing_time)}, when the shop is open.",
        )
    now = local_now()
    when = datetime(day.year, day.month, day.day, minutes // 60, minutes % 60, tzinfo=shop_tz())
    if when <= now:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "That time has already passed.")
    if day > now.date() + timedelta(days=30):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY,
                            "Schedule within the next 30 days.")
    rescheduled = bool(order.slot)
    order.slot_date = day.isoformat()
    order.slot = f"{minutes // 60:02d}:{minutes % 60:02d}"
    notifications.order_scheduled(db, order, schedule_label(order.slot_date, order.slot),
                                  rescheduled)
    return order


def _customer_for(db: Session, info, user: User | None, address: str | None = None) -> Customer:
    """The customer profile an order belongs to, kept in step with the account.

    A signed-in customer has exactly one profile, and its email is always the
    account's, so confirmations go to an address the customer controls rather
    than whatever was typed at checkout. The latest phone number and delivery
    address are saved for next time, and the phone is copied to the account
    if the account had none."""
    phone = info.phone.strip()
    if user is not None:
        customer = db.scalar(select(Customer).where(Customer.user_id == user.id))
        email = user.email
        if not user.phone:
            user.phone = phone
    else:
        email = info.email.strip().lower()
        customer = db.scalar(
            select(Customer).where(Customer.email == email, Customer.user_id.is_(None))
        )
    if customer is None:
        customer = Customer(user_id=user.id if user else None, name=info.name.strip(),
                            email=email, phone=phone)
        db.add(customer)
    else:
        customer.name = info.name.strip()
        customer.email = email
        customer.phone = phone
    if address:
        customer.address = address
    return customer


def _unique_reference(db: Session, model, prefix: str) -> str:
    for _ in range(20):
        reference = new_reference(prefix)
        if db.scalar(select(model.id).where(model.reference == reference)) is None:
            return reference
    raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Try again in a moment.")


def change_order_status(db: Session, order: Order, target: str, user: User) -> Order:
    """Moves an order one step along its flow, one step back, or cancels it."""
    if target == order.status:
        return order
    if order.status == "cancelled":
        raise HTTPException(status.HTTP_409_CONFLICT, "A cancelled order cannot be reopened.")

    if target == "cancelled":
        if order.status not in ("received", "baking"):
            raise HTTPException(status.HTTP_409_CONFLICT,
                                "Only orders not yet ready can be cancelled.")
        for item in order.items:
            move_stock(db, item.product, item.units * item.qty, "cancel", user, order.reference)
        order.status = "cancelled"
        notifications.order_cancelled(db, order, by_customer=user.role == "customer")
        return order

    flow = flow_for(order)
    if target not in flow:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY,
                            "That step does not apply to this order.")
    current, wanted = flow.index(order.status), flow.index(target)
    if abs(wanted - current) != 1:
        raise HTTPException(status.HTTP_409_CONFLICT, "Orders move one step at a time.")

    if order.status == "complete":
        _remove_online_sale(db, order)
    order.status = target
    if target == "complete":
        _record_online_sale(db, order)
    if wanted > current:
        notifications.order_status_update(db, order)
    return order


def _record_online_sale(db: Session, order: Order) -> None:
    settings = get_settings()
    net = round(order.total / (1 + settings.vat_rate))
    sale = Sale(
        reference=_unique_reference(db, Sale, "WEB"), channel="online", order_id=order.id,
        payment_method=order.payment_method, gross=order.total, discount=0,
        net=net, vat=order.total - net, total=order.total, tendered=order.total, change=0,
    )
    for item in order.items:
        sale.items.append(SaleItem(
            product_id=item.product_id, name=item.name, category=item.product.category,
            unit_price=item.unit_price, qty=item.qty, amount=item.unit_price * item.qty,
        ))
    db.add(sale)


def _remove_online_sale(db: Session, order: Order) -> None:
    sale = db.scalar(select(Sale).where(Sale.order_id == order.id, Sale.channel == "online"))
    if sale is not None:
        db.delete(sale)


# Counter sales --------------------------------------------------------------


@dataclass
class Totals:
    gross: int
    discount: int
    total: int
    net: int
    vat: int


def sale_totals(gross: int, discount_pct: int) -> Totals:
    """Prices already include 12% VAT; the receipt shows it split out."""
    discount = round(gross * discount_pct / 100)
    total = gross - discount
    net = round(total / (1 + get_settings().vat_rate))
    return Totals(gross=gross, discount=discount, total=total, net=net, vat=total - net)


def create_sale(db: Session, data, cashier: User) -> Sale:
    products = load_products(db, {line.product_id for line in data.items})

    quantities: dict[int, int] = defaultdict(int)
    for line in data.items:
        quantities[line.product_id] += line.qty
    for product_id, qty in quantities.items():
        product = products[product_id]
        if qty > product.stock:
            raise HTTPException(status.HTTP_409_CONFLICT,
                                f"Only {product.stock} {product.name} left on the shelf.")

    gross = sum(products[pid].price * qty for pid, qty in quantities.items())
    totals = sale_totals(gross, data.discount_pct)

    if data.method == "cash":
        if data.tendered < totals.total:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Cash tendered is short.")
        tendered = data.tendered
    else:
        tendered = totals.total

    sale = Sale(
        reference=_unique_reference(db, Sale, "RCPT"), channel="counter", cashier_id=cashier.id,
        payment_method=data.method, gross=totals.gross, discount=totals.discount,
        net=totals.net, vat=totals.vat, total=totals.total, tendered=tendered,
        change=tendered - totals.total,
    )
    # Spread the discount across lines so category revenue sums to the total.
    ordered = list(quantities.items())
    allocated = 0
    for index, (product_id, qty) in enumerate(ordered):
        product = products[product_id]
        line_gross = product.price * qty
        if index == len(ordered) - 1:
            amount = totals.total - allocated
        else:
            amount = round(line_gross * totals.total / gross) if gross else 0
            allocated += amount
        sale.items.append(SaleItem(product_id=product.id, name=product.name,
                                   category=product.category, unit_price=product.price,
                                   qty=qty, amount=amount))
    sale.cashier = cashier
    db.add(sale)
    db.flush()
    for product_id, qty in ordered:
        move_stock(db, products[product_id], -qty, "sale", cashier, sale.reference)
    return sale


def serialize_sale(sale: Sale) -> dict:
    return {
        "reference": sale.reference,
        "channel": sale.channel,
        "method": {"cash": "Cash", "card": "Card", "gcash": "GCash",
                   "counter": "Pay at counter"}.get(sale.payment_method, sale.payment_method),
        "gross": sale.gross,
        "discount": sale.discount,
        "net": sale.net,
        "vat": sale.vat,
        "total": sale.total,
        "tendered": sale.tendered,
        "change": sale.change,
        "cashier": sale.cashier.name if sale.cashier else None,
        "created_at": sale.created_at.replace(tzinfo=timezone.utc),
        "items": [
            {"product_id": i.product_id, "name": i.name, "unit_price": i.unit_price, "qty": i.qty}
            for i in sale.items
        ],
    }


# Reporting ------------------------------------------------------------------


def sales_between(db: Session, start: date, end: date) -> list[Sale]:
    """Sales from the start of `start` to the end of `end`, local days."""
    lo, _ = utc_bounds(start)
    _, hi = utc_bounds(end)
    return db.scalars(
        select(Sale).where(Sale.created_at >= lo, Sale.created_at < hi)
        .options(selectinload(Sale.items))
    ).all()


def sales_by_day(db: Session, days: int) -> list[dict]:
    today = local_now().date()
    first = today - timedelta(days=days - 1)
    buckets = {first + timedelta(days=i): {"total": 0, "split": dict.fromkeys(CATEGORIES, 0)}
               for i in range(days)}
    for sale in sales_between(db, first, today):
        day = to_local(sale.created_at).date()
        bucket = buckets.get(day)
        if bucket is None:
            continue
        bucket["total"] += sale.total
        for item in sale.items:
            bucket["split"][item.category] = bucket["split"].get(item.category, 0) + item.amount
    return [{"date": d.isoformat(), **v} for d, v in sorted(buckets.items())]


def day_kpis(db: Session, day: date) -> dict:
    sales = sales_between(db, day, day)
    revenue = sum(s.total for s in sales)
    items = sum(i.qty for s in sales for i in s.items)
    count = len(sales)
    return {
        "revenue": revenue,
        "transactions": count,
        "basket": round(revenue / count) if count else 0,
        "items": items,
    }


def top_products(db: Session, days: int) -> list[dict]:
    today = local_now().date()
    totals: dict[int, dict] = {}
    for sale in sales_between(db, today - timedelta(days=days - 1), today):
        for item in sale.items:
            row = totals.setdefault(item.product_id, {"units": 0, "revenue": 0})
            row["units"] += item.qty
            row["revenue"] += item.amount
    products = db.scalars(select(Product)).all()
    rows = [
        {
            "id": p.id, "name": p.name, "slug": p.slug, "category": p.category,
            "shape": p.shape, "palette": p.palette, "photo": p.photo,
            "units": totals.get(p.id, {}).get("units", 0),
            "revenue": totals.get(p.id, {}).get("revenue", 0),
        }
        for p in products
    ]
    return sorted(rows, key=lambda r: (-r["units"], r["name"]))
