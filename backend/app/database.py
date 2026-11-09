"""SQLAlchemy engine and session handling."""

from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import get_settings


class Base(DeclarativeBase):
    pass


def uses_tls(url: str) -> bool:
    """Whether to connect to MySQL over TLS. DATABASE_SSL decides when set;
    otherwise hosted databases that require it (TiDB Cloud) are recognised by
    their address, and everything else, such as XAMPP, connects in plain."""
    choice = get_settings().database_ssl
    if choice is not None:
        return choice
    host = make_url(url).host or ""
    return host.endswith(".tidbcloud.com")


def connect_args(url: str) -> dict:
    """Driver options for this database URL, shared by the app and the setup
    scripts so they all connect the same way."""
    if url.startswith("sqlite"):
        return {"check_same_thread": False}
    if not uses_tls(url):
        return {}
    import certifi

    # Verify the server's certificate and name, as TiDB Cloud requires. The
    # certifi bundle works on Windows, Linux and in Docker alike.
    return {
        "ssl_ca": get_settings().database_ssl_ca or certifi.where(),
        "ssl_verify_cert": True,
        "ssl_verify_identity": True,
    }


def make_engine(url: str) -> Engine:
    if url.startswith("sqlite"):
        from sqlalchemy.pool import StaticPool

        return create_engine(url, connect_args=connect_args(url), poolclass=StaticPool)
    # pool_pre_ping replaces a connection the server has dropped. Hosted
    # databases such as TiDB Cloud close idle connections after a few
    # minutes, so connections are also renewed every five.
    return create_engine(url, connect_args=connect_args(url), pool_pre_ping=True,
                         pool_recycle=300)


engine = make_engine(get_settings().database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
