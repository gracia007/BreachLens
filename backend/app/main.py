"""
BreachLens API - application entry point.

Run locally:   uvicorn app.main:app --reload     (from the backend/ folder)
API docs:      http://localhost:8000/docs

This file only WIRES THINGS TOGETHER: middleware (security layers), routers
(groups of endpoints) and startup tasks. The real logic lives in services/.
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.headers import SecurityHeadersMiddleware
from app.core.limiter import limiter
from app.core.logging_redact import SafeAccessLogMiddleware, setup_logging
from app.routers import analyze, audit, auth, generator, history, model_info

settings = get_settings()
setup_logging()
logger = logging.getLogger("breachlens")


def seed_admin() -> None:
    """Create the first admin from ADMIN_EMAIL / ADMIN_PASSWORD env vars (if set and missing)."""
    if not settings.admin_email or not settings.admin_password:
        return
    from app.core.security import hash_password
    from app.models.user import User

    with SessionLocal() as db:
        if db.query(User).filter(User.email == settings.admin_email.lower()).first() is None:
            db.add(User(email=settings.admin_email.lower(),
                        hashed_password=hash_password(settings.admin_password), role="admin"))
            db.commit()
            logger.info("Seeded admin account")  # note: no email or password in the log


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Runs once when the server starts.
    # create_all() makes any missing tables (fine for a project this size;
    # a bigger app would use migrations with Alembic).
    import app.models  # noqa: F401  (registers the tables)
    Base.metadata.create_all(bind=engine)
    seed_admin()
    if settings.jwt_secret_key == "dev-only-change-me" and settings.environment == "production":
        logger.warning("JWT_SECRET_KEY is using the development default! Set it in the environment.")
    yield


app = FastAPI(
    title="BreachLens API",
    description="AI-powered password security analyzer and attack simulator.",
    version="1.0.0",
    lifespan=lifespan,
)

# --- Rate limiting ---
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# --- Middleware ---
# Note: middleware added LAST runs FIRST on the way in.
app.add_middleware(SlowAPIMiddleware)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(SafeAccessLogMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.frontend_origin.split(",")],  # ONLY our frontend
    allow_credentials=False,  # we send JWTs in a header, not cookies
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

# --- Routers ---
app.include_router(analyze.router)
app.include_router(generator.router)
app.include_router(auth.router)
app.include_router(history.router)
app.include_router(audit.router)
app.include_router(model_info.router)


@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok", "app": settings.app_name}
