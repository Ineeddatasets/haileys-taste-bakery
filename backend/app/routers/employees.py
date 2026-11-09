"""Manage employees: the manager's roster."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import notifications
from ..database import get_db
from ..deps import manager_only
from ..models import User
from ..schemas import EmployeeIn, EmployeeOut, EmployeePatch
from ..security import hash_password

router = APIRouter(prefix="/employees", tags=["employees"])


def out(user: User) -> EmployeeOut:
    return EmployeeOut(id=user.id, name=user.name, email=user.email, role=user.role,
                       shift=user.shift, since=user.created_at, active=user.active)


@router.get("", response_model=list[EmployeeOut])
def roster(db: Session = Depends(get_db), _: User = Depends(manager_only)):
    staff = db.scalars(select(User).where(User.role != "customer").order_by(User.id)).all()
    return [out(u) for u in staff]


@router.post("", response_model=EmployeeOut, status_code=status.HTTP_201_CREATED)
def hire(data: EmployeeIn, db: Session = Depends(get_db), _: User = Depends(manager_only)):
    email = data.email.lower()
    if db.scalar(select(User.id).where(User.email == email)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Someone already uses that email.")
    user = User(name=data.name.strip(), email=email, role=data.role, shift=data.shift,
                password_hash=hash_password(data.password))
    db.add(user)
    notifications.staff_welcome(db, user)
    db.commit()
    return out(user)


@router.patch("/{user_id}", response_model=EmployeeOut)
def update(user_id: int, data: EmployeePatch, db: Session = Depends(get_db),
           manager: User = Depends(manager_only)):
    user = db.get(User, user_id)
    if user is None or user.role == "customer":
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No such employee.")
    changes = data.model_dump(exclude_unset=True)
    # A manager cannot lock themselves out of the roster.
    if user.id == manager.id and (changes.get("active") is False
                                  or changes.get("role", "manager") != "manager"):
        raise HTTPException(status.HTTP_409_CONFLICT,
                            "You cannot suspend or demote your own account.")
    for key, value in changes.items():
        setattr(user, key, value)
    db.commit()
    return out(user)
