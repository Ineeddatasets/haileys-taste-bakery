"""Email and SMS, the EXTERNAL SERVICES box in the architecture diagram.

Every message is written to the notifications table inside the same
transaction as the change that caused it, such as an order or a stock count.
Delivery happens afterwards, in a background thread, and only once that
transaction has committed. So:

- a request never waits on a slow mail server or SMS gateway,
- an order that fails to save never sends a confirmation, and
- a delivery failure never undoes the order. It is recorded as failed.

With no SMTP host or SMS key configured, messages are recorded as "logged"
instead of being sent, so the whole flow can be exercised locally.
"""

import logging
import smtplib
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from email.message import EmailMessage

import httpx
from sqlalchemy import event, select, update
from sqlalchemy.orm import Session

from .config import get_settings
from .models import Notification, Order, Product, User, utcnow

log = logging.getLogger("haileys.notifications")

QUEUE_KEY = "haileys.queued_notifications"

_executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="notify")


# Recording ------------------------------------------------------------------


def _record(db: Session, channel: str, recipient: str, subject: str, body: str) -> None:
    settings = get_settings()
    configured = settings.email_configured if channel == "email" else settings.sms_configured
    if not configured:
        log.info("%s (not sent, no provider configured) to=%s %s", channel, recipient, subject)
    db.add(Notification(channel=channel, recipient=recipient, subject=subject, body=body,
                        status="queued" if configured else "logged"))


def send_email(db: Session, to: str, subject: str, body: str) -> None:
    """Queues an email. It goes out once the caller's transaction commits."""
    _record(db, "email", to, subject, body)


def send_sms(db: Session, to: str, body: str) -> None:
    """Queues a text message. It goes out once the caller's transaction commits."""
    _record(db, "sms", to, "", body)


# Delivery after commit --------------------------------------------------------


@event.listens_for(Session, "after_flush")
def _collect_queued(session: Session, _context) -> None:
    ids = [obj.id for obj in session.new
           if isinstance(obj, Notification) and obj.status == "queued"]
    if ids:
        session.info.setdefault(QUEUE_KEY, []).extend(ids)


@event.listens_for(Session, "after_commit")
def _deliver_committed(session: Session) -> None:
    ids = session.info.pop(QUEUE_KEY, None)
    if ids:
        dispatch(ids)


@event.listens_for(Session, "after_rollback")
def _forget_rolled_back(session: Session) -> None:
    session.info.pop(QUEUE_KEY, None)


def dispatch(ids: list[int]) -> None:
    _executor.submit(deliver, list(ids))


def deliver(ids: list[int]) -> None:
    """Sends queued messages. Each one is claimed first, so a message is never
    sent twice even when several API workers retry the same backlog."""
    from .database import SessionLocal

    with SessionLocal() as db:
        for note_id in ids:
            claimed = db.execute(
                update(Notification)
                .where(Notification.id == note_id, Notification.status == "queued")
                .values(status="sending")
            ).rowcount
            db.commit()
            if not claimed:
                continue
            note = db.get(Notification, note_id)
            try:
                if note.channel == "email":
                    _smtp_send(note.recipient, note.subject, note.body)
                else:
                    _sms_send(note.recipient, note.body)
                note.status, note.error = "sent", None
            except Exception as exc:  # noqa: BLE001 - any delivery failure is recorded
                log.warning("%s to %s failed: %s", note.channel, note.recipient, exc)
                note.status, note.error = "failed", str(exc)[:2000]
            db.commit()


def retry_backlog(older_than_minutes: int = 1) -> int:
    """Sends messages left queued by a restart. Called when the API starts."""
    from .database import SessionLocal

    cutoff = utcnow() - timedelta(minutes=older_than_minutes)
    with SessionLocal() as db:
        ids = db.scalars(select(Notification.id).where(
            Notification.status == "queued", Notification.created_at <= cutoff)).all()
    if ids:
        log.info("retrying %d queued notifications", len(ids))
        dispatch(list(ids))
    return len(ids)


def _smtp_send(to: str, subject: str, body: str) -> None:
    settings = get_settings()
    message = EmailMessage()
    message["From"] = settings.smtp_sender
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)
    if settings.smtp_port == 465:
        with smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
            if settings.smtp_user:
                smtp.login(settings.smtp_user, settings.smtp_password)
            smtp.send_message(message)
        return
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
        smtp.starttls()
        if settings.smtp_user:
            smtp.login(settings.smtp_user, settings.smtp_password)
        smtp.send_message(message)


def _sms_send(to: str, body: str) -> None:
    settings = get_settings()
    response = httpx.post(
        settings.sms_api_url,
        data={
            "apikey": settings.sms_api_key,
            "number": to,
            "message": body,
            "sendername": settings.sms_sender_name,
        },
        timeout=15,
    )
    response.raise_for_status()


# Messages ---------------------------------------------------------------------


def peso(centavos: int) -> str:
    return f"PHP {centavos / 100:,.2f}"


def order_confirmation(db: Session, order: Order) -> None:
    lines = "\n".join(
        f"  {item.qty} x {item.name} ({item.size_label})  {peso(item.unit_price * item.qty)}"
        for item in order.items
    )
    where = "pickup at 14 Mabini Street" if order.fulfilment == "pickup" else "delivery to " + order.address
    when = "pickup" if order.fulfilment == "pickup" else "delivery"
    body = (
        f"Hi {order.customer.name},\n\n"
        f"Thanks for your order {order.reference}, for {where}.\n\n{lines}\n\n"
        f"Total: {peso(order.total)}\n\n"
        f"Our kitchen will set your {when} time shortly. We will email and text you "
        "as soon as it is scheduled.\n\n"
        "Track it any time with your order reference.\n\nHailey's Taste Bakery"
    )
    send_email(db, order.customer.email, f"Order {order.reference} confirmed", body)


def order_scheduled(db: Session, order: Order, when: str, rescheduled: bool) -> None:
    """Tells the customer the time staff set for their order, or a new one."""
    what = "ready for pickup at 14 Mabini Street" if order.fulfilment == "pickup" else "delivered"
    verb = "has moved" if rescheduled else "is scheduled"
    send_email(
        db, order.customer.email,
        f"Order {order.reference}: {when}",
        f"Hi {order.customer.name},\n\nYour order {order.reference} {verb}. "
        f"It will be {what} {when}.\n\nHailey's Taste Bakery",
    )
    if order.customer.phone:
        send_sms(db, order.customer.phone,
                 f"Hailey's: order {order.reference} {verb} for {when}.")


def order_status_update(db: Session, order: Order) -> None:
    """Texts the customer when an order is ready or out for delivery."""
    phone = order.customer.phone
    if not phone:
        return
    if order.status == "ready" and order.fulfilment == "pickup":
        send_sms(db, phone, f"Hailey's: order {order.reference} is ready at the counter.")
    elif order.status == "transit":
        send_sms(db, phone, f"Hailey's: order {order.reference} is on its way to you.")


def order_cancelled(db: Session, order: Order, by_customer: bool) -> None:
    who = "as you asked" if by_customer else "by the shop"
    refund = ("" if order.payment_method == "counter"
              else f"\n\nYour payment of {peso(order.total)} will be refunded to your "
                   f"{'card' if order.payment_method == 'card' else 'GCash wallet'}.")
    send_email(
        db, order.customer.email, f"Order {order.reference} cancelled",
        f"Hi {order.customer.name},\n\nYour order {order.reference} was cancelled {who}."
        f"{refund}\n\nHailey's Taste Bakery",
    )


def manager_recipients(db: Session) -> list[str]:
    """MANAGER_EMAIL if set, otherwise every active manager on the roster."""
    configured = get_settings().manager_email.strip()
    if configured:
        return [configured]
    return list(db.scalars(select(User.email).where(User.role == "manager",
                                                     User.active.is_(True))))


def low_stock_alert(db: Session, product: Product) -> None:
    for to in manager_recipients(db):
        send_email(
            db, to, f"Low stock: {product.name}",
            f"{product.name} is down to {product.stock} {product.unit} against a par of {product.par}.",
        )


def low_ingredient_alert(db: Session, name: str, on_hand: float, par: float, unit: str) -> None:
    for to in manager_recipients(db):
        send_email(
            db, to, f"Low ingredient: {name}",
            f"{name} is down to {on_hand:g} {unit} against a par of {par:g} {unit}. Time to reorder.",
        )


def staff_welcome(db: Session, user: User) -> None:
    roles = {"cashier": "cashier", "staff": "store staff", "manager": "manager"}
    send_email(
        db, user.email, "Your Hailey's staff account",
        f"Hi {user.name},\n\nYou have been added to the Hailey's Taste Bakery roster as "
        f"{roles.get(user.role, user.role)}, on the {user.shift or 'Open'} shift. "
        "Sign in with this email address and the starting password your manager gave you."
        "\n\nHailey's Taste Bakery",
    )
