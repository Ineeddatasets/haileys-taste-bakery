"""Inventory management: shelf stock and ingredients."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import staff_or_manager
from ..models import Ingredient, Product, User
from ..schemas import (
    IngredientAdjustIn,
    IngredientOut,
    InventoryRow,
    StockAdjustIn,
    StockSetIn,
)
from .. import notifications
from ..services import move_stock, stock_status

router = APIRouter(prefix="/inventory", tags=["inventory"])


def row(product: Product) -> InventoryRow:
    return InventoryRow(
        id=product.id, name=product.name, slug=product.slug, category=product.category,
        shape=product.shape, palette=product.palette, photo=product.photo,
        on_hand=product.stock, par=product.par, unit=product.unit,
        status=stock_status(product.stock, product.par), updated_at=product.updated_at,
    )


def _product(db: Session, product_id: int) -> Product:
    product = db.get(Product, product_id, with_for_update=True)
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No such product.")
    return product


@router.get("", response_model=list[InventoryRow])
def list_inventory(db: Session = Depends(get_db), _: User = Depends(staff_or_manager)):
    return [row(p) for p in db.scalars(select(Product).where(Product.active.is_(True))
                                       .order_by(Product.id)).all()]


@router.post("/{product_id}/adjust", response_model=InventoryRow)
def adjust_stock(product_id: int, data: StockAdjustIn, db: Session = Depends(get_db),
                 user: User = Depends(staff_or_manager)):
    product = _product(db, product_id)
    if product.stock + data.change < 0:
        raise HTTPException(status.HTTP_409_CONFLICT, "Stock cannot go below zero.")
    move_stock(db, product, data.change, "adjust", user)
    db.commit()
    return row(product)


@router.put("/{product_id}", response_model=InventoryRow)
def set_stock(product_id: int, data: StockSetIn, db: Session = Depends(get_db),
              user: User = Depends(staff_or_manager)):
    product = _product(db, product_id)
    move_stock(db, product, data.on_hand - product.stock, "count", user)
    db.commit()
    return row(product)


@router.post("/{product_id}/restock", response_model=InventoryRow)
def restock(product_id: int, db: Session = Depends(get_db),
            user: User = Depends(staff_or_manager)):
    product = _product(db, product_id)
    if product.stock < product.par:
        move_stock(db, product, product.par - product.stock, "restock", user)
        db.commit()
    return row(product)


@router.get("/ingredients", response_model=list[IngredientOut])
def list_ingredients(db: Session = Depends(get_db), _: User = Depends(staff_or_manager)):
    rows = db.scalars(select(Ingredient).order_by(Ingredient.name)).all()
    return [IngredientOut(id=i.id, name=i.name, unit=i.unit, on_hand=i.on_hand, par=i.par,
                          status=stock_status(i.on_hand, i.par)) for i in rows]


@router.post("/ingredients/{ingredient_id}/adjust", response_model=IngredientOut)
def adjust_ingredient(ingredient_id: int, data: IngredientAdjustIn,
                      db: Session = Depends(get_db), _: User = Depends(staff_or_manager)):
    ingredient = db.get(Ingredient, ingredient_id, with_for_update=True)
    if ingredient is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No such ingredient.")
    if ingredient.on_hand + data.change < 0:
        raise HTTPException(status.HTTP_409_CONFLICT, "Stock cannot go below zero.")
    before = stock_status(ingredient.on_hand, ingredient.par)
    ingredient.on_hand = round(ingredient.on_hand + data.change, 3)
    # Like shelf stock, the manager hears once, when it first runs low.
    if before == "good" and stock_status(ingredient.on_hand, ingredient.par) != "good":
        notifications.low_ingredient_alert(db, ingredient.name, ingredient.on_hand,
                                           ingredient.par, ingredient.unit)
    db.commit()
    return IngredientOut(id=ingredient.id, name=ingredient.name, unit=ingredient.unit,
                         on_hand=ingredient.on_hand, par=ingredient.par,
                         status=stock_status(ingredient.on_hand, ingredient.par))
