import pandas as pd

from pipeline_utils import BASE_DIR, HISTORY_FIELDS, SYMPTOM_FIELDS


INPUT_FILE = BASE_DIR / "master_dataset_v2.csv"
OUTPUT_FILE = BASE_DIR / "risk_dataset.csv"

CRITICAL_SYMPTOMS = {
    "chest_pain",
    "severe_breathlessness",
    "stroke_symptoms",
    "seizure",
    "severe_trauma",
    "uncontrolled_bleeding",
    "loss_of_consciousness",
    "severe_allergic_reaction",
}

MODERATE_SYMPTOMS = {
    "persistent_fever",
    "vomiting",
    "moderate_abdominal_pain",
    "persistent_cough",
    "moderate_breathlessness",
    "severe_headache",
    "dehydration",
    "palpitations",
}


def safe(value, fallback):
    return fallback if pd.isna(value) else value


def vital_risk_component(row):
    score = 0.0
    sbp = safe(row["Systolic_BP"], 120.0)
    hr = safe(row["Heart_Rate"], 80.0)
    temp = safe(row["Temperature"], 36.8)
    oxygen = safe(row["Oxygen"], 97.0)

    score += min(max((sbp - 110.0) / 90.0, 0.0), 1.0) * 0.24
    score += min(max((hr - 75.0) / 70.0, 0.0), 1.0) * 0.18
    score += min(max((temp - 36.8) / 3.2, 0.0), 1.0) * 0.14
    score += min(max((96.0 - oxygen) / 18.0, 0.0), 1.0) * 0.28

    if sbp < 95:
        score += 0.12
    if oxygen < 88:
        score += 0.16
    if hr > 135:
        score += 0.10
    if temp > 39.4:
        score += 0.08

    if row["Temperature_missing"] == 1:
        score += 0.03
    if row["Oxygen_missing"] == 1:
        score += 0.04

    return score


def symptom_risk_component(row):
    critical = sum(int(row[field]) for field in CRITICAL_SYMPTOMS)
    moderate = sum(int(row[field]) for field in MODERATE_SYMPTOMS)
    mild = sum(
        int(row[field])
        for field in SYMPTOM_FIELDS
        if field not in CRITICAL_SYMPTOMS and field not in MODERATE_SYMPTOMS
    )

    return critical * 0.14 + moderate * 0.045 + mild * 0.012


def history_risk_component(row):
    weighted = {
        "diabetes": 0.03,
        "hypertension": 0.03,
        "heart_disease": 0.05,
        "asthma": 0.025,
        "chronic_kidney_disease": 0.05,
        "previous_stroke": 0.05,
        "smoker": 0.02,
        "obese": 0.015,
        "previous_heart_attack": 0.05,
        "previous_hospitalization": 0.03,
    }
    return sum(weighted[field] * int(row[field]) for field in HISTORY_FIELDS)


def age_risk_component(age):
    return max((age - 45.0) / 45.0, 0.0) * 0.08


def classify_risk(score):
    if score < 0.36:
        return "Low"
    if score < 0.64:
        return "Moderate"
    return "High"


def top_factors(row):
    factors = []
    sbp = safe(row["Systolic_BP"], 120.0)
    hr = safe(row["Heart_Rate"], 80.0)
    temp = safe(row["Temperature"], 36.8)
    oxygen = safe(row["Oxygen"], 97.0)

    if oxygen < 92:
        factors.append("oxygen")
    if sbp > 160 or sbp < 95:
        factors.append("systolic_bp")
    if hr > 120:
        factors.append("heart_rate")
    if temp > 38.5:
        factors.append("temperature")

    for symptom in [
        "severe_breathlessness",
        "loss_of_consciousness",
        "uncontrolled_bleeding",
        "severe_trauma",
        "stroke_symptoms",
        "chest_pain",
    ]:
        if row[symptom] == 1:
            factors.append(symptom)

    if not factors and row["Age"] > 65:
        factors.append("age")

    return factors[:4] if factors else ["clinical_observation"]


def process(df):
    frame = df.copy()
    scores = []
    labels = []
    confidences = []
    factor_lists = []

    for _, row in frame.iterrows():
        score = (
            vital_risk_component(row)
            + symptom_risk_component(row)
            + history_risk_component(row)
            + age_risk_component(row["Age"])
        )

        if row["loss_of_consciousness"] == 1 or row["uncontrolled_bleeding"] == 1:
            score += 0.16
        if row["severe_trauma"] == 1 and safe(row["Systolic_BP"], 120.0) < 100:
            score += 0.10

        score = max(0.0, min(score, 1.0))
        label = classify_risk(score)
        confidence = round(max(0.52, min(0.95, 0.55 + abs(score - 0.5) * 0.75)), 3)

        scores.append(round(score, 4))
        labels.append(label)
        confidences.append(confidence)
        factor_lists.append(top_factors(row))

    frame["Risk_Score"] = scores
    frame["Risk"] = labels
    frame["Risk_Confidence"] = confidences
    frame["Top_Factors"] = factor_lists
    return frame


def main():
    df = pd.read_csv(INPUT_FILE)
    result = process(df)
    result.to_csv(OUTPUT_FILE, index=False)
    print(f"Saved {OUTPUT_FILE.name} with shape {result.shape}")


if __name__ == "__main__":
    main()
