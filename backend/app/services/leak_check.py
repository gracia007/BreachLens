"""
Personal information leak check.

Targeted attackers (for example someone who knows you, or who has read your
social media) build a custom wordlist from your name, birth year, pet, city and
favourite team, then combine these with numbers and symbols. Tools like CUPP do
this automatically.

This service checks whether the password contains any of the details the user
typed in. It returns only the NAMES of the fields that matched (for example
"pet_name") - never the values - and nothing is stored anywhere.
"""
from app.services.leetspeak import unleet_variants

# Field name -> friendly label shown in the UI
FIELD_LABELS = {
    "first_name": "First name",
    "birth_year": "Birth year",
    "pet_name": "Pet name",
    "city": "City",
    "favourite_team": "Favourite team",
}

# Very short values ("Al", "LA") would match by accident, so we ignore them
MIN_VALUE_LENGTH = 3


def _normalize(value: str) -> str:
    """Lowercase and drop spaces: 'Real Madrid' -> 'realmadrid'."""
    return "".join(value.lower().split())


def check_personal_info(password: str, personal_info: dict[str, str | None] | None) -> dict:
    """
    Return {"checked": [...field names...], "matches": [{field, label}], "leaked": bool}.

    Matching is case-insensitive and also catches leetspeak: we "un-leet" the
    PASSWORD before searching. Example: "BrUn0#99" -> "bruno#99", which
    contains the pet name "bruno".
    """
    personal_info = personal_info or {}
    pw_lower = password.lower()
    # Versions of the password to search in: plain lowercase + un-leeted versions
    haystacks = [pw_lower, *unleet_variants(password)]

    checked: list[str] = []
    matches: list[dict] = []
    for field, label in FIELD_LABELS.items():
        raw = personal_info.get(field)
        if not raw:
            continue
        value = _normalize(str(raw))
        if len(value) < MIN_VALUE_LENGTH:
            continue
        checked.append(field)
        if any(value in h for h in haystacks):
            matches.append({"field": field, "label": label})

    return {"checked": checked, "matches": matches, "leaked": bool(matches)}


def personal_values(personal_info: dict[str, str | None] | None) -> list[str]:
    """The non-empty personal values, used as extra hints for zxcvbn."""
    if not personal_info:
        return []
    return [str(v) for v in personal_info.values() if v]
