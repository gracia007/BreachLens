"""
Analysis history table.

PRIVACY BY DESIGN: we only keep numbers and labels about a past analysis.
There is no column that could hold the password, a hash of it, or any of the
personal information - so it can never leak from the database.
"""
from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class AnalysisHistory(Base):
    __tablename__ = "analysis_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    score: Mapped[int] = mapped_column(Integer)                 # zxcvbn 0-4
    length: Mapped[int] = mapped_column(Integer)
    entropy_bits: Mapped[float] = mapped_column(Float)
    ml_label: Mapped[str | None] = mapped_column(String(10), nullable=True)
    weaknesses: Mapped[list] = mapped_column(JSON, default=list)  # e.g. ["too_short", "contains_year"]

    user = relationship("User", back_populates="history")
