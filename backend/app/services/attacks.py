"""
Attack simulator.

Estimates how long a password survives different cracking strategies.
Everything is plain arithmetic:

    time (seconds) = number of guesses needed / guesses per second

The "smart" attacks (dictionary, hybrid, zxcvbn) are measured in one realistic
scenario: the attacker stole a password database where passwords were stored
with bcrypt and can test ~10,000 guesses per second. Brute force is shown at
four different attacker speeds so you can compare.

Nothing here stores or logs the password.
"""
import math
import re

from zxcvbn import zxcvbn

from app.services.leetspeak import unleet_variants, uses_leetspeak
from app.services.strength import character_pool_size
from app.services.wordlists import common_passwords, passphrase_words

# ---------------------------------------------------------------------------
# Attacker speeds (guesses per second)
# ---------------------------------------------------------------------------
ATTACKER_SPEEDS = [
    {
        "id": "online_throttled",
        "name": "Online, rate-limited",
        "guesses_per_second": 100 / 3600,  # 100 per hour
        "description": "Guessing on a real login page that locks you out or slows you down (100 guesses/hour).",
    },
    {
        "id": "online_unthrottled",
        "name": "Online, no rate limit",
        "guesses_per_second": 10,
        "description": "Guessing on a login page with no protection (10 guesses/second).",
    },
    {
        "id": "offline_slow",
        "name": "Offline, bcrypt hash",
        "guesses_per_second": 1e4,
        "description": "Stolen database, passwords stored with a SLOW hash like bcrypt (10,000/second).",
    },
    {
        "id": "offline_fast",
        "name": "Offline, MD5 on GPUs",
        "guesses_per_second": 1e10,
        "description": "Stolen database with a FAST hash like MD5, cracked on a GPU rig (10 billion/second).",
    },
]

SCENARIO_SPEED = 1e4  # bcrypt offline - used for the dictionary/hybrid/smart cards
SCENARIO_TEXT = ("Dictionary, hybrid and smart-guessing times assume an attacker stole a "
                 "database protected with bcrypt (10,000 guesses/second).")

# Largest number we return (JSON cannot represent infinity)
MAX_SECONDS = 1e300


# ---------------------------------------------------------------------------
# Human-readable time
# ---------------------------------------------------------------------------
def humanize_seconds(seconds: float | None) -> str:
    """Turn seconds into "instantly", "3 hours", "centuries", etc."""
    if seconds is None:
        return "n/a"
    if seconds < 1:
        return "instantly"
    units = [
        ("second", 1),
        ("minute", 60),
        ("hour", 3600),
        ("day", 86400),
        ("month", 86400 * 30),
        ("year", 86400 * 365),
    ]
    if seconds >= 86400 * 365 * 100:
        return "centuries"
    # Pick the biggest unit that fits at least once
    name, size = units[0]
    for unit_name, unit_size in units:
        if seconds >= unit_size:
            name, size = unit_name, unit_size
    value = int(seconds // size)
    return f"{value} {name}{'s' if value != 1 else ''}"


def _seconds(guesses: float, speed: float) -> float:
    return min(guesses / speed, MAX_SECONDS)


# ---------------------------------------------------------------------------
# 1. Dictionary attack
# ---------------------------------------------------------------------------
def dictionary_attack(password: str) -> dict:
    """
    The attacker tries the 10,000 most common passwords in order of popularity.
    If ours is rank N on the list, it is found after N guesses.
    """
    rank = common_passwords().get(password.lower())
    base = {
        "id": "dictionary",
        "name": "Dictionary attack",
        "description": "Tries a list of the most common real-world passwords, most popular first.",
    }
    if rank is None:
        return {**base, "crackable": False, "guesses": None, "seconds": None,
                "time_display": "not in list",
                "detail": "Not in the top 10,000 common passwords."}
    seconds = _seconds(rank, SCENARIO_SPEED)
    return {**base, "crackable": True, "guesses": float(rank), "seconds": seconds,
            "time_display": humanize_seconds(seconds),
            "detail": f"Found at position #{rank} of 10,000."}


# ---------------------------------------------------------------------------
# 2. Rule-based / hybrid attack
# ---------------------------------------------------------------------------
def _split_word_and_suffix(password: str) -> tuple[str, str, str]:
    """
    Split "2024Rahul@123" into prefix="2024", word="Rahul", suffix="@123".
    Prefix/suffix = digits and symbols stuck to the start/end of the word.
    """
    match = re.match(r"^([\d\W_]*)(.*?)([\d\W_]*)$", password)
    prefix, word, suffix = match.group(1), match.group(2), match.group(3)
    return prefix, word, suffix


def _affix_guesses(affix: str) -> float:
    """
    How many prefixes/suffixes like this one a rule-based cracker would try.
    - a year (1900-2099)            -> ~200 options
    - only digits, length k         -> 10^k options
    - mix of digits & symbols       -> 10^digits x 33^symbols
    """
    if not affix:
        return 1
    if re.fullmatch(r"(19|20)\d{2}", affix):
        return 200
    digits = sum(c.isdigit() for c in affix)
    symbols = len(affix) - digits
    return (10 ** digits) * (33 ** symbols)


def _base_word_rank(word: str) -> int | None:
    """
    Rank of `word` in a cracking dictionary, trying leetspeak undo as well.
    Uses our common-password list, the English wordlist, and zxcvbn's built-in
    frequency lists (which include common first names and surnames).
    """
    if len(word) < 3:
        return None
    candidates = {word.lower(), *unleet_variants(word)}
    common = common_passwords()
    words = passphrase_words()
    best: int | None = None
    for cand in candidates:
        if cand in common:
            rank = common[cand]
        elif cand in words:
            rank = 10_000 + words.index(cand)
        else:
            # Ask zxcvbn: is the whole thing a single dictionary word?
            seq = zxcvbn(cand)["sequence"]
            if len(seq) == 1 and seq[0].get("pattern") == "dictionary":
                rank = int(seq[0].get("rank", 0)) or None
            else:
                rank = None
        if rank is not None and (best is None or rank < best):
            best = rank
    return best


def hybrid_attack(password: str) -> dict:
    """
    Takes dictionary words and applies "mangling rules": capitalise the first
    letter, swap letters for leetspeak, add numbers / a year / a symbol at the
    end. This cracks "Rahul@123", "Summer2024!", "P@ssw0rd1" and friends.

    guesses ~= word rank x prefix options x suffix options x case variants x leet variants
    """
    base = {
        "id": "hybrid",
        "name": "Rule-based / hybrid attack",
        "description": "Takes dictionary words and adds the tricks people use: Capital first letter, "
                       "@ for a, numbers or a year at the end.",
    }
    prefix, word, suffix = _split_word_and_suffix(password)
    rank = _base_word_rank(word)
    if rank is None:
        return {**base, "crackable": False, "guesses": None, "seconds": None,
                "time_display": "resists",
                "detail": "No single dictionary word + simple additions pattern was found."}

    case_variants = 1 if word.islower() else (2 if word[:1].isupper() and word[1:].islower() else 4)
    leet_variants = 4 if uses_leetspeak(word) else 1
    guesses = float(rank) * _affix_guesses(prefix) * _affix_guesses(suffix) * case_variants * leet_variants
    seconds = _seconds(guesses, SCENARIO_SPEED)
    rules = []
    if case_variants > 1:
        rules.append("capitalisation")
    if leet_variants > 1:
        rules.append("leetspeak")
    if prefix or suffix:
        rules.append("numbers/symbols added")
    detail = "Base word found in dictionary" + (f" + rules: {', '.join(rules)}." if rules else ".")
    return {**base, "crackable": True, "guesses": guesses, "seconds": seconds,
            "time_display": humanize_seconds(seconds), "detail": detail}


# ---------------------------------------------------------------------------
# 3. Brute force
# ---------------------------------------------------------------------------
def brute_force(password: str) -> tuple[list[dict], float]:
    """
    Try EVERY combination of characters. On average the attacker finds it
    halfway through:

        keyspace       = N ^ L        (N = pool size, L = length)
        average guesses = keyspace / 2
        seconds         = average guesses / speed

    We work with log10 to avoid gigantic numbers overflowing.
    """
    pool = max(character_pool_size(password), 1)
    keyspace_log10 = len(password) * math.log10(pool)
    results = []
    for speed in ATTACKER_SPEEDS:
        exponent = keyspace_log10 - math.log10(2) - math.log10(speed["guesses_per_second"])
        seconds = MAX_SECONDS if exponent > 300 else 10 ** exponent
        results.append({**speed, "seconds": seconds, "time_display": humanize_seconds(seconds)})
    return results, round(keyspace_log10, 2)


# ---------------------------------------------------------------------------
# 4. Smart guessing (zxcvbn estimate)
# ---------------------------------------------------------------------------
def smart_attack(zxcvbn_guesses: float) -> dict:
    """zxcvbn models a smart attacker combining all of the above; we reuse its guess count."""
    seconds = _seconds(zxcvbn_guesses, SCENARIO_SPEED)
    return {
        "id": "smart",
        "name": "Smart guessing (zxcvbn model)",
        "description": "A realistic attacker who combines words, names, dates, keyboard patterns and "
                       "brute force for the leftover parts.",
        "crackable": True, "guesses": float(zxcvbn_guesses), "seconds": seconds,
        "time_display": humanize_seconds(seconds),
        "detail": f"Estimated about 10^{math.log10(max(zxcvbn_guesses, 1)):.1f} guesses.",
    }


# ---------------------------------------------------------------------------
# 5. Credential stuffing
# ---------------------------------------------------------------------------
def credential_stuffing(breached: bool | None) -> dict:
    """
    Attackers take username+password pairs leaked from one site and try them on
    other sites. If your password appears in a breach, it is tried immediately.
    The breach check itself happens in the browser (k-anonymity) - we just receive the result.
    """
    base = {
        "id": "stuffing",
        "name": "Credential stuffing",
        "description": "Replays passwords leaked from other websites' data breaches.",
    }
    if breached is None:
        return {**base, "crackable": False, "guesses": None, "seconds": None,
                "time_display": "not checked",
                "detail": "Run the breach check to see if this password has been leaked."}
    if breached:
        return {**base, "crackable": True, "guesses": 1.0, "seconds": 0.0,
                "time_display": "instantly",
                "detail": "This password is in known breach data - attackers try it first."}
    return {**base, "crackable": False, "guesses": None, "seconds": None,
            "time_display": "not in breaches",
            "detail": "Not found in the HaveIBeenPwned breach database."}


# ---------------------------------------------------------------------------
# Put it all together
# ---------------------------------------------------------------------------
def simulate_attacks(password: str, zxcvbn_guesses: float, breached: bool | None = None) -> dict:
    attacks = [
        dictionary_attack(password),
        hybrid_attack(password),
        smart_attack(zxcvbn_guesses),
        credential_stuffing(breached),
    ]
    brute, keyspace_log10 = brute_force(password)
    # Add the bcrypt-speed brute force as an attack card too, so all cards share one scenario
    bcrypt_brute = next(b for b in brute if b["id"] == "offline_slow")
    attacks.append({
        "id": "brute_force",
        "name": "Brute force",
        "description": "Tries every possible combination of characters until it hits yours.",
        "crackable": True, "guesses": None, "seconds": bcrypt_brute["seconds"],
        "time_display": bcrypt_brute["time_display"],
        "detail": f"About 10^{keyspace_log10:.1f} combinations to search.",
    })

    # The password is only as strong as the FASTEST successful attack
    successful = [a for a in attacks if a["crackable"] and a["seconds"] is not None]
    fastest = min(successful, key=lambda a: a["seconds"])
    return {
        "attacks": attacks,
        "brute_force": brute,
        "keyspace_log10": keyspace_log10,
        "scenario": SCENARIO_TEXT,
        "fastest_attack": fastest["name"],
        "overall_time_display": fastest["time_display"],
    }
