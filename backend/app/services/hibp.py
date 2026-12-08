"""
HaveIBeenPwned "Pwned Passwords" client using k-anonymity.

How k-anonymity works (also explained in LEARNING.md):
1. Hash the password with SHA-1 -> 40 hex characters, e.g. 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
2. Send ONLY the first 5 characters ("5BAA6") to the API.
3. The API returns every hash suffix (the other 35 chars) that starts with that
   prefix - hundreds of them - plus how many times each was seen in breaches.
4. We look for OUR suffix in that list locally.
The API never learns the full hash, so it can't tell which password we checked.

"Add-Padding: true" asks the API to add fake entries so even the RESPONSE SIZE
doesn't give a hint about the prefix.

In the browser app this exact logic runs in JavaScript (frontend/src/utils/hibp.js).
This Python version is used by the Company Audit, where the admin uploads
SHA-1 hashes (not passwords).
"""
import hashlib

import httpx

from app.core.config import get_settings

HEADERS = {"Add-Padding": "true", "User-Agent": "BreachLens-password-auditor"}


def sha1_hex(password: str) -> str:
    return hashlib.sha1(password.encode("utf-8")).hexdigest().upper()


def split_hash(sha1_hash: str) -> tuple[str, str]:
    """'5BAA61E4...' -> ('5BAA6', '1E4...'). The prefix is the only part we send."""
    sha1_hash = sha1_hash.upper()
    return sha1_hash[:5], sha1_hash[5:]


def parse_range_response(text: str) -> dict[str, int]:
    """
    The API answers with lines like  "1E4C9B93F3F0682250B6CF8331B7EE68FD8:3730471".
    Padding lines have a count of 0 - we drop those.
    """
    counts: dict[str, int] = {}
    for line in text.splitlines():
        if ":" not in line:
            continue
        suffix, count = line.strip().split(":", 1)
        if int(count) > 0:
            counts[suffix.upper()] = int(count)
    return counts


def fetch_range(prefix: str, client: httpx.Client | None = None) -> dict[str, int]:
    """Download the suffix list for one 5-char prefix."""
    if len(prefix) != 5:
        raise ValueError("Prefix must be exactly 5 hex characters")
    url = get_settings().hibp_range_url + prefix.upper()
    if client is None:
        with httpx.Client(timeout=10) as c:
            response = c.get(url, headers=HEADERS)
    else:
        response = client.get(url, headers=HEADERS)
    response.raise_for_status()
    return parse_range_response(response.text)


def breach_count_for_hash(sha1_hash: str, cache: dict[str, dict[str, int]] | None = None,
                          client: httpx.Client | None = None) -> int:
    """
    How many times has this SHA-1 hash appeared in breaches? 0 = never.
    `cache` lets the audit reuse a downloaded range for hashes sharing a prefix.
    """
    prefix, suffix = split_hash(sha1_hash)
    if cache is not None and prefix in cache:
        counts = cache[prefix]
    else:
        counts = fetch_range(prefix, client)
        if cache is not None:
            cache[prefix] = counts
    return counts.get(suffix, 0)
