"""
FastAPI "dependencies" for authentication and role-based access control (RBAC).

A dependency is a function FastAPI runs before your endpoint. For example:
    def admin_only(user: User = Depends(require_admin)): ...
FastAPI will first run require_admin; if it raises an HTTP error, the endpoint never runs.
"""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.user import User

# Reads the "Authorization: Bearer <token>" header. auto_error=False lets us
# support endpoints where login is optional.
bearer_scheme = HTTPBearer(auto_error=False)


def get_optional_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User | None:
    """Return the logged-in user, or None if no/invalid token."""
    if creds is None:
        return None
    payload = decode_access_token(creds.credentials)
    if payload is None:
        return None
    return db.get(User, int(payload["sub"]))


def get_current_user(user: User | None = Depends(get_optional_user)) -> User:
    """Require a valid login (401 Unauthorized otherwise)."""
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    """Require the 'admin' role (403 Forbidden for normal users)."""
    if user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return user
