import joblib
import pandas as pd

from pipeline_utils import (
    BASE_DIR,
    SEED,
    align_feature_frame,
    build_feature_frame,
    grouped_holdout,
    summarize_classification,
)


def main():
    df = pd.read_csv(BASE_DIR / "department_dataset.csv")
    _, test_idx = grouped_holdout(df, seed=SEED)
    test_df = df.iloc[test_idx].reset_index(drop=True)

    feature_names = joblib.load(BASE_DIR / "department_features.pkl")
    model = joblib.load(BASE_DIR / "department_model.pkl")

    X_test = align_feature_frame(build_feature_frame(test_df, task="department"), feature_names)
    y_test = test_df["Department"]
    pred = model.predict(X_test)
    metrics = summarize_classification(y_test, pred)

    print("\n=== HOLDOUT DEPARTMENT METRICS ===")
    print(f"Accuracy: {metrics['accuracy']:.4f}")
    print(f"Macro F1: {metrics['macro_f1']:.4f}")
    print(pd.DataFrame(metrics["report"]).transpose().round(4).to_string())


if __name__ == "__main__":
    main()
