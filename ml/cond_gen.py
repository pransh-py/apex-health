import json

import pandas as pd

from pipeline_utils import BASE_DIR


INPUT_FILE = BASE_DIR / "department_dataset.csv"
OUTPUT_FILE = BASE_DIR / "condition_dataset.csv"


SECONDARY_CONDITIONS = {
    "Cardiology": [("Hypertensive Crisis", lambda row: row["Systolic_BP"] >= 175 and row["hypertension"] == 1)],
    "Neurology": [("Seizure Disorder", lambda row: row["seizure"] == 1)],
    "Pulmonology": [("Respiratory Failure", lambda row: pd.notna(row["Oxygen"]) and row["Oxygen"] < 86)],
    "Gastroenterology": [("Appendicitis", lambda row: row["moderate_abdominal_pain"] == 1 and row["persistent_fever"] == 1)],
    "Orthopedics": [("Fracture", lambda row: row["severe_trauma"] == 1 or row["mild_joint_pain"] == 1)],
    "Pediatrics": [("Pediatric Dehydration", lambda row: row["dehydration"] == 1 or row["vomiting"] == 1)],
    "Nephrology": [("CKD Exacerbation", lambda row: row["chronic_kidney_disease"] == 1 and row["hypertension"] == 1)],
    "Endocrinology": [("Hypoglycemia", lambda row: row["diabetes"] == 1 and row["sudden_confusion"] == 1)],
    "General_Medicine": [("Dehydration", lambda row: row["dehydration"] == 1)],
    "Emergency": [("Hemorrhagic Shock", lambda row: row["uncontrolled_bleeding"] == 1 or row["loss_of_consciousness"] == 1)],
}


def base_confidence(row):
    confidence = 0.62
    if row["Risk"] == "High":
        confidence += 0.14
    elif row["Risk"] == "Moderate":
        confidence += 0.06

    if pd.notna(row["Oxygen"]) and row["Oxygen"] < 92:
        confidence += 0.05
    if row["Heart_Rate"] > 120:
        confidence += 0.03
    if row["Temperature_missing"] == 0 and row["Temperature"] > 38.5:
        confidence += 0.03

    return max(0.55, min(confidence, 0.96))


def build_condition_list(row):
    primary_conditions = json.loads(row["Primary_Conditions"])
    output = []
    confidence = base_confidence(row)

    for idx, condition in enumerate(primary_conditions[:2]):
        adjusted = round(max(0.52, min(confidence - idx * 0.08, 0.98)), 3)
        output.append({"condition": condition, "confidence": adjusted})

    for condition, rule in SECONDARY_CONDITIONS.get(row["Department"], []):
        if rule(row) and condition not in {item["condition"] for item in output}:
            output.append({"condition": condition, "confidence": round(max(0.51, confidence - 0.12), 3)})

    if row["Risk"] == "High" and row["persistent_fever"] == 1 and row["Heart_Rate"] > 120:
        if "Sepsis" not in {item["condition"] for item in output}:
            output.append({"condition": "Sepsis", "confidence": round(max(0.55, confidence - 0.02), 3)})

    return output[:3]


def process(df):
    frame = df.copy()
    frame["Predicted_Conditions"] = frame.apply(build_condition_list, axis=1)
    return frame


def main():
    df = pd.read_csv(INPUT_FILE)
    result = process(df)
    result.to_csv(OUTPUT_FILE, index=False)
    print(f"Saved {OUTPUT_FILE.name} with shape {result.shape}")


if __name__ == "__main__":
    main()
