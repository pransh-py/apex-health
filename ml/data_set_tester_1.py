import pandas as pd

from pipeline_utils import BASE_DIR, HISTORY_FIELDS, SYMPTOM_FIELDS


def main():
    df = pd.read_csv(BASE_DIR / "master_dataset_v2.csv")

    print("=== Master Dataset Validation ===")
    print("Shape:", df.shape)
    print("Patients:", df["Patient_ID"].nunique())
    print("Rows per patient:", df.groupby("Patient_ID").size().unique().tolist())
    print("\nVital summary:")
    print(df[["Age", "Systolic_BP", "Heart_Rate", "Temperature", "Oxygen"]].describe().round(3).to_string())

    assert df.groupby("Patient_ID").size().nunique() == 1
    assert df.groupby("Patient_ID").size().iloc[0] == 6
    assert df["Age"].between(1, 90).all()
    assert df["Systolic_BP"].between(82, 210).all()
    assert df["Heart_Rate"].between(45, 185).all()
    assert df["Temperature"].dropna().between(35.0, 40.7).all()
    assert df["Oxygen"].dropna().between(76.0, 100.0).all()
    assert set(SYMPTOM_FIELDS).issubset(df.columns)
    assert set(HISTORY_FIELDS).issubset(df.columns)

    print("\nMaster dataset checks passed.")


if __name__ == "__main__":
    main()
