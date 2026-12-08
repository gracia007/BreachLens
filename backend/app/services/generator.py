"""
AI passphrase generator.

A passphrase is several random words joined together, e.g. "Cricket-Monsoon-Chai-42!".
Long + random = strong, and words are much easier to remember than "x7#Kp!2q".

Two ways to generate:
1. LLM (Google Gemini or Groq) - creative, uses the user's interests.
2. Offline - picks words from a bundled list using Python's `secrets` module.

Why `secrets` and not `random`?  `random` is predictable (it's designed for
simulations and games; its output can be reconstructed from previous values).
`secrets` uses the operating system's cryptographically secure generator.

Whatever the source, EVERY passphrase is re-checked with zxcvbn and only
score 4 ("very strong") results are returned. If the LLM is unavailable,
slow, or returns weak/garbled output, we fall back to offline - so the
feature ALWAYS works.
"""
import json
import logging
import re
import secrets

import httpx
from zxcvbn import zxcvbn

from app.core.config import get_settings
from app.services.strength import calculate_entropy
from app.services.wordlists import passphrase_words

logger = logging.getLogger(__name__)

HOW_MANY = 3          # passphrases to return
SEPARATORS = "-_.+"   # one is picked per passphrase
SYMBOLS = "!@#$%&*?"


# ---------------------------------------------------------------------------
# Offline generator (always available)
# ---------------------------------------------------------------------------
def offline_passphrase(interests: list[str] | None = None) -> str:
    """
    Build one passphrase: [optional interest] + 3 random words + 2 digits + symbol.
    Example: "Chai-Lantern-Orbit-Velvet-42!"
    """
    words = passphrase_words()
    parts = []
    if interests:
        # One of the user's interests makes it memorable (it is NOT the secret part)
        interest = re.sub(r"[^A-Za-z]", "", secrets.choice(interests))
        if interest:
            parts.append(interest.capitalize())
    # The random words are what make it strong: ~6000 options each
    parts += [secrets.choice(words).capitalize() for _ in range(3)]
    separator = secrets.choice(SEPARATORS)
    number = f"{secrets.randbelow(90) + 10}"   # 10-99
    symbol = secrets.choice(SYMBOLS)
    return separator.join(parts) + separator + number + symbol


# ---------------------------------------------------------------------------
# LLM providers
# ---------------------------------------------------------------------------
def _build_prompt(interests: list[str]) -> str:
    topic = ", ".join(interests) if interests else "everyday life, nature and food"
    return (
        "Generate 6 strong, memorable passphrases for a password. Rules: "
        "each has 4 unrelated, capitalised words joined by a separator like - or _ , "
        "and ends with 2 digits and a symbol, e.g. Cricket-Monsoon-Lantern-Chai-42!. "
        f"Loosely inspired by: {topic}. Avoid famous phrases, song lyrics and names. "
        'Reply ONLY with JSON in the form {"passphrases": ["...", "..."]}.'
    )


def _extract_list(text: str) -> list[str]:
    """Pull the list of passphrases out of the LLM's JSON reply (tolerating extra text)."""
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        return []
    data = json.loads(match.group(0))
    items = data.get("passphrases", [])
    return [str(p).strip() for p in items if isinstance(p, str) and 12 <= len(p.strip()) <= 64]


def call_gemini(prompt: str) -> list[str]:
    s = get_settings()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{s.gemini_model}:generateContent"
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 1.0, "responseMimeType": "application/json"},
    }
    # API key goes in a header (not the URL) so it never appears in access logs
    response = httpx.post(url, json=body, headers={"x-goog-api-key": s.gemini_api_key}, timeout=15)
    response.raise_for_status()
    text = response.json()["candidates"][0]["content"]["parts"][0]["text"]
    return _extract_list(text)


def call_groq(prompt: str) -> list[str]:
    s = get_settings()
    response = httpx.post(
        "https://api.groq.com/openai/v1/chat/completions",
        headers={"Authorization": f"Bearer {s.groq_api_key}"},
        json={
            "model": s.groq_model,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 1.0,
            "response_format": {"type": "json_object"},
        },
        timeout=15,
    )
    response.raise_for_status()
    return _extract_list(response.json()["choices"][0]["message"]["content"])


def active_provider() -> str:
    """Which provider will be used, given the env vars. Missing key -> 'offline'."""
    s = get_settings()
    if s.llm_provider == "gemini" and s.gemini_api_key:
        return "gemini"
    if s.llm_provider == "groq" and s.groq_api_key:
        return "groq"
    return "offline"


# ---------------------------------------------------------------------------
# Public function used by the router
# ---------------------------------------------------------------------------
def describe(passphrase: str) -> dict:
    result = zxcvbn(passphrase)
    return {
        "passphrase": passphrase,
        "score": int(result["score"]),
        "entropy_bits": calculate_entropy(passphrase),
        "crack_time_display": str(
            result["crack_times_display"]["offline_slow_hashing_1e4_per_second"]),
    }


def generate_passphrases(interests: list[str] | None = None) -> dict:
    interests = interests or []
    provider = active_provider()
    candidates: list[str] = []

    if provider != "offline":
        try:
            prompt = _build_prompt(interests)
            candidates = call_gemini(prompt) if provider == "gemini" else call_groq(prompt)
        except Exception as exc:  # network error, bad key, quota, bad JSON...
            logger.warning("LLM provider %s failed (%s) - using offline generator",
                           provider, type(exc).__name__)
            candidates = []

    # Keep only VERY STRONG ones (zxcvbn score 4)
    results = [d for d in (describe(c) for c in candidates) if d["score"] == 4][:HOW_MANY]
    source = provider if results else "offline"

    # Top up with offline passphrases if the LLM gave us fewer than 3 good ones
    attempts = 0
    while len(results) < HOW_MANY and attempts < 50:
        attempts += 1
        d = describe(offline_passphrase(interests))
        if d["score"] == 4 and d["passphrase"] not in {r["passphrase"] for r in results}:
            results.append(d)

    return {"passphrases": results, "source": source}
