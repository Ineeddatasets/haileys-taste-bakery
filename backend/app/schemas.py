"""Request and response shapes.

Fields are snake_case in Python and camelCase on the wire, so responses match
what the React frontend already reads (bakeTime, unitPrice, placedAt ...).
"""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from pydantic.alias_generators import to_camel

Role = Literal["customer", "cashier", "staff", "manager"]
StaffRole = Literal["cashier", "staff", "manager"]
Category = Literal["bread", "pastry", "cake", "cookie", "drink"]
Fulfilment = Literal["pickup", "delivery"]
OrderPayment = Literal["card", "gcash", "counter"]
SalePayment = Literal["cash", "card", "gcash"]
OrderStatus = Literal["received", "baking", "ready", "transit", "complete", "cancelled"]


def password_bytes(value: str) -> str:
    """bcrypt only reads the first 72 bytes and ignores the rest, so a longer
    password would let a different ending sign in. Refuse it instead. Accented
    letters take two bytes, so this is checked in bytes, not characters."""
    if len(value.encode("utf-8")) > 72:
        raise ValueError("Use a shorter password: at most 72 bytes.")
    return value


# The discounts the point of sale offers: none, 5%, 10%, and 20% for senior
# citizens and persons with disability. The API accepts nothing else, so a
# till cannot be made to give goods away.
SALE_DISCOUNTS = (0, 5, 10, 20)


class Schema(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel, populate_by_name=True, from_attributes=True
    )


# Auth -----------------------------------------------------------------------


class LoginIn(Schema):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


class RegisterIn(Schema):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    phone: str | None = Field(default=None, max_length=30)

    _password = field_validator("password")(password_bytes)

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Tell us what to call you.")
        return value


class UserOut(Schema):
    id: int
    name: str
    email: str
    role: Role
    phone: str | None = None


class TokenOut(Schema):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# Products -------------------------------------------------------------------


class SizeOut(Schema):
    id: str
    label: str
    delta: int
    units: int


class ProductOut(Schema):
    id: int
    slug: str
    name: str
    category: Category
    price: int
    tagline: str
    description: str
    allergens: list[str]
    bake_time: str
    stock: int
    rating: float
    featured: bool
    shape: str
    palette: str
    photo: str | None
    sizes: list[SizeOut]


class ManagedProductOut(ProductOut):
    """A product as the manager's catalogue shows it, off-menu items included."""

    par: int
    unit: str
    active: bool


class SizeIn(Schema):
    id: str = Field(min_length=1, max_length=20)
    label: str = Field(min_length=1, max_length=40)
    delta: int = 0
    units: int = Field(default=1, ge=1, le=100)


class ProductIn(Schema):
    slug: str = Field(min_length=1, max_length=80, pattern=r"^[a-z0-9-]+$")
    name: str = Field(min_length=1, max_length=120)
    category: Category
    price: int = Field(gt=0)
    tagline: str = ""
    description: str = ""
    allergens: list[str] = []
    bake_time: str = ""
    featured: bool = False
    shape: str = "croissant"
    palette: str = "butter"
    photo: str | None = None
    stock: int = Field(default=0, ge=0)
    par: int = Field(default=0, ge=0)
    unit: str = "pcs"
    sizes: list[SizeIn] = Field(min_length=1)


class ProductPatch(Schema):
    name: str | None = None
    price: int | None = Field(default=None, gt=0)
    tagline: str | None = None
    description: str | None = None
    bake_time: str | None = None
    featured: bool | None = None
    photo: str | None = None
    par: int | None = Field(default=None, ge=0)
    active: bool | None = None


# Inventory ------------------------------------------------------------------


class InventoryRow(Schema):
    id: int
    name: str
    slug: str
    category: Category
    shape: str
    palette: str
    photo: str | None
    on_hand: int
    par: int
    unit: str
    status: Literal["good", "low", "critical"]
    updated_at: datetime


class StockAdjustIn(Schema):
    change: int = Field(ge=-1000, le=1000)

    @field_validator("change")
    @classmethod
    def non_zero(cls, value: int) -> int:
        if value == 0:
            raise ValueError("A stock change cannot be zero.")
        return value


class StockSetIn(Schema):
    on_hand: int = Field(ge=0, le=100000)


class IngredientOut(Schema):
    id: int
    name: str
    unit: str
    on_hand: float
    par: float
    status: Literal["good", "low", "critical"]


class IngredientAdjustIn(Schema):
    change: float = Field(ge=-100000, le=100000)


# Orders ---------------------------------------------------------------------


class OrderLineIn(Schema):
    product_id: int
    size_id: str
    qty: int = Field(ge=1, le=99)


class OrderCustomerIn(Schema):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=30)


class OrderIn(Schema):
    customer: OrderCustomerIn
    fulfilment: Fulfilment
    address: str = Field(default="", max_length=500)
    notes: str = Field(default="", max_length=1000)
    payment: OrderPayment
    items: list[OrderLineIn] = Field(min_length=1, max_length=50)


class OrderItemOut(Schema):
    product_id: int
    size_id: str
    size_label: str
    name: str
    unit_price: int
    qty: int
    slug: str
    shape: str
    palette: str
    photo: str | None


class StageOut(Schema):
    id: str
    label: str
    blurb: str


class OrderOut(Schema):
    id: str
    status: OrderStatus
    customer: OrderCustomerIn
    fulfilment: Fulfilment
    # When the order will be ready or delivered, e.g. "Tomorrow, 9:30 AM".
    # Null until staff schedule it.
    slot: str | None
    slot_date: str | None
    slot_time: str | None
    address: str
    notes: str
    payment: str
    subtotal: int
    delivery: int
    total: int
    placed_at: datetime
    items: list[OrderItemOut]
    stages: list[StageOut]
    stage_index: int


class OrderStatusIn(Schema):
    status: OrderStatus


class ScheduleIn(Schema):
    """The date and 24-hour time an order will be ready or delivered."""

    date: date
    time: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")


# Sales (point of sale) ------------------------------------------------------


class SaleLineIn(Schema):
    product_id: int
    qty: int = Field(ge=1, le=999)


class SaleIn(Schema):
    items: list[SaleLineIn] = Field(min_length=1, max_length=100)
    discount_pct: Literal[SALE_DISCOUNTS] = 0
    method: SalePayment
    tendered: int = Field(default=0, ge=0)


class SaleItemOut(Schema):
    product_id: int
    name: str
    unit_price: int
    qty: int


class SaleOut(Schema):
    reference: str
    channel: str
    method: str
    gross: int
    discount: int
    net: int
    vat: int
    total: int
    tendered: int
    change: int
    cashier: str | None
    created_at: datetime
    items: list[SaleItemOut]


# Employees ------------------------------------------------------------------


class EmployeeOut(Schema):
    id: int
    name: str
    email: str
    role: StaffRole
    shift: str | None
    since: datetime
    active: bool


class EmployeeIn(Schema):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    role: StaffRole
    shift: Literal["Open", "Bake", "Close"] = "Open"
    password: str = Field(min_length=8, max_length=72)

    _password = field_validator("password")(password_bytes)


class EmployeePatch(Schema):
    role: StaffRole | None = None
    shift: Literal["Open", "Bake", "Close"] | None = None
    active: bool | None = None
