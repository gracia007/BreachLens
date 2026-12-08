"""
Authentication endpoints: register, login, current user.

Login is rate-limited much more strictly than other endpoints to slow down
password-guessing (brute force / credential stuffing) against our own users.
"""
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from zxcvbn import zxcvbn

from app.core.config import get_settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.limiter import limiter
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserOut

router = APIRouter(prefix="/api/auth", tags=["auth"])
settings = get_settings()

# A real bcrypt hash of a random string. Used to make login take the same time
# whether or not the email exists, so attackers can't discover valid emails.
_DUMMY_HASH = hash_password("timing-attack-protection-dummy")


@router.post("/register", response_model=TokenResponse, status_code=201)
@limiter.limit("10/minute")
def register(request: Request, body: RegisterRequest, db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    # Practise what we preach: reject weak account passwords (zxcvbn score < 2)
    if zxcvbn(body.password, user_inputs=[email])["score"] < 2:
        raise HTTPException(status_code=400,
                            detail="Password too weak. Try the Analyzer or Generator for a stronger one.")

    # Everyone registers as a normal "user"; admins are created via the env seed
    user = User(email=email, hashed_password=hash_password(body.password), role="user")
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenResponse(access_token=create_access_token(user.id, user.role), role=user.role)


@router.post("/login", response_model=TokenResponse)
@limiter.limit(settings.login_rate_limit)
def login(request: Request, body: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.lower()).first()
    # Always run bcrypt once, even for unknown emails (timing-attack protection)
    hashed = user.hashed_password if user else _DUMMY_HASH
    password_ok = verify_password(body.password, hashed)
    if user is None or not password_ok:
        # Same message for "no such user" and "wrong password" - don't reveal which
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="Invalid email or password")
    return TokenResponse(access_token=create_access_token(user.id, user.role), role=user.role)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user
