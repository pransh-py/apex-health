import json

import pandas as pd

from pipeline_utils import BASE_DIR


INPUT_FILE = BASE_DIR / "risk_dataset.csv"
OUTPUT_FILE = BASE_DIR / "department_dataset.csv"


DEPARTMENT_SIGNAL_MAP = {
    "Cardiology": ["chest_pain", "palpitations", "dizziness", "heart_disease", "previous_heart_attack"],
    "Neurology": ["stroke_symptoms", "seizure", "sudden_confusion", "severe_headache", "previous_stroke"],
    "Pulmonology": ["persistent_cough", "moderate_breathlessness", "severe_breathlessness", "asthma"],
    "Gastroenterology": ["vomiting", "moderate_abdominal_pain", "mild_abdominal_pain", "dehydration"],
    "Orthopedics": ["severe_trauma", "mild_back_pain", "mild_joint_pain", "body_ache"],
    "Pediatrics": ["persistent_fever", "runny_nose", "mild_cough", "sore_throat"],
    "Nephrology": ["chronic_kidney_disease", "dehydration", "fatigue", "hypertension"],
    "Endocrinology": ["diabetes", "dehydration", "sudden_confusion", "vomiting"],
    "General_Medicine": ["runny_nose", "sore_throat", "mild_cough", "body_ache", "fatigue"],
    "Emergency": ["uncontrolled_bleeding", "loss_of_consciousness", "severe_trauma", "severe_allergic_reaction"],
}


def condition_count(row, department):
    return sum(int(row.get(signal, 0)) for signal in DEPARTMENT_SIGNAL_MAP[department])


def confidence_score(row):
    department = row["Primary_Department"]
    signal_hits = condition_count(row, department)
    base = 0.58 + min(signal_hits, 4) * 0.08

    if department == "Emergency" and row["Risk"] == "High":
        base += 0.08
    if department == "Cardiology" and row["chest_pain"] == 1:
        base += 0.05
    if department == "Pulmonology" and not pd.isna(row["Oxygen"]) and row["Oxygen"] < 92:
        base += 0.06
    if department == "Neurology" and row["stroke_symptoms"] == 1:
        base += 0.08

    return round(max(0.52, min(base, 0.97)), 3)


def classify_department(row):
    scores = {
        "Cardiology": 0,
        "Neurology": 0,
        "Pulmonology": 0,
        "Gastroenterology": 0,
        "General_Medicine": 0,
        "Emergency": 0,
        "Orthopedics": 0,
        "Pediatrics": 0,
        "Nephrology": 0,
        "Endocrinology": 0,
    }

    if row.get("chest_pain"):
        scores["Cardiology"] += 3
    if row.get("palpitations"):
        scores["Cardiology"] += 1
    if row.get("dizziness"):
        scores["Cardiology"] += 1
    if row.get("heart_disease"):
        scores["Cardiology"] += 1
    if row.get("previous_heart_attack"):
        scores["Cardiology"] += 1

    if row.get("stroke_symptoms"):
        scores["Neurology"] += 3
    if row.get("seizure"):
        scores["Neurology"] += 3
    if row.get("sudden_confusion"):
        scores["Neurology"] += 1

    if row.get("persistent_cough"):
        scores["Pulmonology"] += 2
    if row.get("moderate_breathlessness") or row.get("severe_breathlessness"):
        scores["Pulmonology"] += 3
    if row.get("asthma"):
        scores["Pulmonology"] += 1
    if row.get("Oxygen_missing") == 0 and row.get("Oxygen", 100) < 92:
        scores["Pulmonology"] += 1

    if row.get("vomiting"):
        scores["Gastroenterology"] += 2
    if row.get("moderate_abdominal_pain") or row.get("mild_abdominal_pain"):
        scores["Gastroenterology"] += 2
    if row.get("dehydration"):
        scores["Gastroenterology"] += 1

    if row.get("severe_trauma"):
        scores["Orthopedics"] += 3
    if row.get("mild_back_pain") or row.get("mild_joint_pain"):
        scores["Orthopedics"] += 1
    if row.get("body_ache"):
        scores["Orthopedics"] += 1

    mild_count = sum(int(row.get(field, 0)) for field in ["runny_nose", "sore_throat", "mild_cough", "body_ache", "fatigue"])
    scores["General_Medicine"] += mild_count
    if mild_count == 0:
        scores["General_Medicine"] += 1

    counts = sum(int(row.get(field, 0)) for field in ["diabetes", "hypertension", "fatigue", "palpitations"])
    if counts and row.get("Oxygen_missing") == 0 and row.get("Oxygen", 100) < 90:
        scores["Nephrology"] += 1
    if row.get("chronic_kidney_disease"):
        scores["Nephrology"] += 2

    if row.get("diabetes"):
        scores["Endocrinology"] += 1
    if row.get("hypoglycemia", 0):
        scores["Endocrinology"] += 2

    emergency_score = 0
    if row.get("uncontrolled_bleeding"):
        emergency_score += 3
    if row.get("loss_of_consciousness"):
        emergency_score += 3
    if row.get("severe_allergic_reaction"):
        emergency_score += 2
    if row.get("Systolic_BP", 120) > 185 or row.get("Heart_Rate", 80) > 160 or (row.get("Oxygen_missing") == 0 and row.get("Oxygen", 100) < 78):
        emergency_score += 1
    scores["Emergency"] = emergency_score

    dept = max(scores, key=scores.get)
    total = sum(scores.values()) + 1e-5
    confidence = round(scores[dept] / total, 3)
    return dept, confidence


def score_department(row):
    dept, confidence = classify_department(row)
    return dept, min(max(confidence, 0.55), 0.96)


def process(df):
    frame = df.copy()
    frame["Department"], frame["Department_Confidence"] = zip(
        *frame.apply(score_department, axis=1)
    )
    return frame


def main():
    df = pd.read_csv(INPUT_FILE)
    result = process(df)
    result.to_csv(OUTPUT_FILE, index=False)
    print(f"Saved {OUTPUT_FILE.name} with shape {result.shape}")


if __name__ == "__main__":
    main()
