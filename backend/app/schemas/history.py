from datetime import datetime

from pydantic import BaseModel


class HistoryItem(BaseModel):
    id: int
    created_at: datetime
    score: int
    length: int
    entropy_bits: float
    ml_label: str | None
    weaknesses: list[str]

    model_config = {"from_attributes": True}
