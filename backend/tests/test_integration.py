"""How the modules work together, and the safeguards a live deployment needs."""

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError
from sqlalchemy import select

from app import notifications, prestart, services
from app.config import Settings, get_settings
from app.main import app
from app.models import Customer, Ingredient, Notification, Order, User

from .conftest import order_body


class InlineExecutor:
    """Runs background deliveries straight away so a test can check them."""

    def submit(self, fn, *args):
        fn(*args)


class FakeSMTP:
    sent: list = []
    fail = False

    def __init__(self, *args, **kwargs):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def starttls(self):
        pass

    def login(self, *args):
        pass

    def send_message(self, message):
        if FakeSMTP.fail:
            raise OSError("mail server refused the connection")
        FakeSMTP.sent.append(message)


@pytest.fixture
def mail(monkeypatch):
    """An SMTP server is configured, and deliveries run inline."""
    FakeSMTP.sent, FakeSMTP.fail = [], False
    monkeypatch.setattr(get_settings(), "smtp_host", "smtp.test")
    monkeypatch.setattr(notifications.smtplib, "SMTP", FakeSMTP)
    monkeypatch.setattr(notifications, "_executor", InlineExecutor())
    return FakeSMTP


def notes(db, **where):
    db.expire_all()
    query = select(Notification)
    for key, value in where.items():
        query = query.where(getattr(Notification, key) == value)
    return db.scalars(query.order_by(Notification.id)).all()


# External services ------------------------------------------------------------


def test_order_email_is_sent_after_the_order_is_saved(client, customer, db, mail):
    order = client.post("/orders", json=order_body(), headers=customer).json()
    assert [m["Subject"] for m in mail.sent] == [f"Order {order['id']} confirmed"]
    assert notes(db, channel="email")[0].status == "sent"


def test_nothing_is_sent_for_a_change_that_rolls_back(db, mail):
    notifications.send_email(db, "someone@example.com", "Never", "Rolled back")
    db.flush()
    db.rollback()
    assert mail.sent == []
    assert notes(db) == []


def test_a_mail_outage_never_loses_the_order(client, customer, db, mail):
    mail.fail = True
    response = client.post("/orders", json=order_body(), headers=customer)
    assert response.status_code == 201
    note = notes(db, channel="email")[0]
    assert note.status == "failed" and "refused" in note.error
    assert db.scalar(select(Order).where(Order.reference == response.json()["id"]))


def test_a_message_is_only_ever_sent_once(db, mail):
    notifications.send_email(db, "once@example.com", "Once", "Only once")
    db.commit()
    note = notes(db)[0]
    notifications.deliver([note.id])  # a second worker retrying the same backlog
    assert len(mail.sent) == 1


def test_messages_are_only_logged_without_a_provider(client, customer, db):
    client.post("/orders", json=order_body(), headers=customer)
    assert notes(db, channel="email")[0].status == "logged"


# Orders, customers and notifications ----------------------------------------


def test_cancelling_emails_the_customer(client, customer, staff, db):
    mine = client.post("/orders", json=order_body(), headers=customer).json()["id"]
    client.post(f"/orders/{mine}/cancel", headers=customer)
    theirs = client.post("/orders", json=order_body(payment="counter"), headers=customer).json()["id"]
    client.patch(f"/orders/{theirs}/status", json={"status": "cancelled"}, headers=staff)
    emails = {n.subject: n.body for n in notes(db, channel="email")}
    assert "as you asked" in emails[f"Order {mine} cancelled"]
    assert "refunded" in emails[f"Order {mine} cancelled"]
    assert "by the shop" in emails[f"Order {theirs} cancelled"]
    assert "refunded" not in emails[f"Order {theirs} cancelled"]  # nothing was paid yet


def test_checkout_details_are_saved_to_the_customer_profile(client, db):
    token = client.post("/auth/register", json={
        "name": "New Buyer", "email": "new.buyer@example.com", "password": "a-good-pass"}).json()
    headers = {"Authorization": "Bearer " + token["accessToken"]}
    body = order_body(fulfilment="delivery", address="8 Luna Street, San Roque",
                      customer={"name": "New Buyer", "email": "typo@example.com",
                                "phone": "09175550000"})
    client.post("/orders", json=body, headers=headers)
    db.expire_all()
    user = db.scalar(select(User).where(User.email == "new.buyer@example.com"))
    profile = db.scalar(select(Customer).where(Customer.user_id == user.id))
    assert user.phone == "09175550000"
    assert profile.address == "8 Luna Street, San Roque"
    # Mail goes to the account's address, not the one typed at checkout.
    assert profile.email == "new.buyer@example.com"


def test_ingredients_alert_the_manager_once(client, staff, db):
    flour = db.scalar(select(Ingredient).where(Ingredient.name == "Bread flour"))
    path = f"/inventory/ingredients/{flour.id}/adjust"
    # 42 of 75 kg is still good; 37 is under half, and 30 is lower still.
    client.post(path, json={"change": -5}, headers=staff)
    client.post(path, json={"change": -7}, headers=staff)
    alerts = notes(db, subject="Low ingredient: Bread flour")
    # No MANAGER_EMAIL is set, so it goes to the active manager on the roster.
    assert [a.recipient for a in alerts] == ["hailey@haileystaste.ph"]


def test_new_hires_get_a_welcome_email(client, manager, db):
    client.post("/employees", headers=manager, json={
        "name": "Dita Reyes", "email": "dita@haileystaste.ph", "role": "cashier",
        "shift": "Close", "password": "counter2026"})
    welcome = notes(db, recipient="dita@haileystaste.ph")[0]
    assert "cashier" in welcome.body and "counter2026" not in welcome.body


def test_customers_report_lists_spend_and_exports(client, customer, manager):
    first = client.post("/orders", json=order_body(), headers=customer).json()
    report = client.get("/reports/customers", params={"days": 7}, headers=manager).json()
    row = next(r for r in report["rows"] if r[1] == "elena.roxas@example.com")
    assert row[3] == 1 and row[5] == first["total"]
    assert report["total"] == sum(r[5] for r in report["rows"])
    csv = client.get("/reports/customers/export", params={"format": "csv"}, headers=manager)
    assert csv.status_code == 200 and "elena.roxas@example.com" in csv.text


# Deployment safeguards --------------------------------------------------------


def test_sign_in_locks_out_after_repeated_failures(client):
    bad = {"email": "elena.roxas@example.com", "password": "wrong-password"}
    for _ in range(get_settings().login_attempts):
        assert client.post("/auth/login", json=bad).status_code == 401
    locked = client.post("/auth/login", json={**bad, "password": "haileys2026"})
    assert locked.status_code == 429 and "Retry-After" in locked.headers
    # Other accounts are not punished for one address being guessed at.
    other = client.post("/auth/login", json={"email": "rico@haileystaste.ph",
                                             "password": "haileys2026"})
    assert other.status_code == 200


def test_production_refuses_the_default_secret():
    with pytest.raises(ValidationError, match="JWT_SECRET"):
        Settings(environment="production")
    live = Settings(environment="production", jwt_secret="x" * 40)
    assert live.enable_docs is False and live.auto_create_tables is False
    assert Settings().enable_docs is True and Settings().auto_create_tables is True


def test_cors_origins_accept_a_plain_list(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "https://shop.example.com, https://www.shop.example.com")
    assert Settings().cors_origins == ["https://shop.example.com", "https://www.shop.example.com"]


def test_responses_carry_security_headers(client):
    headers = client.get("/health").headers
    assert headers["x-content-type-options"] == "nosniff"
    assert headers["cache-control"] == "no-store"


def test_unexpected_errors_show_no_internals(manager, monkeypatch):
    def broken(*args, **kwargs):
        raise RuntimeError("secret table layout")

    monkeypatch.setattr("app.routers.reports.day_kpis", broken)
    with TestClient(app, raise_server_exceptions=False) as quiet:
        response = quiet.get("/reports/dashboard", headers=manager)
    assert response.status_code == 500
    assert "secret" not in response.text


def test_prestart_is_safe_to_rerun_and_creates_the_first_manager(db, monkeypatch):
    assert prestart.run()[0] == "Tables are up to date."
    # A fresh install with no manager gets one from the settings.
    for user in db.scalars(select(User).where(User.role == "manager")):
        user.active = False
    db.commit()
    settings = get_settings()
    monkeypatch.setattr(settings, "initial_manager_email", "Owner@Example.com")
    monkeypatch.setattr(settings, "initial_manager_password", "owner-pass-2026")
    assert "Created manager owner@example.com." in prestart.run()
    assert prestart.create_initial_manager(db) is None  # only ever once
    db.expire_all()
    owner = db.scalar(select(User).where(User.email == "owner@example.com"))
    assert owner.role == "manager" and owner.active


def test_shop_clock_is_fixed_for_tests():
    assert services.local_now().hour == 10


def test_orders_from_before_scheduling_still_display(client, customer, db):
    """Older orders stored their time as '9:00 AM'; they must not break."""
    ref = client.post("/orders", json=order_body(), headers=customer).json()["id"]
    order = db.scalar(select(Order).where(Order.reference == ref))
    order.slot_date = services.local_now().date().isoformat()
    order.slot = "9:00 AM"
    db.commit()
    assert client.get("/orders/" + ref, headers=customer).json()["slot"] == "Today, 9:00 AM"


# Defects found in review ------------------------------------------------------


def test_the_till_only_accepts_the_discounts_it_offers(client, cashier):
    sale = {"items": [{"productId": 1, "qty": 1}], "method": "card"}
    for pct in (0, 5, 10, 20):
        assert client.post("/sales", json={**sale, "discountPct": pct},
                           headers=cashier).status_code == 201
    for pct in (15, 50, 100):
        assert client.post("/sales", json={**sale, "discountPct": pct},
                           headers=cashier).status_code == 422


def test_exports_never_contain_live_spreadsheet_formulas(client, manager):
    import io
    from openpyxl import load_workbook

    trap = '=HYPERLINK("http://evil.example","click me")'
    token = client.post("/auth/register", json={
        "name": trap, "email": "trap@example.com", "password": "trap-pass-1"}).json()
    client.post("/orders", json=order_body(customer={
        "name": trap, "email": "trap@example.com", "phone": "09170000001"}),
        headers={"Authorization": "Bearer " + token["accessToken"]})
    book = client.get("/reports/customers/export", params={"format": "xlsx"}, headers=manager)
    cells = [c for row in load_workbook(io.BytesIO(book.content)).active.iter_rows() for c in row]
    assert not any(c.data_type == "f" for c in cells)
    assert any(c.value == "'" + trap for c in cells)
    csv = client.get("/reports/customers/export", params={"format": "csv"}, headers=manager).text
    assert "'=HYPERLINK" in csv
    # Money columns stay numbers, so the sheet can still add them up.
    spent = [row[-1].value for row in load_workbook(io.BytesIO(book.content)).active.iter_rows(min_row=2)]
    assert spent and all(isinstance(v, (int, float)) for v in spent if v not in (None, ""))


def test_custom_checks_answer_422_not_500(client, staff):
    blank = client.post("/auth/register", json={
        "name": "   ", "email": "blank@example.com", "password": "password123"})
    assert blank.status_code == 422 and "Tell us what to call you" in blank.json()["detail"]
    zero = client.post("/inventory/1/adjust", json={"change": 0}, headers=staff)
    assert zero.status_code == 422 and "cannot be zero" in zero.json()["detail"]


def test_passwords_past_bcrypts_limit_are_refused(client, manager):
    too_long = "ñ" * 37  # 37 characters but 74 bytes
    response = client.post("/auth/register", json={
        "name": "Long", "email": "long@example.com", "password": too_long})
    assert response.status_code == 422 and "72 bytes" in response.json()["detail"]
    hire = client.post("/employees", headers=manager, json={
        "name": "Long", "email": "long.staff@example.com", "role": "cashier", "password": too_long})
    assert hire.status_code == 422
    ok = client.post("/auth/register", json={
        "name": "Fits", "email": "fits@example.com", "password": "ñ" * 36})  # exactly 72 bytes
    assert ok.status_code == 201


# Hosting ----------------------------------------------------------------------


def test_tidb_cloud_connects_over_verified_tls(monkeypatch):
    import certifi

    from app.database import connect_args

    tidb = ("mysql+pymysql://abc.root:secret@gateway01.ap-southeast-1.prod.aws.tidbcloud.com"
            ":4000/haileys_bakery?charset=utf8mb4")
    args = connect_args(tidb)
    assert args == {"ssl_ca": certifi.where(), "ssl_verify_cert": True,
                    "ssl_verify_identity": True}
    # Local MySQL, such as XAMPP, stays plain unless asked.
    assert connect_args("mysql+pymysql://root:@127.0.0.1:3306/haileys_bakery") == {}
    monkeypatch.setattr(get_settings(), "database_ssl", True)
    monkeypatch.setattr(get_settings(), "database_ssl_ca", "/etc/ssl/certs/ca.pem")
    assert connect_args("mysql+pymysql://u:p@db.example.com/x")["ssl_ca"] == "/etc/ssl/certs/ca.pem"
    monkeypatch.setattr(get_settings(), "database_ssl", False)
    assert connect_args(tidb) == {}


def test_the_api_address_explains_itself(client):
    response = client.get("/")
    assert response.status_code == 200 and "website" in response.json()["note"]
    assert client.head("/").status_code == 200
