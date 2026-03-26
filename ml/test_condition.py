import joblib
import pandas as pd

from pipeline_utils import (
    BASE_DIR,
    SEED,
    align_feature_frame,
    build_feature_frame,
    grouped_holdout,
    parse_condition_list,
    summarize_multilabel,
)


def main():
    df = pd.read_csv(BASE_DIR / "condition_dataset.csv")
    _, test_idx = grouped_holdout(df, seed=SEED)
    test_df = df.iloc[test_idx].reset_index(drop=True)

    model = joblib.load(BASE_DIR / "condition_model.pkl")
    feature_names = joblib.load(BASE_DIR / "condition_features.pkl")
    label_names = joblib.load(BASE_DIR / "condition_labels.pkl")

    X_test = align_feature_frame(build_feature_frame(test_df, task="condition"), feature_names)
    y_test = pd.DataFrame(index=test_df.index)
    parsed = test_df["Predicted_Conditions"].apply(parse_condition_list)
    for label in label_names:
        y_test[label] = parsed.apply(
            lambda conditions: int(any(item["condition"] == label for item in conditions))
        )

    pred = model.predict(X_test)
    metrics = summarize_multilabel(y_test.values, pred, label_names)

    print("\n=== HOLDOUT CONDITION METRICS ===")
    print(f"Micro F1: {metrics['micro_f1']:.4f}")
    print(f"Macro F1: {metrics['macro_f1']:.4f}")
    print(f"Exact Match: {metrics['exact_match']:.4f}")
    print(f"Hamming Loss: {metrics['hamming_loss']:.4f}")
    print(pd.DataFrame(metrics["report"]).transpose().round(4).to_string())


if __name__ == "__main__":
    main()
