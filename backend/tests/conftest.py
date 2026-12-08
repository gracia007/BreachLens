"""
Shared test setup.

- Points the app at a throw-away SQLite database BEFORE the app is imported.
- Gives each test a fresh database and a TestClient.
- Turns the rate limiter off by default (tests send many requests quickly);
  the rate-limit test switches it back on.
"""
import os
import tempfile

# Must happen before `app` is imported, because settings are read at import time
_tmp_dir = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_dir}/test.db"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-not-for-production"
os.environ["LLM_PROVIDER"] = "offline"
os.environ["ADMIN_EMAIL"] = ""
os.environ["ADMIN_PASSWORD"] = ""

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.core.limiter import limiter  # noqa: E402
from app.core.security import create_access_token, hash_password  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import User  # noqa: E402


@pytest.fixture(autouse=True)
def fresh_db():
    """Empty database for every test."""
    import app.models  # noqa: F401
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    limiter.enabled = False
    limiter.reset()
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def _make_user(email: str, role: str) -> str:
    """Create a user directly in the DB and return a valid JWT for them."""
    with SessionLocal() as db:
        user = User(email=email, hashed_password=hash_password("Str0ng-Test-Pass!"), role=role)
        db.add(user)
        db.commit()
        db.refresh(user)
        return create_access_token(user.id, user.role)


@pytest.fixture
def user_headers():
    return {"Authorization": f"Bearer {_make_user('user@example.com', 'user')}"}


@pytest.fixture
def admin_headers():
    return {"Authorization": f"Bearer {_make_user('admin@example.com', 'admin')}"}
