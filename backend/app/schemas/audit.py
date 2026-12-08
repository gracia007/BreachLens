from datetime import datetime

from pydantic import BaseModel


class AuditRow(BaseModel):
    employee_id: str
    status: str                 # "common", "breached" or "ok"
    common_rank: int | None     # position in the top-10k list, if found
    breach_count: int | None    # times seen in breaches (None = not checked / lookup failed)


class AuditSummary(BaseModel):
    total: int
    common: int
    breached: int
    ok: int
    weak_or_breached: int
    percent_weak_or_breached: float
    breach_check_ran: bool
    invalid_rows: int


class AuditResult(BaseModel):
    id: str
    filename: str
    created_at: datetime
    summary: AuditSummary
    rows: list[AuditRow]


class AuditListItem(BaseModel):
    id: str
    filename: str
    created_at: datetime
    summary: AuditSummary
