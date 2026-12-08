"""
Company audit results table.

We store ONLY employee IDs and their flags (common / breached / ok).
The uploaded SHA-1 hashes are used during the check and then thrown away.
"""
from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class AuditReport(Base):
    __tablename__ = "audit_reports"

    # Random, unguessable ID (from secrets.token_urlsafe), used in report URLs
    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    created_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    filename: Mapped[str] = mapped_column(String(255))
    summary: Mapped[dict] = mapped_column(JSON)   # totals and percentages
    rows: Mapped[list] = mapped_column(JSON)      # [{employee_id, status, common_rank, breach_count}]
