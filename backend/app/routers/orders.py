"""Order processing: checkout, tracking, and the staff prep queue."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, get_optional_user, staff_or_manager
from ..models import Order, User
from ..schemas import OrderIn, OrderOut, OrderStatusIn, ScheduleIn
from ..services import (
    change_order_status,
    create_order,
    order_query,
    schedule_order,
    serialize_order,
)

router = APIRouter(prefix="/orders", tags=["orders"])

OPEN = ("received", "baking", "ready", "transit")


def _load(db: Session, reference: str, lock: bool = False) -> Order:
    query = order_query().where(Order.reference == reference.strip().upper())
    if lock:
        query = query.with_for_update()
    order = db.scalar(query)
    if order is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We could not find that order reference.")
    return order


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def place_order(data: OrderIn, db: Session = Depends(get_db),
                user: User | None = Depends(get_optional_user)):
    # Orders belong to a customer account, so the shop can reach the buyer and
    # the buyer can track, repeat and cancel from their account.
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sign in to place an order.",
                            headers={"WWW-Authenticate": "Bearer"})
    if user.role != "customer":
        raise HTTPException(status.HTTP_403_FORBIDDEN,
                            "Staff accounts ring up sales at the point of sale.")
    order = create_order(db, data, user)
    db.commit()
    return serialize_order(_load(db, order.reference))


@router.get("", response_model=list[OrderOut])
def my_orders(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """The signed-in customer's own orders, newest first."""
    orders = db.scalars(order_query().where(Order.user_id == user.id)
                        .order_by(Order.placed_at.desc())).all()
    return [serialize_order(o) for o in orders]


@router.get("/queue", response_model=list[OrderOut])
def prep_queue(include_complete_today: bool = True, db: Session = Depends(get_db),
               _: User = Depends(staff_or_manager)):
    """Open orders for the bench, oldest first, plus today's handovers."""
    statuses = OPEN + (("complete",) if include_complete_today else ())
    orders = db.scalars(order_query().where(Order.status.in_(statuses))
                        .order_by(Order.placed_at.asc())).all()
    from ..services import local_now, to_local

    today = local_now().date()
    return [serialize_order(o) for o in orders
            if o.status != "complete" or to_local(o.updated_at).date() == today]


@router.get("/{reference}", response_model=OrderOut)
def track_order(reference: str, db: Session = Depends(get_db),
                user: User = Depends(get_current_user)):
    """The customer who placed the order, or the shop's staff.

    An order carries the customer's name, email, phone and home address, and
    references are short enough to guess, so a reference alone is not enough.
    Anyone else gets the same answer as for a reference that does not exist."""
    order = _load(db, reference)
    if user.role == "customer" and order.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We could not find that order reference.")
    return serialize_order(order)


@router.patch("/{reference}/status", response_model=OrderOut)
def update_status(reference: str, data: OrderStatusIn, db: Session = Depends(get_db),
                  user: User = Depends(staff_or_manager)):
    order = _load(db, reference, lock=True)
    change_order_status(db, order, data.status, user)
    db.commit()
    return serialize_order(_load(db, reference))


@router.patch("/{reference}/schedule", response_model=OrderOut)
def set_schedule(reference: str, data: ScheduleIn, db: Session = Depends(get_db),
                 user: User = Depends(staff_or_manager)):
    """Staff or a manager set when the order will be ready or delivered."""
    order = _load(db, reference, lock=True)
    schedule_order(db, order, data.date, data.time, user)
    db.commit()
    return serialize_order(_load(db, reference))


@router.post("/{reference}/cancel", response_model=OrderOut)
def cancel_own_order(reference: str, db: Session = Depends(get_db),
                     user: User = Depends(get_current_user)):
    """Customers can cancel their own order until it goes into the oven."""
    order = _load(db, reference, lock=True)
    if order.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We could not find that order reference.")
    if order.status != "received":
        raise HTTPException(status.HTTP_409_CONFLICT,
                            "This order is already being baked. Call the shop to change it.")
    change_order_status(db, order, "cancelled", user)
    db.commit()
    return serialize_order(_load(db, reference))
