"""
Pydantic schemas for the /api/analyze endpoint.

Schemas describe the exact shape of the JSON going in and out. Pydantic checks
every request automatically: wrong types or too-long strings are rejected with
a 422 error BEFORE our code ever runs. That's our input validation.
"""
from pydantic import BaseModel, Field


class PersonalInfo(BaseModel):
    """Optional personal details for the targeted-attack check. NEVER stored."""
    first_name: str | None = Field(default=None, max_length=64)
    birth_year: str | None = Field(default=None, max_length=4, pattern=r"^\d{0,4}$")
    pet_name: str | None = Field(default=None, max_length=64)
    city: str | None = Field(default=None, max_length=64)
    favourite_team: str | None = Field(default=None, max_length=64)


class AnalyzeRequest(BaseModel):
    password: str = Field(min_length=1, max_length=128)
    personal_info: PersonalInfo | None = None
    # Result of the browser-side HIBP check, if the user ran it (True/False/None)
    breached: bool | None = None
    # If logged in and True, save the RESULT (not the password) to history
    save_history: bool = False


class Weakness(BaseModel):
    code: str
    title: str
    detail: str


class MLPrediction(BaseModel):
    available: bool
    label: str | None
    confidence: float | None
    probabilities: dict[str, float]


class AttackResult(BaseModel):
    id: str
    name: str
    description: str
    crackable: bool
    guesses: float | None
    seconds: float | None
    time_display: str
    detail: str


class BruteForceSpeed(BaseModel):
    id: str
    name: str
    guesses_per_second: float
    description: str
    seconds: float
    time_display: str


class AttackSimulation(BaseModel):
    attacks: list[AttackResult]
    brute_force: list[BruteForceSpeed]
    keyspace_log10: float
    scenario: str
    fastest_attack: str
    overall_time_display: str


class LeakMatch(BaseModel):
    field: str
    label: str


class LeakCheckResult(BaseModel):
    checked: list[str]
    matches: list[LeakMatch]
    leaked: bool


class NistCheck(BaseModel):
    id: str
    rule: str
    passed: bool
    required: bool
    explanation: str


class NistResult(BaseModel):
    checks: list[NistCheck]
    passed: int
    total: int
    compliant: bool
    note: str


class Feedback(BaseModel):
    warning: str
    suggestions: list[str]


class AnalyzeResponse(BaseModel):
    """Everything the UI needs. Note: there is deliberately NO password field."""
    length: int
    score: int
    score_label: str
    guesses_log10: float
    entropy_bits: float
    zxcvbn_entropy_bits: float
    pool_size: int
    weaknesses: list[Weakness]
    feedback: Feedback
    ml: MLPrediction
    attacks: AttackSimulation
    personal_info: LeakCheckResult
    nist: NistResult
    saved_to_history: bool = False
