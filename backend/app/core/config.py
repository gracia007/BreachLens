"""
Application settings.

All configuration (and every secret) comes from ENVIRONMENT VARIABLES, never from
hard-coded values. pydantic-settings reads them for us and validates their types.
For local development you can put them in a `.env` file (which is git-ignored).
"""
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# Useful folder paths, calculated once
BACKEND_DIR = Path(__file__).resolve().parents[2]          # .../backend
PROJECT_DIR = BACKEND_DIR.parent                           # .../BreachLens
DATA_DIR = BACKEND_DIR / "app" / "data"                    # bundled wordlists


class Settings(BaseSettings):
    # Read from a .env file at the project root OR backend folder if present
    model_config = SettingsConfigDict(
        env_file=(PROJECT_DIR / ".env", BACKEND_DIR / ".env"),
        extra="ignore",
    )

    app_name: str = "BreachLens"
    environment: str = "development"  # "development" or "production"

    # --- Database ---
    # SQLite file for local dev. In production set e.g.
    # DATABASE_URL=postgresql://user:pass@host:5432/breachlens
    database_url: str = f"sqlite:///{BACKEND_DIR / 'breachlens.db'}"

    # --- JWT auth ---
    # The default is ONLY for local development. Always set a long random
    # value in production:  python -c "import secrets; print(secrets.token_urlsafe(48))"
    jwt_secret_key: str = "dev-only-change-me"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # --- First admin account (demo seed, created on startup if missing) ---
    admin_email: str | None = None
    admin_password: str | None = None

    # --- CORS: the only website allowed to call this API from a browser ---
    frontend_origin: str = "http://localhost:5173"

    # --- Rate limits (slowapi syntax) ---
    default_rate_limit: str = "60/minute"
    login_rate_limit: str = "5/minute"

    # --- LLM passphrase generator ---
    # "gemini", "groq" or "offline". If the matching key is missing we fall back to offline.
    llm_provider: str = "offline"
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-2.5-flash"
    groq_api_key: str | None = None
    groq_model: str = "llama-3.1-8b-instant"

    # --- ML model files (created by `python ml/train.py`) ---
    model_path: str = str(PROJECT_DIR / "ml" / "model.joblib")
    metrics_path: str = str(PROJECT_DIR / "ml" / "metrics.json")

    # --- HaveIBeenPwned range API (used by Company Audit on the server) ---
    hibp_range_url: str = "https://api.pwnedpasswords.com/range/"
    hibp_enabled: bool = True


@lru_cache
def get_settings() -> Settings:
    """Create the settings object once and reuse it everywhere."""
    return Settings()
