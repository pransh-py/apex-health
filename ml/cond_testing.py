import ast
import json

import pandas as pd

from pipeline_utils import BASE_DIR


def main():
    df = pd.read_csv(BASE_DIR / "condition_dataset.csv")
    metrics = json.loads((BASE_DIR / "condition_metrics.json").read_text(encoding="utf-8"))
    parsed = df["Predicted_Conditions"].apply(ast.literal_eval)

    print("=== Condition Dataset Audit ===")
    print("Shape:", df.shape)
    print("Average labels per row:", round(parsed.apply(len).mean(), 3))
    print("Empty rows:", int((parsed.apply(len) == 0).sum()))
    print("\nHoldout micro F1:", round(metrics["holdout_metrics"]["micro_f1"], 4))
    print("Holdout macro F1:", round(metrics["holdout_metrics"]["macro_f1"], 4))
    print("Exact match:", round(metrics["holdout_metrics"]["exact_match"], 4))
    print("Train/Holdout micro F1 gap:", round(metrics["train_metrics"]["micro_f1"] - metrics["holdout_metrics"]["micro_f1"], 4))

    assert (parsed.apply(len) == 0).sum() == 0
    assert metrics["holdout_metrics"]["micro_f1"] >= 0.78
    assert metrics["train_metrics"]["micro_f1"] - metrics["holdout_metrics"]["micro_f1"] <= 0.05

    print("\nCondition checks passed.")


if __name__ == "__main__":
    main()
