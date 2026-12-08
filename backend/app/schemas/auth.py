from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    # Account passwords: at least 8 chars (NIST minimum), at most 128
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str


class UserOut(BaseModel):
    """What we return about a user - note there is no password/hash field."""
    id: int
    email: str
    role: str
    created_at: datetime

    model_config = {"from_attributes": True}  # allow building from a SQLAlchemy object
