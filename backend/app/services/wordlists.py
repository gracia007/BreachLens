"""
Loads the bundled word lists from app/data/ ONCE and keeps them in memory.

- common_passwords_10k.txt : the 10,000 most common leaked passwords (from the
  public SecLists project), ordered from most to least common.
- wordlist.txt             : plain English words (from the EFF diceware list)
                             used by the offline passphrase generator.

@lru_cache means "run this function once, then return the same result forever",
so the files are read from disk only the first time they are needed.
"""
import hashlib
from functools import lru_cache

from app.core.config import DATA_DIR


@lru_cache
def common_passwords() -> dict[str, int]:
    """Return {password: rank}. Rank 1 = most common password in the world."""
    ranks: dict[str, int] = {}
    with open(DATA_DIR / "common_passwords_10k.txt", encoding="utf-8") as f:
        for rank, line in enumerate(f, start=1):
            word = line.strip().lower()
            if word and word not in ranks:
                ranks[word] = rank
    return ranks


@lru_cache
def common_password_sha1() -> dict[str, int]:
    """
    Return {SHA-1 hash (uppercase hex): rank} for every common password.

    Used by Company Audit: the admin uploads only SHA-1 hashes, so to know whether
    an employee uses "password123" we compare HASHES with HASHES. We never need
    the employee's plaintext password. (Hashing 10k words takes a few milliseconds.)
    """
    return {
        hashlib.sha1(word.encode("utf-8")).hexdigest().upper(): rank
        for word, rank in common_passwords().items()
    }


@lru_cache
def passphrase_words() -> list[str]:
    """Return the list of simple English words used to build passphrases."""
    with open(DATA_DIR / "wordlist.txt", encoding="utf-8") as f:
        return [line.strip() for line in f if line.strip()]
