"""Hailey's Taste Bakery API, the PYTHON (FASTAPI) BACKEND box in the
architecture diagram.

Run from the backend folder:
    .venv\\Scripts\\python -m app.seed      (first time: tables and demo data)
    .venv\\Scripts\\uvicorn app.main:app --reload --port 8000

In production, run `python -m app.prestart` once and then start the workers.
See README.md, "Deploying".
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, OperationalError

from . import notifications
from .config import get_settings
from .database import Base, SessionLocal, engine
from .routers import auth, employees, inventory, orders, products, reports, sales

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")

settings = get_settings()


log = logging.getLogger("haileys")


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Development creates missing tables here. Production runs
    # `python -m app.prestart` once before starting the workers instead.
    if settings.auto_create_tables:
        Base.metadata.create_all(bind=engine)
    try:
        notifications.retry_backlog()
    except OperationalError as exc:
        log.error("database not reachable at startup: %s", exc.orig)
    log.info("started in %s mode on %s", settings.environment, engine.dialect.name)
    yield


app = FastAPI(
    lifespan=lifespan,
    title=settings.app_name,
    version="1.0.0",
    description="Ordering, inventory, sales, customers and reports for Hailey's Taste Bakery.",
    docs_url="/docs" if settings.enable_docs else None,
    redoc_url="/redoc" if settings.enable_docs else None,
    openapi_url="/openapi.json" if settings.enable_docs else None,
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    # Responses carry orders, receipts and tokens; never keep them in a cache.
    response.headers.setdefault("Cache-Control", "no-store")
    if settings.is_production:
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000")
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["Authorization", "Content-Type"],
    expose_headers=["Content-Disposition"],
)

for router in (auth.router, products.router, inventory.router, orders.router,
               sales.router, reports.router, employees.router):
    app.include_router(router)


@app.exception_handler(RequestValidationError)
async def readable_validation_error(_: Request, exc: RequestValidationError):
    """FastAPI's default is a list of machine-oriented errors; the frontend
    shows `detail`, so lead with a sentence a person can act on."""
    first = exc.errors()[0] if exc.errors() else {}
    field = ".".join(str(part) for part in first.get("loc", [])[1:]) or "request"
    message = first.get("msg", "Invalid request").removeprefix("Value error, ")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        # jsonable_encoder: a custom check's error carries the exception
        # object itself, which plain JSON cannot hold, and that used to turn
        # a simple "fix this field" answer into a 500.
        content={"detail": f"{message} ({field})", "errors": jsonable_encoder(exc.errors())},
    )


@app.exception_handler(IntegrityError)
async def integrity_error(_: Request, exc: IntegrityError):
    log.warning("integrity error: %s", exc.orig)
    return JSONResponse(status_code=status.HTTP_409_CONFLICT,
                        content={"detail": "That conflicts with existing data."})


@app.exception_handler(OperationalError)
async def database_down(_: Request, exc: OperationalError):
    log.error("database error: %s", exc.orig)
    return JSONResponse(status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                        content={"detail": "The bakery database is not reachable right now."})


@app.exception_handler(Exception)
async def unexpected_error(request: Request, exc: Exception):
    """Logs the full error for the operator and shows the visitor a plain
    sentence, never a stack trace or SQL."""
    log.exception("unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                        content={"detail": "Something went wrong on our side. Please try again."})


@app.api_route("/", methods=["GET", "HEAD"], tags=["meta"])
def root():
    """The API has no pages of its own. Anyone who opens its address in a
    browser is told what it is, instead of a bare "Not Found"."""
    return {
        "service": settings.app_name,
        "status": "ok",
        "note": "This is the bakery's API. The website is the separate haileys-web service.",
        "health": "/health",
    }


@app.get("/health", tags=["meta"])
def health():
    """For load balancers and container health checks: 200 only when the
    database answers, 503 otherwise."""
    with SessionLocal() as db:
        db.execute(text("SELECT 1"))
    return {"status": "ok", "database": engine.dialect.name}
