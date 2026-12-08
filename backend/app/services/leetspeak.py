"""
Leetspeak helpers.

"Leetspeak" replaces letters with look-alike symbols: P@ssw0rd = Password.
People think this makes a password strong, but cracking tools try these
substitutions automatically, so they add almost no security.

To detect hidden words we "un-leet" the password back into plain letters.
The digit "1" can mean either "i" or "l", so we return both versions.
"""

# Symbol -> letter it usually stands for
LEET_MAP = {
    "@": "a", "4": "a",
    "8": "b",
    "(": "c",
    "3": "e",
    "6": "g", "9": "g",
    "!": "i", "|": "i",
    "0": "o",
    "$": "s", "5": "s",
    "7": "t", "+": "t",
    "2": "z",
}


def unleet_variants(text: str) -> list[str]:
    """
    Return lowercase "un-leeted" versions of `text`.

    Example: "P@ssw0rd1" -> ["passwordi", "passwordl"]
    """
    base = "".join(LEET_MAP.get(ch, ch) for ch in text.lower())
    return [base.replace("1", "i"), base.replace("1", "l")]


def uses_leetspeak(text: str) -> bool:
    """True if the text contains at least one leet symbol mixed in with letters."""
    has_letter = any(ch.isalpha() for ch in text)
    has_leet = any(ch in LEET_MAP or ch == "1" for ch in text)
    return has_letter and has_leet
