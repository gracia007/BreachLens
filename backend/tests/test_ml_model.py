"""Tests for the ML strength classifier (needs ml/model.joblib from `python ml/train.py`)."""
from pathlib import Path

import pytest

from app.core.config import get_settings
from app.services.ml_model import load_metrics, predict_strength

pytestmark = pytest.mark.skipif(not Path(get_settings().model_path).exists(),
                                reason="model not trained - run python ml/train.py")


def test_model_predicts_obvious_cases():
    assert predict_strength("123456")["label"] == "weak"
    assert predict_strength("Lantern-Orbit-Velvet-Mango-73!")["label"] == "strong"


def test_prediction_has_probabilities_that_sum_to_one():
    result = predict_strength("hello2024")
    assert result["available"] is True
    assert set(result["probabilities"]) == {"weak", "medium", "strong"}
    assert sum(result["probabilities"].values()) == pytest.approx(1.0, abs=0.01)


def test_metrics_file_and_endpoint(client):
    metrics = load_metrics()
    assert 0.5 < metrics["models"][0]["accuracy"] <= 1.0
    assert len(metrics["models"][0]["confusion_matrix"]) == 3
    r = client.get("/api/model/metrics")
    assert r.status_code == 200 and r.json()["selected_model"] == "Logistic Regression"
