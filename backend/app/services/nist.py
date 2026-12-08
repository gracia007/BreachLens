"""
NIST SP 800-63B password policy grader.

NIST (the US National Institute of Standards and Technology) publishes the
most widely used password guidelines. Key ideas of SP 800-63B:
- Length matters most: at least 8 characters (15 recommended when the password
  is the only factor, per the 2024 revision 4).
- Check new passwords against lists of common, breached and context-specific words.
- Do NOT force arbitrary composition rules ("must have 1 symbol") or periodic
  resets - they push people to predictable patterns like "Password1!".

Each check returns {id, rule, passed, required, explanation}.
"""
import re

from app.services.leetspeak import unleet_variants
from app.services.wordlists import common_passwords

# Words tied to THIS service - NIST says these must be rejected too
CONTEXT_WORDS = ["breachlens", "breach", "lens", "password", "admin", "login"]


def _check(id_: str, rule: str, passed: bool, required: bool, explanation: str) -> dict:
    return {"id": id_, "rule": rule, "passed": passed, "required": required,
            "explanation": explanation}


def _has_repetitive_or_sequential(password: str) -> bool:
    """True for runs like 'aaaa' or sequences like '1234' / 'abcd' / '4321'."""
    if re.search(r"(.)\1{3,}", password):  # same char 4+ times
        return True
    lower = password.lower()
    for i in range(len(lower) - 3):
        chunk = lower[i:i + 4]
        diffs = {ord(chunk[j + 1]) - ord(chunk[j]) for j in range(3)}
        if diffs == {1} or diffs == {-1}:
            return True
    return False


def grade_nist(password: str, personal_words: list[str] | None = None,
               breached: bool | None = None) -> dict:
    """
    Grade a password against NIST SP 800-63B.

    breached: result of the HIBP check if known (True/False). The breach check
    runs in the browser, so the backend usually receives None ("not checked").
    """
    lower = password.lower()
    variants = [lower, *unleet_variants(password)]
    common = common_passwords()
    personal = [w.lower().replace(" ", "") for w in (personal_words or []) if w and len(w) >= 3]

    checks = [
        _check("min_length", "At least 8 characters", len(password) >= 8, True,
               "NIST requires a minimum of 8 characters for user-chosen passwords."),
        _check("recommended_length", "15+ characters (recommended)", len(password) >= 15, False,
               "NIST rev. 4 recommends 15+ characters when a password is the only login factor."),
        _check("max_length_supported", "Fits within 64+ character limit", len(password) <= 128, True,
               "Services should allow at least 64 characters so people can use passphrases."),
        _check("not_common", "Not a common/compromised password",
               not any(v in common for v in variants), True,
               "Must not appear in lists of commonly used or previously breached passwords."),
        _check("no_repetition", "No repetitive or sequential characters",
               not _has_repetitive_or_sequential(password), True,
               "Patterns like 'aaaa' or '1234' should be rejected."),
        _check("no_context_words", "No service-specific words",
               not any(w in v for w in CONTEXT_WORDS for v in variants), True,
               "Words related to the service (its name, 'password', 'admin') must be rejected."),
        _check("no_personal_info", "No personal information",
               not any(p in v for p in personal for v in variants), True,
               "Names, birth years and other personal details are context-specific and guessable."),
    ]

    if breached is not None:
        checks.append(_check("not_breached", "Not found in known data breaches", not breached, True,
                             "Verified with the HaveIBeenPwned database using k-anonymity."))

    required = [c for c in checks if c["required"]]
    passed_required = sum(c["passed"] for c in required)
    return {
        "checks": checks,
        "passed": passed_required,
        "total": len(required),
        "compliant": passed_required == len(required),
        "note": "NIST does NOT require special characters or forced resets - length and "
                "avoiding known passwords matter far more.",
    }
