"""
Train BreachLens's password strength classifier.

Pipeline (simple and explainable):
    password text
      -> TF-IDF over CHARACTER n-grams (1 to 3 characters)
         e.g. "pass1" -> "p","a","s","1","pa","as","ss","s1","pas","ass","ss1"
         Each n-gram becomes a feature; TF-IDF gives rare-but-present n-grams more weight.
      -> Logistic Regression -> class 0 (weak), 1 (medium) or 2 (strong)

We also train a Random Forest on the same features to compare.

Data:
    1. ml/data/data.csv  - the Kaggle "Password Strength Classifier" dataset
                           (columns: password,strength). Download it manually from Kaggle.
    2. Otherwise         - ml/data/synthetic.csv, generated with zxcvbn labels.

Outputs:
    ml/model.joblib   - the full pipeline (vectorizer + classifier) in one file
    ml/metrics.json   - accuracy, precision, recall, F1, confusion matrix, etc.

Usage (from the project root):
    python ml/train.py
"""
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, classification_report, confusion_matrix,
                             precision_recall_fscore_support)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

ML_DIR = Path(__file__).resolve().parent
DATA_DIR = ML_DIR / "data"
KAGGLE_FILE = DATA_DIR / "data.csv"
SYNTHETIC_FILE = DATA_DIR / "synthetic.csv"
MODEL_FILE = ML_DIR / "model.joblib"
METRICS_FILE = ML_DIR / "metrics.json"

LABEL_NAMES = ["weak", "medium", "strong"]
MAX_ROWS = 100_000  # the Kaggle set has ~670k rows; a sample keeps training fast
RANDOM_STATE = 42   # fixed seed so results are reproducible (this is NOT security randomness)


def load_dataset() -> tuple[pd.DataFrame, str]:
    if KAGGLE_FILE.exists():
        # The Kaggle file has a few malformed lines -> skip them
        df = pd.read_csv(KAGGLE_FILE, on_bad_lines="skip", engine="python")
        source = "Kaggle Password Strength Classifier"
    else:
        if not SYNTHETIC_FILE.exists():
            print("Kaggle dataset not found - generating a synthetic dataset...")
            sys.path.insert(0, str(ML_DIR))
            from generate_synthetic import generate
            generate()
        df = pd.read_csv(SYNTHETIC_FILE, keep_default_na=False)
        source = "Synthetic (zxcvbn-labelled)"

    df = df.dropna(subset=["password", "strength"])
    df["password"] = df["password"].astype(str)
    df["strength"] = df["strength"].astype(int)
    df = df[df["strength"].isin([0, 1, 2])]
    # The same password in both train and test sets would inflate the score
    df = df.drop_duplicates(subset="password")
    if len(df) > MAX_ROWS:
        df = df.sample(MAX_ROWS, random_state=RANDOM_STATE)
    return df, source


def make_vectorizer() -> TfidfVectorizer:
    # lowercase=False: "A" and "a" are different signals for password strength
    return TfidfVectorizer(analyzer="char", ngram_range=(1, 3), lowercase=False,
                           min_df=2, max_features=50_000, sublinear_tf=True)


def evaluate(name: str, model, X_test, y_test) -> dict:
    y_pred = model.predict(X_test)
    precision, recall, f1, _ = precision_recall_fscore_support(y_test, y_pred, average="macro",
                                                               zero_division=0)
    cm = confusion_matrix(y_test, y_pred, labels=[0, 1, 2])
    report = classification_report(y_test, y_pred, labels=[0, 1, 2], target_names=LABEL_NAMES,
                                   output_dict=True, zero_division=0)
    result = {
        "name": name,
        "accuracy": round(accuracy_score(y_test, y_pred), 4),
        "precision_macro": round(float(precision), 4),
        "recall_macro": round(float(recall), 4),
        "f1_macro": round(float(f1), 4),
        "confusion_matrix": cm.tolist(),
        "per_class": {
            label: {k: round(float(v), 4) for k, v in report[label].items()}
            for label in LABEL_NAMES
        },
    }
    print(f"\n=== {name} ===")
    print(f"Accuracy : {result['accuracy']:.4f}")
    print(f"Precision: {result['precision_macro']:.4f} (macro)")
    print(f"Recall   : {result['recall_macro']:.4f} (macro)")
    print(f"F1       : {result['f1_macro']:.4f} (macro)")
    print("Confusion matrix (rows = true, cols = predicted; weak/medium/strong):")
    print(cm)
    return result


def top_ngrams(pipeline: Pipeline, n: int = 15) -> dict:
    """Explainability: which character n-grams push a prediction towards each class?"""
    vocab = np.array(pipeline.named_steps["tfidf"].get_feature_names_out())
    coefs = pipeline.named_steps["clf"].coef_  # shape: (3 classes, n_features)
    out = {}
    for class_index, label in enumerate(LABEL_NAMES):
        best = np.argsort(coefs[class_index])[-n:][::-1]
        out[label] = [str(vocab[i]) for i in best]
    return out


def main() -> None:
    df, source = load_dataset()
    print(f"Dataset: {source} - {len(df)} rows")
    print("Class balance:", df["strength"].value_counts().sort_index().to_dict())

    X_train, X_test, y_train, y_test = train_test_split(
        df["password"], df["strength"], test_size=0.2, random_state=RANDOM_STATE,
        stratify=df["strength"])

    # --- Model 1: Logistic Regression (our production model) ---
    start = time.time()
    logreg = Pipeline([
        ("tfidf", make_vectorizer()),
        ("clf", LogisticRegression(max_iter=2000, C=5.0)),
    ])
    logreg.fit(X_train, y_train)
    lr_metrics = evaluate("Logistic Regression", logreg, X_test, y_test)
    lr_metrics["train_seconds"] = round(time.time() - start, 1)

    # --- Model 2: Random Forest (comparison) ---
    start = time.time()
    forest = Pipeline([
        ("tfidf", make_vectorizer()),
        ("clf", RandomForestClassifier(n_estimators=100, n_jobs=-1, random_state=RANDOM_STATE)),
    ])
    forest.fit(X_train, y_train)
    rf_metrics = evaluate("Random Forest", forest, X_test, y_test)
    rf_metrics["train_seconds"] = round(time.time() - start, 1)

    # We ship Logistic Regression: small file, fast, and its weights are explainable.
    joblib.dump(logreg, MODEL_FILE, compress=3)
    print(f"\nSaved model to {MODEL_FILE}")

    metrics = {
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "dataset": {
            "source": source,
            "rows": int(len(df)),
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "class_counts": {LABEL_NAMES[k]: int(v)
                             for k, v in df["strength"].value_counts().sort_index().items()},
        },
        "features": "Character TF-IDF, n-grams 1-3 (max 50,000 features)",
        "labels": LABEL_NAMES,
        "selected_model": "Logistic Regression",
        "models": [lr_metrics, rf_metrics],
        "top_ngrams": top_ngrams(logreg),
        "limitations": [
            "Synthetic labels come from zxcvbn, so the model learns to imitate zxcvbn.",
            "Character n-grams do not directly 'see' total length or full dictionary words.",
            "The Kaggle labels were themselves produced by rule-based tools, not real cracking.",
            "A classifier gives a category, not a crack-time estimate - we show both.",
        ],
    }
    with open(METRICS_FILE, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
    print(f"Saved metrics to {METRICS_FILE}")


if __name__ == "__main__":
    main()
