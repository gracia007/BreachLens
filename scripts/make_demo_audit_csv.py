"""
Create a DEMO employee CSV for the Company Audit page.

It contains only:  employee_id, sha1_hash   (never plaintext passwords)

The fake "employees" use a mix of:
  - very common passwords   (should be flagged "common")
  - leaked-but-less-common  (likely flagged "breached" by HIBP)
  - strong random passphrases generated with `secrets` (should be "ok")

The plaintext list exists only inside this script's memory while it runs.

Usage (from project root):
    python scripts/make_demo_audit_csv.py                 -> samples/demo_employees.csv
    python scripts/make_demo_audit_csv.py --count 200 --out my.csv
"""
import argparse
import csv
import hashlib
import secrets
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORDS = [w.strip() for w in open(ROOT / "backend/app/data/wordlist.txt", encoding="utf-8") if w.strip()]

WEAK = ["password", "123456", "qwerty", "iloveyou", "welcome1", "admin123", "letmein",
        "monkey", "dragon", "sunshine", "football", "Password1"]
BREACHED_ISH = ["Summer2019!", "Rahul@123", "Chennai@2020", "Mumbai123", "P@ssw0rd2021",
                "Cricket#1", "Welcome@123", "Spring2023"]


def strong_passphrase() -> str:
    words = [secrets.choice(WORDS).capitalize() for _ in range(4)]
    return "-".join(words) + str(secrets.randbelow(90) + 10) + secrets.choice("!@#$%")


def sha1(text: str) -> str:
    return hashlib.sha1(text.encode("utf-8")).hexdigest().upper()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=40)
    parser.add_argument("--out", default=str(ROOT / "samples" / "demo_employees.csv"))
    args = parser.parse_args()

    rows = []
    for i in range(1, args.count + 1):
        roll = secrets.randbelow(100)
        if roll < 25:
            password = secrets.choice(WEAK)
        elif roll < 45:
            password = secrets.choice(BREACHED_ISH)
        else:
            password = strong_passphrase()
        rows.append({"employee_id": f"EMP{i:04d}", "sha1_hash": sha1(password)})

    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["employee_id", "sha1_hash"])
        writer.writeheader()
        writer.writerows(rows)
    print(f"Wrote {len(rows)} demo employees to {args.out}")


if __name__ == "__main__":
    main()
