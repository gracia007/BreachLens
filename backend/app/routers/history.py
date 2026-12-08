"""History endpoints - a user can only ever see and delete THEIR OWN history."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.history import AnalysisHistory
from app.models.user import User
from app.schemas.history import HistoryItem

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("", response_model=list[HistoryItem])
def list_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(AnalysisHistory)
        .filter(AnalysisHistory.user_id == user.id)   # only this user's rows
        .order_by(AnalysisHistory.created_at.asc())
        .limit(500)
        .all()
    )


@router.delete("", status_code=204)
def clear_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(AnalysisHistory).filter(AnalysisHistory.user_id == user.id).delete()
    db.commit()
