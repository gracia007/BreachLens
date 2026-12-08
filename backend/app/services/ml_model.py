"""
Our own ML strength classifier.

The model is trained by `ml/train.py` and saved with joblib as ONE file that
contains the whole scikit-learn Pipeline:
    raw password text -> TF-IDF character n-grams -> Logistic Regression -> 0/1/2

At prediction time we just call pipeline.predict([password]).
If the model file doesn't exist yet (training not run), the app still works and
simply reports the ML prediction as "unavailable".
"""
import json
import logging
from functools import lru_cache
from pathlib import Path

import joblib

from app.core.config import get_settings

logger = logging.getLogger(__name__)

LABELS = {0: "weak", 1: "medium", 2: "strong"}


@lru_cache
def load_model():
    """Load the trained pipeline once. Returns None if it's not trained yet."""
    path = Path(get_settings().model_path)
    if not path.exists():
        logger.warning("ML model not found at %s - run `python ml/train.py`", path)
        return None
    return joblib.load(path)


def predict_strength(password: str) -> dict:
    """Return {"available", "label", "confidence", "probabilities"}."""
    model = load_model()
    if model is None:
        return {"available": False, "label": None, "confidence": None, "probabilities": {}}

    # predict_proba gives one probability per class, e.g. [0.05, 0.15, 0.80]
    probs = model.predict_proba([password])[0]
    classes = [int(c) for c in model.classes_]
    best_index = int(probs.argmax())
    return {
        "available": True,
        "label": LABELS[classes[best_index]],
        "confidence": round(float(probs[best_index]), 3),
        "probabilities": {LABELS[c]: round(float(p), 3) for c, p in zip(classes, probs)},
    }


def load_metrics() -> dict | None:
    """Read ml/metrics.json (written by train.py) for the 'About the Model' page."""
    path = Path(get_settings().metrics_path)
    if not path.exists():
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)
