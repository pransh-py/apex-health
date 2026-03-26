import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.multiclass import OneVsRestClassifier

from pipeline_utils import (
    BASE_DIR,
    SEED,
    build_feature_frame,
    grouped_cv,
    grouped_holdout,
    parse_condition_list,
    summarize_multilabel,
    write_json,
)


INPUT_FILE = BASE_DIR / "condition_dataset.csv"
MODEL_CANDIDATES = [
    {"C": 0.6},
    {"C": 1.0},
    {"C": 1.6},
]


def extract_targets(df):
    parsed = df["Predicted_Conditions"].apply(parse_condition_list)
    condition_names = sorted(
        {
            item["condition"]
            for conditions in parsed
            for item in conditions
        }
    )

    target = pd.DataFrame(index=df.index)
    for condition in condition_names:
        target[condition] = parsed.apply(
            lambda conditions: int(
                any(item["condition"] == condition for item in conditions)
            )
        )

    return target, condition_names


def build_model(C):
    estimator = LogisticRegression(
        C=C,
        max_iter=2500,
        class_weight="balanced",
        random_state=SEED,
        solver="liblinear",
    )
    return OneVsRestClassifier(estimator)


def cross_validated_score(df, X, y, C):
    scores = []
    splitter = grouped_cv(df, n_splits=4)

    for train_idx, val_idx in splitter.split(X, groups=df["Patient_ID"]):
        model = build_model(C)
        model.fit(X.iloc[train_idx], y.iloc[train_idx])
        pred = model.predict(X.iloc[val_idx])
        scores.append(f1_score(y.iloc[val_idx], pred, average="micro", zero_division=0))

    return float(np.mean(scores))


def main():
    df = pd.read_csv(INPUT_FILE)
    target, condition_names = extract_targets(df)

    train_idx, test_idx = grouped_holdout(df, seed=SEED)
    train_df = df.iloc[train_idx].reset_index(drop=True)
    test_df = df.iloc[test_idx].reset_index(drop=True)
    y_train = target.iloc[train_idx].reset_index(drop=True)
    y_test = target.iloc[test_idx].reset_index(drop=True)

    X_train = build_feature_frame(train_df, task="condition")
    X_test = build_feature_frame(test_df, task="condition")

    best_params = None
    best_score = -1.0

    for params in MODEL_CANDIDATES:
        score = cross_validated_score(train_df, X_train, y_train, params["C"])
        if score > best_score:
            best_score = score
            best_params = params

    model = build_model(best_params["C"])
    model.fit(X_train, y_train)

    train_pred = model.predict(X_train)
    test_pred = model.predict(X_test)

    metrics = {
        "task": "condition",
        "seed": SEED,
        "best_params": best_params,
        "cv_micro_f1": best_score,
        "train_metrics": summarize_multilabel(y_train.values, train_pred, condition_names),
        "holdout_metrics": summarize_multilabel(y_test.values, test_pred, condition_names),
        "feature_count": int(X_train.shape[1]),
        "label_count": int(len(condition_names)),
        "train_patients": int(train_df["Patient_ID"].nunique()),
        "holdout_patients": int(test_df["Patient_ID"].nunique()),
    }

    joblib.dump(model, BASE_DIR / "condition_model.pkl")
    joblib.dump(list(X_train.columns), BASE_DIR / "condition_features.pkl")
    joblib.dump(condition_names, BASE_DIR / "condition_labels.pkl")
    write_json(BASE_DIR / "condition_metrics.json", metrics)

    print("Condition model trained")
    print(f"CV micro F1: {best_score:.4f}")
    print(f"Holdout micro F1: {metrics['holdout_metrics']['micro_f1']:.4f}")


if __name__ == "__main__":
    main()
