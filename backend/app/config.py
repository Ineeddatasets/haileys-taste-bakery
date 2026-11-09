"""Application settings, read from environment variables or backend/.env."""

from functools import lru_cache
from typing import Annotated, Literal

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

DEFAULT_SECRET = "change-me-in-production"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Hailey's Taste Bakery API"

    # "production" turns on the safety checks below and hides the API docs.
    environment: Literal["development", "production"] = "development"

    # MySQL, as the architecture diagram specifies. XAMPP's default root
    # account has no password. Tests override this with SQLite.
    database_url: str = "mysql+pymysql://root:@127.0.0.1:3306/haileys_bakery?charset=utf8mb4"

    # Encrypted connection to the database. Left unset, it is on for TiDB
    # Cloud addresses (which require it) and off otherwise. DATABASE_SSL_CA
    # points at a certificate bundle; blank uses the one shipped with Python.
    database_ssl: bool | None = None
    database_ssl_ca: str = ""

    # Development creates missing tables when the API starts. Production
    # leaves that to `python -m app.prestart`, run once before the workers,
    # so several workers never race to create the same table.
    auto_create_tables: bool | None = None

    # JWT sign-in. Production refuses to start with the default secret.
    jwt_secret: str = DEFAULT_SECRET
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 60 * 12

    # Browsers allowed to call the API directly. Behind the bundled nginx the
    # site and API share one origin, so this only matters for other setups.
    # Accepts JSON or a comma-separated list.
    cors_origins: Annotated[list[str], NoDecode] = [
        "http://localhost:5178",
        "http://127.0.0.1:5178",
    ]

    # Interactive docs at /docs. On by default in development only.
    enable_docs: bool | None = None

    # Failed sign-ins allowed per address and per network client before a
    # short lockout, which slows down password guessing.
    login_attempts: int = 5
    login_window_minutes: int = 15

    # The shop's clock. Order schedules, "today" and daily reports use it.
    timezone: str = "Asia/Manila"

    # Opening hours, 24-hour HH:MM. Staff can only schedule a pickup or
    # delivery inside them.
    opening_time: str = "06:00"
    closing_time: str = "18:00"

    # Business rules shared with the frontend.
    vat_rate: float = 0.12
    delivery_fee: int = 8000  # centavos
    free_delivery_over: int = 100000  # centavos
    low_stock_ratio: float = 0.5

    # External services. Left blank, messages are written to the log and to
    # the notifications table instead of being sent.
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_sender: str = "Hailey's Taste Bakery <orders@haileystaste.ph>"
    # Where stock alerts go. Blank sends them to every active manager.
    manager_email: str = ""

    # Semaphore is a common Philippine SMS gateway; any provider with a
    # similar form POST works.
    sms_api_url: str = ""
    sms_api_key: str = ""
    sms_sender_name: str = "HAILEYS"

    # First-run setup, used by `python -m app.prestart`.
    seed_demo: bool = False
    initial_manager_email: str = ""
    initial_manager_password: str = ""
    initial_manager_name: str = "Store Manager"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_origins(cls, value):
        if isinstance(value, str):
            text = value.strip()
            if text.startswith("["):
                import json

                return json.loads(text)
            return [part.strip() for part in text.split(",") if part.strip()]
        return value

    @model_validator(mode="after")
    def production_checks(self):
        production = self.environment == "production"
        if self.auto_create_tables is None:
            self.auto_create_tables = not production
        if self.enable_docs is None:
            self.enable_docs = not production
        if production and (self.jwt_secret == DEFAULT_SECRET or len(self.jwt_secret) < 32):
            raise ValueError(
                "JWT_SECRET must be set to a random value of at least 32 characters in "
                "production. Generate one with: python -c \"import secrets; "
                "print(secrets.token_urlsafe(48))\""
            )
        return self

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def email_configured(self) -> bool:
        return bool(self.smtp_host)

    @property
    def sms_configured(self) -> bool:
        return bool(self.sms_api_url and self.sms_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
