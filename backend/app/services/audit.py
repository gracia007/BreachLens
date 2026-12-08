"""
Company Audit: check employees' password HASHES without ever seeing passwords.

Input CSV (demo data only!):
    employee_id,sha1_hash
    E001,5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8

For each row we ask two questions:
1. Is this hash the hash of one of the 10,000 most common passwords?
   (we pre-hash the common list and compare hashes with hashes)
2. Has this hash appeared in a data breach? (HIBP range API, k-anonymity)

Note for interviews: in a real company, passwords are stored with bcrypt/argon2
(salted), so you could NOT do this comparison. Real audits run inside the
company at password-change time, or use tools like the HIBP NTLM list against
Active Directory. Our SHA-1 CSV format keeps the demo simple.
"""
import csv
import io
import logging
import re

import httpx
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.services.hibp import breach_count_for_hash
from app.services.wordlists import common_password_sha1

logger = logging.getLogger(__name__)

MAX_FILE_BYTES = 1_000_000  # 1 MB
MAX_ROWS = 2000
SHA1_PATTERN = re.compile(r"^[A-Fa-f0-9]{40}$")
EMPLOYEE_ID_PATTERN = re.compile(r"^[A-Za-z0-9_\-\.]{1,64}$")


class AuditError(ValueError):
    """Raised for a bad upload (wrong columns, too big, ...)."""


def parse_csv(content: bytes) -> tuple[list[tuple[str, str]], int]:
    """Return ([(employee_id, SHA1_HASH), ...], number_of_invalid_rows)."""
    if len(content) > MAX_FILE_BYTES:
        raise AuditError("File too large (max 1 MB)")
    try:
        text = content.decode("utf-8-sig")  # -sig strips an Excel byte-order mark
    except UnicodeDecodeError as exc:
        raise AuditError("File must be UTF-8 text") from exc

    reader = csv.DictReader(io.StringIO(text))
    headers = [h.strip().lower() for h in (reader.fieldnames or [])]
    if "employee_id" not in headers or "sha1_hash" not in headers:
        raise AuditError("CSV must have the columns: employee_id, sha1_hash")
    if "password" in headers:
        raise AuditError("Plaintext password column detected - upload SHA-1 hashes only")

    rows, invalid = [], 0
    for raw in reader:
        row = {(k or "").strip().lower(): (v or "").strip() for k, v in raw.items()}
        emp, h = row.get("employee_id", ""), row.get("sha1_hash", "")
        if EMPLOYEE_ID_PATTERN.match(emp) and SHA1_PATTERN.match(h):
            rows.append((emp, h.upper()))
        else:
            invalid += 1
        if len(rows) > MAX_ROWS:
            raise AuditError(f"Too many rows (max {MAX_ROWS})")
    if not rows:
        raise AuditError("No valid rows found")
    return rows, invalid


def run_audit(rows: list[tuple[str, str]], invalid: int, check_breaches: bool = True) -> dict:
    common = common_password_sha1()
    cache: dict[str, dict[str, int]] = {}   # one HIBP request per distinct prefix
    breach_check_ran = check_breaches
    results = []

    with httpx.Client(timeout=10) as client:
        for employee_id, sha1_hash in rows:
            rank = common.get(sha1_hash)
            count = None
            if check_breaches and breach_check_ran:
                try:
                    count = breach_count_for_hash(sha1_hash, cache, client)
                except httpx.HTTPError as exc:
                    # Network down? Finish the audit with the offline check only.
                    logger.warning("HIBP lookup failed (%s); continuing offline", type(exc).__name__)
                    breach_check_ran = False

            if rank is not None:
                status = "common"
            elif count:
                status = "breached"
            else:
                status = "ok"
            results.append({"employee_id": employee_id, "status": status,
                            "common_rank": rank, "breach_count": count})

    total = len(results)
    n_common = sum(r["status"] == "common" for r in results)
    n_breached = sum(r["status"] == "breached" for r in results)
    flagged = n_common + n_breached
    summary = {
        "total": total,
        "common": n_common,
        "breached": n_breached,
        "ok": total - flagged,
        "weak_or_breached": flagged,
        "percent_weak_or_breached": round(100 * flagged / total, 1) if total else 0.0,
        "breach_check_ran": breach_check_ran,
        "invalid_rows": invalid,
    }
    return {"summary": summary, "rows": results}


# ---------------------------------------------------------------------------
# Reports
# ---------------------------------------------------------------------------
def report_csv(rows: list[dict]) -> str:
    out = io.StringIO()
    writer = csv.DictWriter(out, fieldnames=["employee_id", "status", "common_rank", "breach_count"])
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue()


def report_pdf(filename: str, summary: dict, rows: list[dict]) -> bytes:
    """A simple one-section PDF: title, summary numbers, table of flagged employees."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, title="BreachLens Audit Report")
    styles = getSampleStyleSheet()
    story = [
        Paragraph("BreachLens - Password Hygiene Audit", styles["Title"]),
        Paragraph(f"Source file: {filename}", styles["Normal"]),
        Spacer(1, 12),
        Paragraph(
            f"Employees checked: {summary['total']} &nbsp; | &nbsp; "
            f"Common passwords: {summary['common']} &nbsp; | &nbsp; "
            f"Breached: {summary['breached']} &nbsp; | &nbsp; OK: {summary['ok']}",
            styles["Normal"]),
        Paragraph(f"<b>{summary['percent_weak_or_breached']}%</b> of accounts need a password reset.",
                  styles["Normal"]),
        Spacer(1, 12),
    ]
    flagged = [r for r in rows if r["status"] != "ok"]
    if flagged:
        data = [["Employee ID", "Status", "Common rank", "Breach count"]] + [
            [r["employee_id"], r["status"], r["common_rank"] or "-", r["breach_count"] or "-"]
            for r in flagged
        ]
        table = Table(data, repeatRows=1)
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0b1220")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#22d3ee")),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
        ]))
        story.append(table)
    else:
        story.append(Paragraph("No flagged accounts - great job!", styles["Normal"]))
    story += [Spacer(1, 12), Paragraph(
        "Recommendation: force a reset for flagged accounts, block common/breached passwords at "
        "password-change time (NIST SP 800-63B), and enable multi-factor authentication.",
        styles["Italic"])]
    doc.build(story)
    return buffer.getvalue()
