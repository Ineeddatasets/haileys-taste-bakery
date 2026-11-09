from sqlalchemy import select

from app.models import Notification, Product, Sale, StockMovement

from datetime import timedelta

from .conftest import TEN_AM, order_body


def stock_of(db, product_id):
    db.expire_all()
    return db.get(Product, product_id).stock


# Auth -----------------------------------------------------------------------


def test_health(client):
    assert client.get("/health").json() == {"status": "ok", "database": "sqlite"}


def test_login_returns_token_and_role(client):
    response = client.post("/auth/login",
                           json={"email": "Rico@HaileysTaste.ph", "password": "haileys2026"})
    assert response.status_code == 200
    assert response.json()["user"]["role"] == "cashier"


def test_wrong_password_is_rejected(client):
    response = client.post("/auth/login",
                           json={"email": "rico@haileystaste.ph", "password": "nope-nope"})
    assert response.status_code == 401


def test_suspended_staff_cannot_sign_in(client):
    response = client.post("/auth/login",
                           json={"email": "nico@haileystaste.ph", "password": "haileys2026"})
    assert response.status_code == 403


def test_register_always_creates_a_customer(client):
    response = client.post("/auth/register", json={
        "name": "Dita Villanueva", "email": "dita@example.com",
        "password": "croissant88", "role": "manager",
    })
    assert response.status_code == 201
    assert response.json()["user"]["role"] == "customer"
    again = client.post("/auth/register", json={
        "name": "Dita", "email": "DITA@example.com", "password": "croissant88"})
    assert again.status_code == 409


def test_me_requires_a_valid_token(client, customer):
    assert client.get("/auth/me").status_code == 401
    assert client.get("/auth/me", headers={"Authorization": "Bearer junk"}).status_code == 401
    assert client.get("/auth/me", headers=customer).json()["name"] == "Elena Roxas"


# Products -------------------------------------------------------------------


def test_menu_filters_and_details(client):
    everything = client.get("/products").json()
    assert len(everything) == 18
    assert everything[0]["featured"] is True
    cakes = client.get("/products", params={"category": "cake"}).json()
    assert {p["category"] for p in cakes} == {"cake"}
    found = client.get("/products", params={"q": "sourdough"}).json()
    assert [p["slug"] for p in found] == ["country-sourdough"]
    detail = client.get("/products/ube-crown-cake").json()
    assert detail["bakeTime"] == "8:00 AM"
    assert detail["sizes"][1] == {"id": "eight", "label": "8 inch", "delta": 42000, "units": 1}
    assert client.get("/products/nope").status_code == 404


def test_only_managers_edit_products(client, staff, manager):
    patch = {"price": 9900}
    assert client.patch("/products/1", json=patch, headers=staff).status_code == 403
    response = client.patch("/products/1", json=patch, headers=manager)
    assert response.json()["price"] == 9900


# Orders ---------------------------------------------------------------------


def test_manager_catalogue_includes_products_off_the_menu(client, staff, manager, customer):
    assert client.get("/products/manage", headers=staff).status_code == 403
    first = client.get("/products").json()[0]
    hidden = client.patch(f"/products/{first['id']}", json={"active": False, "price": 13000},
                          headers=manager)
    assert hidden.json()["active"] is False and hidden.json()["price"] == 13000
    assert first["id"] not in [p["id"] for p in client.get("/products").json()]
    managed = {p["id"]: p for p in client.get("/products/manage", headers=manager).json()}
    assert managed[first["id"]]["active"] is False
    assert {"par", "unit", "stock"} <= managed[first["id"]].keys()
    refused = client.post("/orders", json=order_body(items=[
        {"productId": first["id"], "sizeId": first["sizes"][0]["id"], "qty": 1}]), headers=customer)
    assert refused.status_code == 422


def test_cashier_sees_recent_sales_and_staff_see_ingredients(client, cashier, staff):
    first = client.get("/products").json()[0]
    client.post("/sales", json={"items": [{"productId": first["id"], "qty": 1}],
                                "method": "card"}, headers=cashier)
    recent = client.get("/sales", params={"limit": 5}, headers=cashier).json()
    assert recent[0]["cashier"] == "Rico Delgado"
    ingredients = client.get("/inventory/ingredients", headers=staff).json()
    assert ingredients and {"onHand", "par", "status"} <= ingredients[0].keys()


def test_prices_come_from_the_database(client, db, customer):
    body = order_body(items=[{"productId": 1, "sizeId": "box4", "qty": 1, "unitPrice": 1}])
    order = client.post("/orders", json=body, headers=customer).json()
    assert order["subtotal"] == 9500 + 28000
    assert order["items"][0]["unitPrice"] == 37500
    # A box of 4 takes four croissants off the shelf.
    assert stock_of(db, 1) == 42 - 4


def test_order_cannot_exceed_stock_counting_box_sizes(client, db, customer):
    too_many = order_body(items=[{"productId": 1, "sizeId": "box4", "qty": 11}])
    response = client.post("/orders", json=too_many, headers=customer)
    assert response.status_code == 409
    assert "Only 42" in response.json()["detail"]
    assert stock_of(db, 1) == 42


def test_orders_arrive_without_a_time(client, customer, db):
    order = client.post("/orders", json=order_body(), headers=customer).json()
    assert order["slot"] is None and order["slotDate"] is None and order["slotTime"] is None
    note = db.scalar(select(Notification).where(Notification.channel == "email"))
    assert "set your pickup time shortly" in note.body


def test_staff_schedule_an_order_and_the_customer_is_told(client, customer, staff, db):
    ref = client.post("/orders", json=order_body(), headers=customer).json()["id"]
    tomorrow = (TEN_AM.date() + timedelta(days=1)).isoformat()
    path = f"/orders/{ref}/schedule"
    set_ = client.patch(path, json={"date": tomorrow, "time": "09:30"}, headers=staff).json()
    assert set_["slot"] == "Tomorrow, 9:30 AM"
    assert (set_["slotDate"], set_["slotTime"]) == (tomorrow, "09:30")
    # The customer's own view shows it too.
    assert client.get("/orders/" + ref, headers=customer).json()["slot"] == "Tomorrow, 9:30 AM"
    moved = client.patch(path, json={"date": tomorrow, "time": "14:00"}, headers=staff).json()
    assert moved["slot"] == "Tomorrow, 2:00 PM"
    db.expire_all()
    emails = [n.body for n in db.scalars(select(Notification).where(
        Notification.channel == "email", Notification.subject.like(f"Order {ref}: %")))]
    texts = [n.body for n in db.scalars(select(Notification).where(Notification.channel == "sms"))]
    assert "is scheduled" in emails[0] and "has moved" in emails[1]
    assert texts == [f"Hailey's: order {ref} is scheduled for Tomorrow, 9:30 AM.",
                     f"Hailey's: order {ref} has moved for Tomorrow, 2:00 PM."]


def test_schedule_rules(client, customer, staff, manager, cashier):
    ref = client.post("/orders", json=order_body(), headers=customer).json()["id"]
    path = f"/orders/{ref}/schedule"
    today = TEN_AM.date()
    at = lambda day, time: {"date": (today + timedelta(days=day)).isoformat(), "time": time}  # noqa: E731
    # Only the shop sets times.
    assert client.patch(path, json=at(1, "09:00"), headers=customer).status_code == 403
    assert client.patch(path, json=at(1, "09:00"), headers=cashier).status_code == 403
    assert client.patch(path, json=at(1, "09:00")).status_code == 401
    # Not in the past (the test clock reads 10:00 AM), not after hours, not too far ahead.
    assert client.patch(path, json=at(0, "09:00"), headers=staff).status_code == 422
    assert client.patch(path, json=at(1, "20:00"), headers=staff).status_code == 422
    assert client.patch(path, json=at(1, "5:30"), headers=staff).status_code == 422
    assert client.patch(path, json=at(45, "09:00"), headers=staff).status_code == 422
    # Later today works, and so does a manager.
    assert client.patch(path, json=at(0, "15:45"), headers=manager).json()["slot"] == "Today, 3:45 PM"
    open_order = client.get("/reports/dashboard", headers=manager).json()["openOrders"]
    assert next(o for o in open_order if o["id"] == ref)["slotTime"] == "15:45"
    # A cancelled order cannot be scheduled.
    client.patch(f"/orders/{ref}/status", json={"status": "cancelled"}, headers=staff)
    assert client.patch(path, json=at(1, "09:00"), headers=staff).status_code == 409


def test_delivery_fee_and_address_rules(client, customer):
    no_address = order_body(fulfilment="delivery")
    assert client.post("/orders", json=no_address, headers=customer).status_code == 422
    small = client.post("/orders", json=order_body(
        fulfilment="delivery", address="22 Rizal Avenue, Poblacion"), headers=customer).json()
    assert small["delivery"] == 8000 and small["total"] == small["subtotal"] + 8000
    big = client.post("/orders", json=order_body(
        fulfilment="delivery", address="22 Rizal Avenue, Poblacion",
        items=[{"productId": 4, "sizeId": "eight", "qty": 1}]), headers=customer).json()
    assert big["delivery"] == 0


def test_confirmation_email_is_recorded(client, db, customer):
    order = client.post("/orders", json=order_body(), headers=customer).json()
    note = db.scalar(select(Notification).where(Notification.channel == "email"))
    assert note.recipient == "elena.roxas@example.com"  # the account, not the form
    assert order["id"] in note.subject
    assert note.status == "logged"


def register(client, email):
    response = client.post("/auth/register", json={
        "name": "Other Buyer", "email": email, "password": "another-pass-1"})
    return {"Authorization": "Bearer " + response.json()["accessToken"]}


def test_guests_must_sign_in_to_order(client, db):
    response = client.post("/orders", json=order_body())
    assert response.status_code == 401
    assert response.json()["detail"] == "Sign in to place an order."
    assert stock_of(db, 1) == 42


def test_orders_are_scoped_to_their_account(client, customer):
    other = register(client, "other.buyer@example.com")
    client.post("/orders", json=order_body(), headers=other)
    mine = client.post("/orders", json=order_body(), headers=customer).json()
    listed = client.get("/orders", headers=customer).json()
    assert [o["id"] for o in listed] == [mine["id"]]
    assert client.get("/orders").status_code == 401


def test_only_the_customer_and_the_shop_can_see_an_order(client, customer, staff):
    order = client.post("/orders", json=order_body(), headers=customer).json()
    path = "/orders/" + order["id"].lower()
    tracked = client.get(path, headers=customer).json()
    assert tracked["stages"][tracked["stageIndex"]]["id"] == "received"
    assert [s["id"] for s in tracked["stages"]] == ["received", "baking", "ready", "complete"]
    assert client.get(path, headers=staff).status_code == 200
    # The order holds a name, phone and address, so a guessed reference shows nothing.
    assert client.get(path).status_code == 401
    other = client.post("/auth/register", json={
        "name": "Nosy", "email": "nosy@example.com", "password": "nosy-pass-1"}).json()
    nosy = {"Authorization": "Bearer " + other["accessToken"]}
    assert client.get(path, headers=nosy).status_code == 404
    assert client.get("/orders/HTB-000000", headers=customer).status_code == 404


def test_staff_accounts_cannot_check_out(client, cashier):
    assert client.post("/orders", json=order_body(), headers=cashier).status_code == 403


def test_prep_queue_is_for_staff(client, customer, staff):
    client.post("/orders", json=order_body(), headers=customer)
    assert client.get("/orders/queue").status_code == 401
    assert client.get("/orders/queue", headers=customer).status_code == 403
    assert len(client.get("/orders/queue", headers=staff).json()) == 1


def test_status_moves_one_step_and_completion_books_a_sale(client, staff, db, customer):
    ref = client.post("/orders", json=order_body(), headers=customer).json()["id"]
    path = f"/orders/{ref}/status"
    assert client.patch(path, json={"status": "ready"}, headers=staff).status_code == 409
    for step in ("baking", "ready"):
        assert client.patch(path, json={"status": step}, headers=staff).status_code == 200
    # Pickup orders have no delivery step.
    assert client.patch(path, json={"status": "transit"}, headers=staff).status_code == 422
    done = client.patch(path, json={"status": "complete"}, headers=staff).json()
    assert done["status"] == "complete"
    assert db.scalar(select(Sale).where(Sale.channel == "online")).total == done["total"]
    # Undo from the queue removes that sale again.
    client.patch(path, json={"status": "ready"}, headers=staff)
    db.expire_all()
    assert db.scalar(select(Sale).where(Sale.channel == "online")) is None


def test_ready_sends_a_text(client, staff, db, customer):
    ref = client.post("/orders", json=order_body(), headers=customer).json()["id"]
    for step in ("baking", "ready"):
        client.patch(f"/orders/{ref}/status", json={"status": step}, headers=staff)
    sms = db.scalar(select(Notification).where(Notification.channel == "sms"))
    assert sms.recipient == "09171234567" and ref in sms.body


def test_cancelling_returns_stock(client, staff, db, customer):
    ref = client.post("/orders", json=order_body(), headers=customer).json()["id"]
    assert stock_of(db, 1) == 40
    client.patch(f"/orders/{ref}/status", json={"status": "cancelled"}, headers=staff)
    assert stock_of(db, 1) == 42
    assert client.patch(f"/orders/{ref}/status", json={"status": "baking"},
                        headers=staff).status_code == 409


def test_customer_can_cancel_only_their_own_unbaked_order(client, customer, staff):
    other = register(client, "other.buyer@example.com")
    their_ref = client.post("/orders", json=order_body(), headers=other).json()["id"]
    assert client.post(f"/orders/{their_ref}/cancel", headers=customer).status_code == 404
    mine = client.post("/orders", json=order_body(), headers=customer).json()["id"]
    client.patch(f"/orders/{mine}/status", json={"status": "baking"}, headers=staff)
    assert client.post(f"/orders/{mine}/cancel", headers=customer).status_code == 409


# Point of sale --------------------------------------------------------------


def test_counter_sale_splits_vat_and_gives_change(client, cashier, db):
    sale = client.post("/sales", headers=cashier, json={
        "items": [{"productId": 1, "qty": 2}, {"productId": 4, "qty": 1}],
        "discountPct": 10, "method": "cash", "tendered": 100000,
    }).json()
    # 2 croissants at 95 plus one 920 cake, less 10%.
    assert sale["gross"] == 111000
    assert sale["discount"] == 11100 and sale["total"] == 99900
    assert sale["net"] + sale["vat"] == sale["total"]
    assert sale["net"] == round(99900 / 1.12)
    assert sale["change"] == 100
    assert sale["cashier"] == "Rico Delgado"
    assert stock_of(db, 1) == 40
    moves = db.scalars(select(StockMovement).where(StockMovement.reason == "sale")).all()
    assert len(moves) == 2


def test_short_cash_and_wrong_role_are_refused(client, cashier, customer, staff):
    body = {"items": [{"productId": 4, "qty": 1}], "method": "cash", "tendered": 500}
    assert client.post("/sales", json=body, headers=cashier).status_code == 422
    assert client.post("/sales", json=body, headers=customer).status_code == 403
    assert client.post("/sales", json=body, headers=staff).status_code == 403


def test_card_sale_tenders_the_exact_total(client, cashier):
    sale = client.post("/sales", headers=cashier, json={
        "items": [{"productId": 2, "qty": 1}], "method": "gcash"}).json()
    assert sale["tendered"] == sale["total"] and sale["change"] == 0


# Inventory ------------------------------------------------------------------


def test_inventory_adjust_restock_and_floor(client, staff, db):
    rows = client.get("/inventory", headers=staff).json()
    ube = next(r for r in rows if r["slug"] == "ube-crown-cake")
    assert (ube["onHand"], ube["par"]) == (6, 10)
    down = client.post(f"/inventory/{ube['id']}/adjust", json={"change": -1}, headers=staff).json()
    assert down["onHand"] == 5 and down["status"] == "low"
    assert client.post(f"/inventory/{ube['id']}/adjust", json={"change": -50},
                       headers=staff).status_code == 409
    full = client.post(f"/inventory/{ube['id']}/restock", headers=staff).json()
    assert full["onHand"] == 10 and full["status"] == "good"


def test_low_stock_alert_fires_once_on_crossing(client, staff, db):
    # Croissants: 42 of 45. The alert fires when stock first reaches the low band.
    client.put("/inventory/1", json={"onHand": 23}, headers=staff)
    client.post("/inventory/1/adjust", json={"change": -1}, headers=staff)
    client.post("/inventory/1/adjust", json={"change": -1}, headers=staff)
    alerts = db.scalars(select(Notification).where(Notification.subject.like("Low stock%"))).all()
    assert len(alerts) == 1


def test_inventory_is_staff_only(client, cashier):
    assert client.get("/inventory", headers=cashier).status_code == 403


# Reports --------------------------------------------------------------------


def test_dashboard_reflects_todays_sales(client, cashier, manager):
    client.post("/sales", headers=cashier, json={
        "items": [{"productId": 1, "qty": 3}], "method": "card"})
    board = client.get("/reports/dashboard", headers=manager).json()
    assert board["kpis"]["revenue"]["value"] == 28500
    assert board["kpis"]["transactions"]["value"] == 1
    assert len(board["salesByDay"]) == 14
    assert board["salesByDay"][-1]["split"]["pastry"] == 28500
    assert board["topProducts"][0]["name"] == "Dawn Croissant"


def test_exports_produce_real_files(client, manager):
    csv = client.get("/reports/sales/export", params={"format": "csv"}, headers=manager)
    assert csv.headers["content-type"].startswith("text/csv")
    assert "Date,Bread" in csv.content.decode("utf-8-sig")
    xlsx = client.get("/reports/products/export", params={"format": "xlsx"}, headers=manager)
    assert xlsx.content[:2] == b"PK"
    assert 'filename="haileys-products-' in xlsx.headers["content-disposition"]
    pdf = client.get("/reports/inventory/export", params={"format": "pdf"}, headers=manager)
    assert pdf.content[:5] == b"%PDF-"


def test_reports_are_manager_only(client, staff):
    assert client.get("/reports/dashboard", headers=staff).status_code == 403
    assert client.get("/reports/sales/export", headers=staff).status_code == 403


# Employees ------------------------------------------------------------------


def test_manager_hires_and_suspends(client, manager):
    hired = client.post("/employees", headers=manager, json={
        "name": "Dita Villanueva", "email": "dita@haileystaste.ph", "role": "cashier",
        "shift": "Close", "password": "counter123"}).json()
    assert hired["role"] == "cashier" and hired["active"] is True
    login = client.post("/auth/login", json={"email": "dita@haileystaste.ph", "password": "counter123"})
    assert login.status_code == 200
    client.patch(f"/employees/{hired['id']}", json={"active": False}, headers=manager)
    login = client.post("/auth/login", json={"email": "dita@haileystaste.ph", "password": "counter123"})
    assert login.status_code == 403


def test_suspension_takes_effect_on_open_sessions(client, manager, cashier):
    rico = next(e for e in client.get("/employees", headers=manager).json()
                if e["email"] == "rico@haileystaste.ph")
    client.patch(f"/employees/{rico['id']}", json={"active": False}, headers=manager)
    assert client.get("/sales", headers=cashier).status_code == 401


def test_manager_cannot_lock_themselves_out(client, manager):
    me = client.get("/auth/me", headers=manager).json()
    assert client.patch(f"/employees/{me['id']}", json={"active": False},
                        headers=manager).status_code == 409
    assert client.patch(f"/employees/{me['id']}", json={"role": "staff"},
                        headers=manager).status_code == 409


def test_cors_allows_the_vite_dev_server(client):
    response = client.options("/products", headers={
        "Origin": "http://localhost:5178", "Access-Control-Request-Method": "GET"})
    assert response.headers["access-control-allow-origin"] == "http://localhost:5178"
