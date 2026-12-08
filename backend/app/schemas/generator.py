from pydantic import BaseModel, Field, field_validator


class GenerateRequest(BaseModel):
    # e.g. ["cricket", "music", "chai"] - optional, max 5 short interests
    interests: list[str] = Field(default_factory=list, max_length=5)

    @field_validator("interests")
    @classmethod
    def clean_interests(cls, values: list[str]) -> list[str]:
        cleaned = []
        for v in values:
            v = v.strip()
            if len(v) > 30:
                raise ValueError("Each interest must be at most 30 characters")
            if v:
                cleaned.append(v)
        return cleaned


class Passphrase(BaseModel):
    passphrase: str
    score: int
    entropy_bits: float
    crack_time_display: str


class GenerateResponse(BaseModel):
    passphrases: list[Passphrase]
    source: str  # "gemini", "groq" or "offline"
