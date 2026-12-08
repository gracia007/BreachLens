"""GET /api/model/metrics - training metrics for the 'About the Model' page."""
from fastapi import APIRouter, HTTPException

from app.services.ml_model import load_metrics

router = APIRouter(prefix="/api/model", tags=["model"])


@router.get("/metrics")
def model_metrics():
    metrics = load_metrics()
    if metrics is None:
        raise HTTPException(status_code=404, detail="Model not trained yet. Run: python ml/train.py")
    return metrics
