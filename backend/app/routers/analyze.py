"""
POST /api/analyze - the heart of BreachLens.

Flow:  request JSON -> Pydantic validation -> services (strength, ML, attacks,
       leak check, NIST) -> combined response (NO password inside) -> optional
       history row (numbers only).
"""
from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_optional_user
from app.core.limiter import limiter
from app.models.history import AnalysisHistory
from app.models.user import User
from app.schemas.analyze import AnalyzeRequest, AnalyzeResponse
from app.services.attacks import simulate_attacks
from app.services.leak_check import check_personal_info, personal_values
from app.services.ml_model import predict_strength
from app.services.nist import grade_nist
from app.services.strength import analyze_strength

router = APIRouter(prefix="/api", tags=["analyze"])


def run_full_analysis(body: AnalyzeRequest) -> dict:
    """Call every service and merge the results. Kept separate so tests can call it directly."""
    password = body.password
    personal = body.personal_info.model_dump() if body.personal_info else {}
    personal_words = personal_values(personal)

    strength = analyze_strength(password, user_inputs=personal_words)
    zxcvbn_guesses = strength.pop("_guesses")  # internal value, not sent to the client
    attacks = simulate_attacks(password, zxcvbn_guesses, body.breached)

    # If the rule-based attack works, tell the user why (e.g. "Rahul@123")
    hybrid = next(a for a in attacks["attacks"] if a["id"] == "hybrid")
    codes = {w["code"] for w in strength["weaknesses"]}
    if hybrid["crackable"] and not codes & {"common_password", "leetspeak"}:
        strength["weaknesses"].append({
            "code": "word_plus_affix",
            "title": "Word + predictable additions",
            "detail": "A dictionary word or name with numbers/symbols stuck on (like 'Rahul@123') "
                      "is exactly what rule-based cracking tools generate.",
        })

    return {
        **strength,
        "ml": predict_strength(password),
        "attacks": attacks,
        "personal_info": check_personal_info(password, personal),
        "nist": grade_nist(password, personal_words, body.breached),
    }


@router.post("/analyze", response_model=AnalyzeResponse)
@limiter.limit("120/minute")  # higher than default: the UI analyses live as you type
def analyze(
    request: Request,  # needed by the rate limiter
    body: AnalyzeRequest,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    result = run_full_analysis(body)

    # Save ONLY derived numbers to history, and only if the user asked for it
    saved = False
    if body.save_history and user is not None:
        db.add(AnalysisHistory(
            user_id=user.id,
            score=result["score"],
            length=result["length"],
            entropy_bits=result["entropy_bits"],
            ml_label=result["ml"]["label"],
            weaknesses=[w["code"] for w in result["weaknesses"]],
        ))
        db.commit()
        saved = True

    return {**result, "saved_to_history": saved}
