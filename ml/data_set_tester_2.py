import pandas as pd

from pipeline_utils import BASE_DIR


def main():
    risk_df = pd.read_csv(BASE_DIR / "risk_dataset.csv")
    dep_df = pd.read_csv(BASE_DIR / "department_dataset.csv")
    cond_df = pd.read_csv(BASE_DIR / "condition_dataset.csv")

    print("=== Derived Dataset Validation ===")
    print("risk_dataset:", risk_df.shape)
    print("department_dataset:", dep_df.shape)
    print("condition_dataset:", cond_df.shape)

    assert {"Risk", "Risk_Score", "Risk_Confidence", "Top_Factors"}.issubset(risk_df.columns)
    assert {"Department", "Department_Confidence"}.issubset(dep_df.columns)
    assert {"Predicted_Conditions"}.issubset(cond_df.columns)

    assert risk_df["Risk"].nunique() == 3
    assert dep_df["Department"].nunique() == 10
    assert cond_df["Predicted_Conditions"].astype(str).str.len().gt(2).all()

    print("\nRisk distribution:")
    print(risk_df["Risk"].value_counts(normalize=True).round(4).to_string())
    print("\nDepartment distribution:")
    print(dep_df["Department"].value_counts(normalize=True).round(4).to_string())
    print("\nDerived dataset checks passed.")


if __name__ == "__main__":
    main()
