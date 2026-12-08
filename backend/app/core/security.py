"""
Password hashing (bcrypt) and JWT tokens.

WHY BCRYPT and not SHA-256?
SHA-256 is designed to be FAST - a GPU can compute billions per second, which
helps attackers brute-force a stolen database. bcrypt is deliberately SLOW
(the "cost factor" makes each hash take ~0.1-0.3 s) and adds a random SALT to
every hash, so identical passwords get different hashes and precomputed
"rainbow tables" are useless.

WHAT IS A JWT?
A JSON Web Token is a signed string: header.payload.signature
The payload holds claims like {"sub": "5", "role": "admin", "exp": ...}.
The server signs it with a secret key; if anyone changes the payload, the
signature no longer matches, so the server can trust it without a DB lookup.
"""
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import get_settings

# passlib handles salting and the cost factor for us
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    """Compare a login attempt with the stored hash (constant-time inside passlib)."""
    return pwd_context.verify(password, hashed)


def create_access_token(user_id: int, role: str) -> str:
    settings = get_settings()
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {"sub": str(user_id), "role": role, "exp": expire}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict | None:
    """Return the payload if the token is valid and not expired, otherwise None."""
    settings = get_settings()
    try:
        return jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
    except JWTError:
        return None
