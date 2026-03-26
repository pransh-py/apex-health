import json

import pandas as pd

from pipeline_utils import BASE_DIR


def main():
    df = pd.read_csv(BASE_DIR / "risk_dataset.csv")
    metrics = json.loads((BASE_DIR / "risk_metrics.json").read_text(encoding="utf-8"))

    print("=== Risk Dataset Audit ===")
    print("Shape:", df.shape)
    print("\nRisk distribution:")
    print(df["Risk"].value_counts(normalize=True).round(4).to_string())
    print("\nHoldout accuracy:", round(metrics["holdout_metrics"]["accuracy"], 4))
    print("Holdout macro F1:", round(metrics["holdout_metrics"]["macro_f1"], 4))
    print("Train/Holdout macro F1 gap:", round(metrics["train_metrics"]["macro_f1"] - metrics["holdout_metrics"]["macro_f1"], 4))

    assert df["Patient_ID"].nunique() > 0
    assert metrics["holdout_metrics"]["macro_f1"] >= 0.82
    assert metrics["train_metrics"]["macro_f1"] - metrics["holdout_metrics"]["macro_f1"] <= 0.08

    print("\nRisk checks passed.")


if __name__ == "__main__":
    main()
