"""The menu. Reading is public; editing is for managers."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..deps import manager_only
from ..models import Product, ProductSize, User
from ..schemas import ManagedProductOut, ProductIn, ProductOut, ProductPatch

router = APIRouter(prefix="/products", tags=["products"])

SORTS = {
    "featured": (Product.featured.desc(), Product.id),
    "priceAsc": (Product.price.asc(), Product.id),
    "priceDesc": (Product.price.desc(), Product.id),
    "rating": (Product.rating.desc(), Product.id),
    "name": (Product.name.asc(),),
}


def to_out(product: Product) -> ProductOut:
    return ProductOut(
        id=product.id, slug=product.slug, name=product.name, category=product.category,
        price=product.price, tagline=product.tagline, description=product.description,
        allergens=product.allergens or [], bake_time=product.bake_time, stock=product.stock,
        rating=product.rating, featured=product.featured, shape=product.shape,
        palette=product.palette, photo=product.photo,
        sizes=[{"id": s.code, "label": s.label, "delta": s.price_delta, "units": s.units}
               for s in product.sizes],
    )


@router.get("", response_model=list[ProductOut])
def list_products(
    category: str = "all",
    q: str = Query(default="", max_length=80),
    sort: Literal["featured", "priceAsc", "priceDesc", "rating", "name"] = "featured",
    db: Session = Depends(get_db),
):
    query = select(Product).where(Product.active.is_(True)).options(selectinload(Product.sizes))
    if category != "all":
        query = query.where(Product.category == category)
    term = q.strip().lower()
    if term:
        like = f"%{term}%"
        query = query.where(or_(func.lower(Product.name).like(like),
                                func.lower(Product.tagline).like(like),
                                Product.category.like(like)))
    return [to_out(p) for p in db.scalars(query.order_by(*SORTS[sort])).all()]


def to_managed(product: Product) -> ManagedProductOut:
    return ManagedProductOut(**to_out(product).model_dump(), par=product.par, unit=product.unit,
                             active=product.active)


@router.get("/manage", response_model=list[ManagedProductOut])
def manage_products(db: Session = Depends(get_db), _: User = Depends(manager_only)):
    """Every product, including ones taken off the menu, for the manager's catalogue."""
    query = select(Product).options(selectinload(Product.sizes))
    return [to_managed(p) for p in db.scalars(query.order_by(Product.category, Product.name)).all()]


@router.get("/{slug}", response_model=ProductOut)
def get_product(slug: str, db: Session = Depends(get_db)):
    product = db.scalar(select(Product).where(Product.slug == slug, Product.active.is_(True))
                        .options(selectinload(Product.sizes)))
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "That item is not on the menu.")
    return to_out(product)


@router.post("", response_model=ManagedProductOut, status_code=status.HTTP_201_CREATED)
def create_product(data: ProductIn, db: Session = Depends(get_db),
                   _: User = Depends(manager_only)):
    if db.scalar(select(Product.id).where(Product.slug == data.slug)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "A product with that slug already exists.")
    fields = data.model_dump(exclude={"sizes"})
    product = Product(**fields)
    product.sizes = [ProductSize(code=s.id, label=s.label, price_delta=s.delta, units=s.units,
                                 position=i) for i, s in enumerate(data.sizes)]
    db.add(product)
    db.commit()
    return to_managed(product)


@router.patch("/{product_id}", response_model=ManagedProductOut)
def update_product(product_id: int, data: ProductPatch, db: Session = Depends(get_db),
                   _: User = Depends(manager_only)):
    product = db.get(Product, product_id)
    if product is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No such product.")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(product, key, value)
    db.commit()
    db.refresh(product)
    return to_managed(product)
