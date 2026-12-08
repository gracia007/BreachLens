"""
Password strength analysis.

Three ideas live here:
1. zxcvbn score (0-4)  : a smart estimator from Dropbox that knows about
   dictionary words, keyboard patterns, dates, leetspeak, etc.
2. Entropy (bits)      : a simple maths measure of "how many possible passwords
   look like this one". Formula: entropy = length x log2(pool size).
3. Weaknesses          : a human-readable list of problems we found.

IMPORTANT: none of these functions store or log the password. They take it in,
compute numbers and labels, and return ONLY those.
"""
import math
import re
import string

from zxcvbn import zxcvbn

from app.services.leetspeak import unleet_variants, uses_leetspeak
from app.services.wordlists import common_passwords

# Common keyboard walks attackers always try
KEYBOARD_PATTERNS = [
    "qwerty", "qwertz", "azerty", "asdf", "zxcv", "qazwsx", "1qaz", "zaq1",
    "wasd", "poiuy", "lkjh", "mnbv", "!qaz", "1q2w3e", "q1w2e3",
]

# Upper limit we accept (also enforced by the Pydantic schema). zxcvbn gets slow
# on very long inputs, and nobody needs a password longer than this.
MAX_PASSWORD_LENGTH = 128

SCORE_LABELS = ["Very weak", "Weak", "Fair", "Strong", "Very strong"]


# ---------------------------------------------------------------------------
# Character pool & entropy
# ---------------------------------------------------------------------------
def character_pool_size(password: str) -> int:
    """
    How many different characters an attacker must try for EACH position.

    lowercase a-z = 26, uppercase A-Z = 26, digits 0-9 = 10,
    symbols (!@#... and space) = 33, anything else (emoji, accents) = 100.
    """
    pool = 0
    if any(c in string.ascii_lowercase for c in password):
        pool += 26
    if any(c in string.ascii_uppercase for c in password):
        pool += 26
    if any(c in string.digits for c in password):
        pool += 10
    if any(c in string.punctuation or c == " " for c in password):
        pool += 33
    if any(ord(c) > 127 for c in password):
        pool += 100
    return pool


def calculate_entropy(password: str) -> float:
    """
    Shannon-style "brute-force" entropy in bits:   bits = L x log2(N)
    where L = length and N = character pool size.

    Example: "hello123" -> L=8, N=26+10=36 -> 8 x log2(36) = 41.4 bits.
    Every extra bit DOUBLES the number of guesses needed.
    """
    pool = character_pool_size(password)
    if not password or pool == 0:
        return 0.0
    return round(len(password) * math.log2(pool), 1)


# ---------------------------------------------------------------------------
# Weakness detection
# ---------------------------------------------------------------------------
def _weakness(code: str, title: str, detail: str) -> dict:
    return {"code": code, "title": title, "detail": detail}


def find_weaknesses(password: str, zx_result: dict | None = None) -> list[dict]:
    """
    Return a list of weaknesses, each {code, title, detail}.

    We combine our own simple checks with the pattern "matches" zxcvbn found.
    """
    if zx_result is None:
        zx_result = zxcvbn(password[:MAX_PASSWORD_LENGTH])

    found: dict[str, dict] = {}  # keyed by code so each weakness appears once
    lower = password.lower()

    # 1. Length
    if len(password) < 8:
        found["too_short"] = _weakness(
            "too_short", "Too short",
            f"Only {len(password)} characters. Use at least 12 (NIST minimum is 8).")
    elif len(password) < 12:
        found["short"] = _weakness(
            "short", "Could be longer",
            "Length is the #1 factor in strength. Aim for 12-16+ characters.")

    # 2. Exactly one of the world's most common passwords
    if lower in common_passwords():
        rank = common_passwords()[lower]
        found["common_password"] = _weakness(
            "common_password", "Very common password",
            f"This is #{rank} on the list of the most-used passwords. It is cracked instantly.")

    # 3. Only one type of character (e.g. all digits)
    if password.isdigit():
        found["only_digits"] = _weakness(
            "only_digits", "Only numbers", "Digits alone give just 10 options per character.")
    elif password.isalpha() and (password.islower() or password.isupper()):
        found["single_case_letters"] = _weakness(
            "single_case_letters", "Only letters of one case",
            "Mixing in more words, digits or symbols makes guessing much harder.")

    # 4. Keyboard patterns like "qwerty"
    if any(p in lower for p in KEYBOARD_PATTERNS):
        found["keyboard_pattern"] = _weakness(
            "keyboard_pattern", "Keyboard pattern",
            "Keys that sit next to each other (like 'qwerty' or 'asdf') are in every cracking list.")

    # 5. The same character 3+ times in a row ("aaa", "111")
    if re.search(r"(.)\1\1", password):
        found["repeated_chars"] = _weakness(
            "repeated_chars", "Repeated characters",
            "Runs like 'aaa' or '111' add length but almost no strength.")

    # 6. A year between 1900 and 2099
    if re.search(r"(19|20)\d{2}", password):
        found["contains_year"] = _weakness(
            "contains_year", "Contains a year",
            "Years (birth year, current year) are one of the first things attackers append.")

    # 7. Leetspeak hiding a common word, e.g. "P@ssw0rd"
    if uses_leetspeak(password):
        for variant in unleet_variants(password):
            stripped = re.sub(r"[^a-z]", "", variant)
            if variant in common_passwords() or stripped in common_passwords():
                found["leetspeak"] = _weakness(
                    "leetspeak", "Predictable leetspeak",
                    "Swapping letters for symbols (a->@, o->0) is the first rule cracking tools try.")
                break

    # 8. Use zxcvbn's pattern matches for anything we missed
    for match in zx_result.get("sequence", []):
        pattern = match.get("pattern")
        token_len = len(match.get("token", ""))
        if pattern == "dictionary" and token_len >= 4:
            if match.get("l33t"):
                found.setdefault("leetspeak", _weakness(
                    "leetspeak", "Predictable leetspeak",
                    "Swapping letters for symbols (a->@, o->0) is the first rule cracking tools try."))
            else:
                found.setdefault("dictionary_word", _weakness(
                    "dictionary_word", "Contains a common word or name",
                    "Real words and names are tried first by dictionary attacks."))
        elif pattern == "spatial":
            found.setdefault("keyboard_pattern", _weakness(
                "keyboard_pattern", "Keyboard pattern",
                "Keys that sit next to each other are in every cracking list."))
        elif pattern == "sequence" and token_len >= 3:
            found.setdefault("sequence", _weakness(
                "sequence", "Predictable sequence",
                "Sequences like 'abc', '123' or '987' are easy to guess."))
        elif pattern == "repeat":
            found.setdefault("repeated_chars", _weakness(
                "repeated_chars", "Repeated characters",
                "Repeating characters or chunks adds almost no strength."))
        elif pattern == "date":
            found.setdefault("contains_date", _weakness(
                "contains_date", "Contains a date",
                "Dates such as birthdays or anniversaries are easy to guess for anyone who knows you."))

    return list(found.values())


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------
def analyze_strength(password: str, user_inputs: list[str] | None = None) -> dict:
    """
    Analyse one password and return ONLY derived information (no password!).

    user_inputs: optional personal words (name, city...) that zxcvbn should
    treat as easy-to-guess.
    """
    pw = password[:MAX_PASSWORD_LENGTH]
    zx = zxcvbn(pw, user_inputs=user_inputs or [])

    # zxcvbn's guesses -> bits: log2(guesses) = log10(guesses) x log2(10)
    zxcvbn_bits = round(float(zx["guesses_log10"]) * math.log2(10), 1)

    return {
        "length": len(pw),
        "score": int(zx["score"]),
        "score_label": SCORE_LABELS[int(zx["score"])],
        "guesses_log10": round(float(zx["guesses_log10"]), 2),
        "entropy_bits": calculate_entropy(pw),
        "zxcvbn_entropy_bits": zxcvbn_bits,
        "pool_size": character_pool_size(pw),
        "weaknesses": find_weaknesses(pw, zx),
        "feedback": {
            "warning": zx["feedback"].get("warning") or "",
            "suggestions": list(zx["feedback"].get("suggestions") or []),
        },
        # Kept internally so other services can reuse it (removed before the API responds)
        "_guesses": float(zx["guesses"]),
    }
