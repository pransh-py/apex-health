import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import f1_score

from pipeline_utils import (
    BASE_DIR,
    SEED,
    build_feature_frame,
    grouped_cv,
    grouped_holdout,
    save_model_bundle,
    summarize_classification,
)


INPUT_FILE = BASE_DIR / "risk_dataset.csv"
MODEL_CANDIDATES = [
    {"n_estimators": 180, "max_depth": 10, "min_samples_leaf": 4, "min_samples_split": 8},
    {"n_estimators": 220, "max_depth": 12, "min_samples_leaf": 5, "min_samples_split": 10},
    {"n_estimators": 260, "max_depth": 14, "min_samples_leaf": 6, "min_samples_split": 12},
]


def cross_validated_score(df, X, y, params):
    scores = []
    splitter = grouped_cv(df, n_splits=4)

    for train_idx, val_idx in splitter.split(X, y, groups=df["Patient_ID"]):
        model = RandomForestClassifier(
            random_state=SEED,
            class_weight="balanced_subsample",
            n_jobs=1,
            max_features="sqrt",
            **params,
        )
        model.fit(X.iloc[train_idx], y.iloc[train_idx])
        pred = model.predict(X.iloc[val_idx])
        scores.append(f1_score(y.iloc[val_idx], pred, average="macro"))

    return float(np.mean(scores))


def main():
    df = pd.read_csv(INPUT_FILE)
    X = build_feature_frame(df, task="risk")
    y = df["Risk"]

    train_idx, test_idx = grouped_holdout(df, seed=SEED)
    train_df = df.iloc[train_idx].reset_index(drop=True)
    test_df = df.iloc[test_idx].reset_index(drop=True)

    X_train = build_feature_frame(train_df, task="risk")
    X_test = build_feature_frame(test_df, task="risk")
    y_train = train_df["Risk"]
    y_test = test_df["Risk"]

    best_params = None
    best_score = -1.0

    for params in MODEL_CANDIDATES:
        score = cross_validated_score(train_df, X_train, y_train, params)
        if score > best_score:
            best_score = score
            best_params = params

    model = RandomForestClassifier(
        random_state=SEED,
        class_weight="balanced_subsample",
        n_jobs=1,
        max_features="sqrt",
        **best_params,
    )
    model.fit(X_train, y_train)

    train_pred = model.predict(X_train)
    test_pred = model.predict(X_test)

    metrics = {
        "task": "risk",
        "seed": SEED,
        "best_params": best_params,
        "cv_macro_f1": best_score,
        "train_metrics": summarize_classification(y_train, train_pred),
        "holdout_metrics": summarize_classification(y_test, test_pred),
        "feature_count": int(X_train.shape[1]),
        "train_patients": int(train_df["Patient_ID"].nunique()),
        "holdout_patients": int(test_df["Patient_ID"].nunique()),
    }

    save_model_bundle(
        model=model,
        model_path="risk_model.pkl",
        feature_names=X_train.columns,
        feature_path="risk_features.pkl",
        metrics=metrics,
        metrics_path="risk_metrics.json",
    )
    print("Risk model trained")
    print(f"CV macro F1: {best_score:.4f}")
    print(f"Holdout accuracy: {metrics['holdout_metrics']['accuracy']:.4f}")


if __name__ == "__main__":
    main()
