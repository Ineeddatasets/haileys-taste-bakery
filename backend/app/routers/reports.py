"""Report generation: the manager dashboard and PDF, Excel and CSV exports."""

import csv
import io
from datetime import timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import manager_only
from ..models import CATEGORIES, Customer, Notification, Order, Product, ReportLog, User
from .. import services
from ..services import (
    day_kpis,
    order_query,
    sales_by_day,
    serialize_order,
    stock_status,
    top_products,
)

router = APIRouter(prefix="/reports", tags=["reports"])

Kind = Literal["sales", "products", "inventory", "customers"]
LABELS = {"bread": "Bread", "pastry": "Pastry", "cake": "Cakes", "cookie": "Cookies", "drink": "Drinks"}
STATUS_LABELS = {"good": "In stock", "low": "Running low", "critical": "Reorder now"}


@router.get("/dashboard")
def dashboard(days: int = Query(default=14, ge=1, le=90), db: Session = Depends(get_db),
              _: User = Depends(manager_only)):
    """Everything the manager dashboard shows, in one request."""
    today = services.local_now().date()
    now_kpis = day_kpis(db, today)
    prev_kpis = day_kpis(db, today - timedelta(days=1))

    products = db.scalars(select(Product).where(Product.active.is_(True))).all()
    inventory = [
        {"id": p.id, "name": p.name, "shape": p.shape, "palette": p.palette, "photo": p.photo,
         "onHand": p.stock, "par": p.par, "status": stock_status(p.stock, p.par)}
        for p in products
    ]
    open_orders = db.scalars(order_query().where(Order.status.in_(("received", "baking", "ready", "transit")))
                             .order_by(Order.placed_at.asc())).all()

    return {
        "asOf": services.local_now().isoformat(timespec="minutes"),
        "kpis": {key: {"value": now_kpis[key], "prev": prev_kpis[key]} for key in now_kpis},
        "salesByDay": sales_by_day(db, days),
        "topProducts": top_products(db, 7)[:6],
        "inventory": inventory,
        "openOrders": [
            {"id": o["id"], "customer": o["customer"]["name"], "slot": o["slot"],
             "slotDate": o["slot_date"], "slotTime": o["slot_time"],
             "fulfilment": o["fulfilment"], "status": o["status"]}
            for o in map(serialize_order, open_orders)
        ],
    }


def build_table(db: Session, kind: str, days: int) -> dict:
    if kind == "sales":
        rows = sales_by_day(db, days)
        return {
            "title": f"Sales, last {days} days",
            "head": ["Date", *(LABELS[c] for c in CATEGORIES), "Total"],
            "numeric": [False] + [True] * (len(CATEGORIES) + 1),
            "money": [False] + [True] * (len(CATEGORIES) + 1),
            "rows": [[r["date"], *(r["split"][c] for c in CATEGORIES), r["total"]] for r in rows],
            "total": sum(r["total"] for r in rows),
        }
    if kind == "products":
        rows = top_products(db, days)
        return {
            "title": f"Products, last {days} days",
            "head": ["Item", "Category", "Units", "Revenue"],
            "numeric": [False, False, True, True],
            "money": [False, False, False, True],
            "rows": [[r["name"], LABELS[r["category"]], r["units"], r["revenue"]] for r in rows],
            "total": sum(r["revenue"] for r in rows),
        }
    if kind == "customers":
        return _customers_table(db, days)
    products = db.scalars(select(Product).where(Product.active.is_(True)).order_by(Product.id)).all()
    return {
        "title": "Inventory",
        "head": ["Item", "Category", "On hand", "Par", "Status"],
        "numeric": [False, False, True, True, False],
        "money": [False] * 5,
        "rows": [[p.name, LABELS[p.category], p.stock, p.par,
                  STATUS_LABELS[stock_status(p.stock, p.par)]] for p in products],
        "total": None,
    }


def _customers_table(db: Session, days: int) -> dict:
    """Who ordered in the period, how often and for how much. Cancelled orders
    are left out of the spend."""
    today = services.local_now().date()
    start, _ = services.utc_bounds(today - timedelta(days=days - 1))
    orders = db.scalars(select(Order).where(Order.placed_at >= start,
                                            Order.status != "cancelled")).all()
    per: dict[int, dict] = {}
    for order in orders:
        row = per.setdefault(order.customer_id, {"orders": 0, "spent": 0, "last": order.placed_at})
        row["orders"] += 1
        row["spent"] += order.total
        row["last"] = max(row["last"], order.placed_at)
    customers = db.scalars(select(Customer).where(Customer.id.in_(per))).all() if per else []
    rows = sorted(
        ([c.name, c.email, c.phone or "", per[c.id]["orders"],
          services.to_local(per[c.id]["last"]).date().isoformat(), per[c.id]["spent"]]
         for c in customers),
        key=lambda r: (-r[5], r[0]),
    )
    return {
        "title": f"Customers, last {days} days",
        "head": ["Customer", "Email", "Phone", "Orders", "Last order", "Spent"],
        "numeric": [False, False, False, True, False, True],
        "money": [False, False, False, False, False, True],
        "rows": rows,
        "total": sum(r[5] for r in rows),
    }


# A cell starting with one of these is run as a formula by Excel and other
# spreadsheet apps. Customer names come from the public sign-up form.
FORMULA_START = ("=", "+", "-", "@", "\t", "\r")


def _cell(value, money: bool):
    if money and isinstance(value, int):
        return round(value / 100, 2)
    if isinstance(value, str) and value.startswith(FORMULA_START):
        # A leading apostrophe makes the spreadsheet show it as plain text.
        return "'" + value
    return value


@router.get("/{kind}")
def report_table(kind: Kind, days: int = Query(default=14, ge=1, le=366),
                 db: Session = Depends(get_db), user: User = Depends(manager_only)):
    """Rows in centavos, as JSON, for the on-screen report."""
    table = build_table(db, kind, days)
    db.add(ReportLog(kind=kind, format="json", days=days, user_id=user.id))
    db.commit()
    return table


@router.get("/{kind}/export")
def export_report(kind: Kind, format: Literal["csv", "xlsx", "pdf"] = "xlsx",
                  days: int = Query(default=14, ge=1, le=366),
                  db: Session = Depends(get_db), user: User = Depends(manager_only)):
    table = build_table(db, kind, days)
    stamp = services.local_now().strftime("%Y%m%d")
    filename = f"haileys-{kind}-{stamp}.{format}"
    rows = [[_cell(v, m) for v, m in zip(row, table["money"])] for row in table["rows"]]

    if format == "csv":
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(table["head"])
        writer.writerows(rows)
        # A byte-order mark so Excel opens the peso amounts and names cleanly.
        content, media = ("﻿" + buffer.getvalue()).encode("utf-8"), "text/csv"
    elif format == "xlsx":
        content, media = _xlsx(table, rows), (
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    else:
        content, media = _pdf(table, rows), "application/pdf"

    db.add(ReportLog(kind=kind, format=format, days=days, user_id=user.id))
    db.commit()
    return Response(content, media_type=media,
                    headers={"Content-Disposition": f'attachment; filename="{filename}"'})


def _xlsx(table: dict, rows: list[list]) -> bytes:
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill
    from openpyxl.utils import get_column_letter

    book = Workbook()
    sheet = book.active
    sheet.title = table["title"][:31]
    sheet.append(table["head"])
    for cell in sheet[1]:
        cell.font = Font(bold=True, color="FFFCF7")
        cell.fill = PatternFill("solid", fgColor="1B1512")
    for row in rows:
        sheet.append(row)
    for index, money in enumerate(table["money"], start=1):
        letter = get_column_letter(index)
        if money:
            for cell in sheet[letter][1:]:
                cell.number_format = '"₱"#,##0.00'
        width = max(len(str(c.value or "")) for c in sheet[letter]) + 3
        sheet.column_dimensions[letter].width = min(width, 40)
    if table["total"] is not None:
        sheet.append([])
        sheet.append(["Total", *[""] * (len(table["head"]) - 2), table["total"] / 100])
        last = sheet.cell(row=sheet.max_row, column=len(table["head"]))
        last.number_format = '"₱"#,##0.00'
        last.font = Font(bold=True)
    sheet.freeze_panes = "A2"
    out = io.BytesIO()
    book.save(out)
    return out.getvalue()


def _pdf(table: dict, rows: list[list]) -> bytes:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4, landscape
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    def fmt(value, money):
        # Base PDF fonts have no peso sign, so amounts are prefixed PHP.
        if money and isinstance(value, (int, float)):
            return f"PHP {value:,.2f}"
        return str(value)

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4), leftMargin=15 * mm,
                            rightMargin=15 * mm, topMargin=15 * mm, bottomMargin=15 * mm,
                            title=table["title"])
    styles = getSampleStyleSheet()
    body = [[fmt(v, m) for v, m in zip(row, table["money"])] for row in rows]
    data = [table["head"], *body]
    if table["total"] is not None:
        data.append(["Total", *[""] * (len(table["head"]) - 2), fmt(table["total"] / 100, True)])

    grid = Table(data, repeatRows=1)
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1B1512")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#FFFCF7")),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F4EFE6")]),
        ("LINEBELOW", (0, 0), (-1, -1), 0.25, colors.HexColor("#D9D0C0")),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]
    for index, numeric in enumerate(table["numeric"]):
        if numeric:
            style.append(("ALIGN", (index, 0), (index, -1), "RIGHT"))
    if table["total"] is not None:
        style.append(("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"))
    grid.setStyle(TableStyle(style))

    generated = services.local_now().strftime("%B %d, %Y %I:%M %p")
    doc.build([
        Paragraph("Hailey's Taste Bakery", styles["Title"]),
        Paragraph(f"{table['title']}. Generated {generated}.", styles["Normal"]),
        Spacer(1, 6 * mm),
        grid,
    ])
    return buffer.getvalue()


@router.get("/notifications/recent")
def recent_notifications(limit: int = Query(default=30, ge=1, le=200),
                         db: Session = Depends(get_db), _: User = Depends(manager_only)):
    """Outbound email and SMS, including ones only logged because no provider is set."""
    rows = db.scalars(select(Notification).order_by(Notification.id.desc()).limit(limit)).all()
    return [{"id": n.id, "channel": n.channel, "recipient": n.recipient, "subject": n.subject,
             "body": n.body, "status": n.status, "createdAt": n.created_at.replace(tzinfo=timezone.utc).isoformat()}
            for n in rows]
