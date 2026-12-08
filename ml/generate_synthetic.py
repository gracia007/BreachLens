"""
Generate a labelled SYNTHETIC password dataset (used when the Kaggle dataset
isn't available offline).

Labels follow the Kaggle "Password Strength Classifier" convention:
    0 = weak, 1 = medium, 2 = strong
and are assigned with zxcvbn:  score 0-1 -> weak, 2 -> medium, 3-4 -> strong.

We mix several "styles" of password so the model sees realistic variety:
common leaked passwords, word+number combos, leetspeak, random strings and
passphrases. Randomness comes from `secrets` (project rule: no `random`).

Usage:  python ml/generate_synthetic.py            (writes ml/data/synthetic.csv)
"""
import csv
import secrets
import string
from pathlib import Path

from zxcvbn import zxcvbn

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "backend" / "app" / "data"
OUT_FILE = ROOT / "ml" / "data" / "synthetic.csv"

COMMON = [w.strip() for w in open(DATA_DIR / "common_passwords_10k.txt", encoding="utf-8") if w.strip()]
WORDS = [w.strip() for w in open(DATA_DIR / "wordlist.txt", encoding="utf-8") if w.strip()]
LEET = {"a": "@", "e": "3", "i": "1", "o": "0", "s": "$"}
SYMBOLS = "!@#$%&*?"


def pick(seq):
    return secrets.choice(seq)


def common_password() -> str:
    return pick(COMMON)


def word_plus_number() -> str:
    word = pick(WORDS + COMMON)
    if secrets.randbelow(2):
        word = word.capitalize()
    suffix = pick([str(secrets.randbelow(100)), str(1950 + secrets.randbelow(76)), "123", "1"])
    return word + (pick(SYMBOLS) if secrets.randbelow(2) else "") + suffix


def leetspeak() -> str:
    word = pick(WORDS).capitalize()
    return "".join(LEET.get(c, c) for c in word) + str(secrets.randbelow(1000))


def random_string() -> str:
    pools = [string.ascii_lowercase, string.ascii_letters, string.ascii_letters + string.digits,
             string.ascii_letters + string.digits + SYMBOLS, string.digits]
    pool = pick(pools)
    length = 4 + secrets.randbelow(14)  # 4-17 characters
    return "".join(pick(pool) for _ in range(length))


def passphrase() -> str:
    n = 2 + secrets.randbelow(4)  # 2-5 words
    sep = pick(["-", "_", ".", "", " "])
    words = [pick(WORDS) for _ in range(n)]
    if secrets.randbelow(2):
        words = [w.capitalize() for w in words]
    tail = str(secrets.randbelow(100)) if secrets.randbelow(2) else ""
    return sep.join(words) + tail


GENERATORS = [common_password, word_plus_number, leetspeak, random_string, random_string, passphrase]


def label_for(password: str) -> int:
    score = zxcvbn(password)["score"]
    if score <= 1:
        return 0
    if score == 2:
        return 1
    return 2


def generate(n: int = 30000) -> Path:
    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    seen = set()
    with open(OUT_FILE, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["password", "strength"])
        while len(seen) < n:
            pw = pick(GENERATORS)()
            if pw in seen or not pw:
                continue
            seen.add(pw)
            writer.writerow([pw, label_for(pw)])
    print(f"Wrote {n} labelled passwords to {OUT_FILE}")
    return OUT_FILE


if __name__ == "__main__":
    generate()
