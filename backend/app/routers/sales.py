"""Sales processing: the cashier's point of sale."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..deps import cashier_or_manager
from ..models import Sale, User
from ..schemas import SaleIn, SaleOut
from ..services import create_sale, serialize_sale

router = APIRouter(prefix="/sales", tags=["sales"])


def _query():
    return select(Sale).options(selectinload(Sale.items), selectinload(Sale.cashier))


@router.post("", response_model=SaleOut, status_code=status.HTTP_201_CREATED)
def ring_up(data: SaleIn, db: Session = Depends(get_db),
            cashier: User = Depends(cashier_or_manager)):
    sale = create_sale(db, data, cashier)
    db.commit()
    return serialize_sale(db.scalar(_query().where(Sale.id == sale.id)))


@router.get("", response_model=list[SaleOut])
def recent_sales(limit: int = Query(default=20, ge=1, le=200), db: Session = Depends(get_db),
                 _: User = Depends(cashier_or_manager)):
    sales = db.scalars(_query().order_by(Sale.created_at.desc()).limit(limit)).all()
    return [serialize_sale(s) for s in sales]


@router.get("/{reference}", response_model=SaleOut)
def receipt(reference: str, db: Session = Depends(get_db),
            _: User = Depends(cashier_or_manager)):
    sale = db.scalar(_query().where(Sale.reference == reference.strip().upper()))
    if sale is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No receipt with that reference.")
    return serialize_sale(sale)
