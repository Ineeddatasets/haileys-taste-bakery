import os
from datetime import datetime

# Point the app at an in-memory database before anything imports it.
os.environ["DATABASE_URL"] = "sqlite://"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app import services  # noqa: E402
from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.ratelimit import login_limiter  # noqa: E402
from app.seed import DEMO_PASSWORD, seed_ingredients, seed_products, seed_users  # noqa: E402

# Today's real date, because stored timestamps use the real clock.
TEN_AM = datetime.now(services.shop_tz()).replace(hour=10, minute=0, second=0, microsecond=0)


@pytest.fixture(autouse=True)
def fresh_db(monkeypatch):
    """Every test starts from the same catalogue and accounts, at 10:00 AM."""
    monkeypatch.setattr(services, "local_now", lambda: TEN_AM)
    login_limiter.reset()
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with Session(engine) as db:
        seed_products(db)
        seed_users(db)
        seed_ingredients(db)
        db.commit()
    yield


@pytest.fixture
def db():
    with Session(engine) as session:
        yield session


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


def token_for(client: TestClient, email: str) -> dict:
    response = client.post("/auth/login", json={"email": email, "password": DEMO_PASSWORD})
    assert response.status_code == 200, response.text
    return {"Authorization": "Bearer " + response.json()["accessToken"]}


@pytest.fixture
def customer(client):
    return token_for(client, "elena.roxas@example.com")


@pytest.fixture
def cashier(client):
    return token_for(client, "rico@haileystaste.ph")


@pytest.fixture
def staff(client):
    return token_for(client, "paolo@haileystaste.ph")


@pytest.fixture
def manager(client):
    return token_for(client, "hailey@haileystaste.ph")


def order_body(**overrides) -> dict:
    body = {
        "customer": {"name": "Guest Buyer", "email": "guest@example.com", "phone": "09171234567"},
        "fulfilment": "pickup",
        "payment": "gcash",
        "items": [{"productId": 1, "sizeId": "single", "qty": 2}],
    }
    body.update(overrides)
    return body
