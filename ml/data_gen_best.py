import json
from dataclasses import dataclass

import numpy as np
import pandas as pd

from pipeline_utils import BASE_DIR, HISTORY_FIELDS, SYMPTOM_FIELDS, SEED, set_seed


N_PATIENTS = 3200
TIMESTEPS = 6


@dataclass(frozen=True)
class Profile:
    name: str
    department: str
    primary_conditions: tuple[str, ...]
    age_range: tuple[int, int]
    female_ratio: float
    base_acuity: float
    vitals: dict
    symptoms: dict
    history: dict
    weight: float


PROFILES = [
    Profile(
        name="acute_coronary_syndrome",
        department="Cardiology",
        primary_conditions=("Acute Coronary Syndrome", "Arrhythmia"),
        age_range=(42, 88),
        female_ratio=0.42,
        base_acuity=0.72,
        vitals={"sbp": (132, 192), "hr": (82, 138), "temp": (36.5, 38.1), "spo2": (97, 87)},
        symptoms={"chest_pain": 0.88, "palpitations": 0.55, "dizziness": 0.32, "moderate_breathlessness": 0.40, "severe_breathlessness": 0.18, "fatigue": 0.28},
        history={"hypertension": 0.52, "heart_disease": 0.38, "previous_heart_attack": 0.22, "diabetes": 0.25, "smoker": 0.22, "obese": 0.18},
        weight=0.085,
    ),
    Profile(
        name="heart_failure_arrhythmia",
        department="Cardiology",
        primary_conditions=("Heart Failure", "Arrhythmia"),
        age_range=(48, 90),
        female_ratio=0.46,
        base_acuity=0.67,
        vitals={"sbp": (120, 176), "hr": (84, 142), "temp": (36.4, 37.9), "spo2": (96, 85)},
        symptoms={"palpitations": 0.68, "moderate_breathlessness": 0.55, "severe_breathlessness": 0.25, "fatigue": 0.48, "dizziness": 0.25, "chest_pain": 0.32},
        history={"hypertension": 0.48, "heart_disease": 0.44, "previous_hospitalization": 0.30, "diabetes": 0.22, "obese": 0.20},
        weight=0.055,
    ),
    Profile(
        name="stroke_event",
        department="Neurology",
        primary_conditions=("Stroke",),
        age_range=(45, 90),
        female_ratio=0.48,
        base_acuity=0.78,
        vitals={"sbp": (138, 205), "hr": (70, 118), "temp": (36.3, 38.2), "spo2": (98, 91)},
        symptoms={"stroke_symptoms": 0.92, "sudden_confusion": 0.72, "dizziness": 0.42, "loss_of_consciousness": 0.16, "severe_headache": 0.36},
        history={"hypertension": 0.58, "previous_stroke": 0.26, "diabetes": 0.24, "heart_disease": 0.16, "smoker": 0.18},
        weight=0.075,
    ),
    Profile(
        name="migraine_seizure",
        department="Neurology",
        primary_conditions=("Migraine", "Seizure Disorder"),
        age_range=(16, 55),
        female_ratio=0.64,
        base_acuity=0.46,
        vitals={"sbp": (108, 150), "hr": (66, 110), "temp": (36.1, 37.8), "spo2": (99, 95)},
        symptoms={"migraine": 0.62, "severe_headache": 0.70, "dizziness": 0.42, "vomiting": 0.24, "seizure": 0.14, "mild_headache": 0.30},
        history={"previous_hospitalization": 0.10},
        weight=0.035,
    ),
    Profile(
        name="pneumonia",
        department="Pulmonology",
        primary_conditions=("Pneumonia", "Sepsis"),
        age_range=(12, 85),
        female_ratio=0.49,
        base_acuity=0.63,
        vitals={"sbp": (108, 162), "hr": (84, 136), "temp": (37.4, 40.2), "spo2": (96, 82)},
        symptoms={"persistent_cough": 0.86, "persistent_fever": 0.82, "moderate_breathlessness": 0.58, "severe_breathlessness": 0.24, "fatigue": 0.46, "body_ache": 0.28, "chest_pain": 0.14},
        history={"asthma": 0.14, "previous_hospitalization": 0.14, "smoker": 0.16},
        weight=0.095,
    ),
    Profile(
        name="asthma_copd_exacerbation",
        department="Pulmonology",
        primary_conditions=("Asthma Exacerbation",),
        age_range=(14, 82),
        female_ratio=0.50,
        base_acuity=0.56,
        vitals={"sbp": (110, 158), "hr": (82, 132), "temp": (36.2, 38.1), "spo2": (97, 84)},
        symptoms={"severe_breathlessness": 0.36, "moderate_breathlessness": 0.74, "persistent_cough": 0.60, "mild_cough": 0.28, "fatigue": 0.22, "chest_pain": 0.10},
        history={"asthma": 0.52, "smoker": 0.18, "previous_hospitalization": 0.18},
        weight=0.065,
    ),
    Profile(
        name="gastroenteritis",
        department="Gastroenterology",
        primary_conditions=("Gastroenteritis", "Dehydration"),
        age_range=(8, 70),
        female_ratio=0.51,
        base_acuity=0.42,
        vitals={"sbp": (96, 136), "hr": (78, 126), "temp": (36.7, 39.1), "spo2": (99, 93)},
        symptoms={"vomiting": 0.78, "moderate_abdominal_pain": 0.56, "mild_abdominal_pain": 0.34, "dehydration": 0.48, "persistent_fever": 0.22, "fatigue": 0.28},
        history={"previous_hospitalization": 0.10},
        weight=0.080,
    ),
    Profile(
        name="appendicitis",
        department="Gastroenterology",
        primary_conditions=("Appendicitis",),
        age_range=(10, 48),
        female_ratio=0.49,
        base_acuity=0.58,
        vitals={"sbp": (104, 148), "hr": (82, 124), "temp": (37.0, 39.4), "spo2": (99, 94)},
        symptoms={"moderate_abdominal_pain": 0.82, "vomiting": 0.42, "persistent_fever": 0.34, "mild_abdominal_pain": 0.20, "fatigue": 0.18},
        history={"previous_hospitalization": 0.05},
        weight=0.045,
    ),
    Profile(
        name="orthopedic_trauma",
        department="Orthopedics",
        primary_conditions=("Musculoskeletal Injury", "Fracture"),
        age_range=(14, 75),
        female_ratio=0.44,
        base_acuity=0.54,
        vitals={"sbp": (110, 170), "hr": (78, 132), "temp": (36.1, 38.0), "spo2": (99, 91)},
        symptoms={"severe_trauma": 0.48, "mild_back_pain": 0.52, "mild_joint_pain": 0.64, "body_ache": 0.38, "uncontrolled_bleeding": 0.08},
        history={"obese": 0.12, "previous_hospitalization": 0.10},
        weight=0.095,
    ),
    Profile(
        name="pediatric_respiratory_infection",
        department="Pediatrics",
        primary_conditions=("Pediatric Respiratory Infection",),
        age_range=(1, 16),
        female_ratio=0.47,
        base_acuity=0.44,
        vitals={"sbp": (88, 128), "hr": (92, 148), "temp": (37.0, 39.7), "spo2": (99, 90)},
        symptoms={"persistent_cough": 0.54, "persistent_fever": 0.58, "runny_nose": 0.44, "sore_throat": 0.30, "moderate_breathlessness": 0.22, "vomiting": 0.14},
        history={"asthma": 0.16, "previous_hospitalization": 0.08},
        weight=0.085,
    ),
    Profile(
        name="acute_kidney_injury",
        department="Nephrology",
        primary_conditions=("Acute Kidney Injury",),
        age_range=(28, 86),
        female_ratio=0.45,
        base_acuity=0.57,
        vitals={"sbp": (124, 182), "hr": (76, 124), "temp": (36.4, 38.3), "spo2": (99, 91)},
        symptoms={"dehydration": 0.42, "vomiting": 0.26, "fatigue": 0.50, "moderate_abdominal_pain": 0.24, "dizziness": 0.20},
        history={"chronic_kidney_disease": 0.44, "hypertension": 0.42, "diabetes": 0.28, "previous_hospitalization": 0.20},
        weight=0.070,
    ),
    Profile(
        name="diabetic_ketoacidosis",
        department="Endocrinology",
        primary_conditions=("Diabetic Ketoacidosis", "Hypoglycemia"),
        age_range=(12, 70),
        female_ratio=0.50,
        base_acuity=0.64,
        vitals={"sbp": (96, 150), "hr": (92, 144), "temp": (36.3, 38.8), "spo2": (99, 91)},
        symptoms={"vomiting": 0.58, "dehydration": 0.68, "fatigue": 0.40, "moderate_breathlessness": 0.20, "sudden_confusion": 0.18, "dizziness": 0.34},
        history={"diabetes": 0.82, "previous_hospitalization": 0.18},
        weight=0.070,
    ),
    Profile(
        name="viral_uri",
        department="General_Medicine",
        primary_conditions=("Viral Upper Respiratory Infection",),
        age_range=(8, 72),
        female_ratio=0.52,
        base_acuity=0.28,
        vitals={"sbp": (104, 142), "hr": (68, 110), "temp": (36.6, 38.6), "spo2": (100, 95)},
        symptoms={"runny_nose": 0.56, "sore_throat": 0.44, "mild_cough": 0.50, "mild_headache": 0.22, "fatigue": 0.26, "body_ache": 0.18},
        history={"asthma": 0.08},
        weight=0.125,
    ),
    Profile(
        name="general_dehydration",
        department="General_Medicine",
        primary_conditions=("Dehydration",),
        age_range=(18, 84),
        female_ratio=0.50,
        base_acuity=0.34,
        vitals={"sbp": (98, 142), "hr": (74, 118), "temp": (36.2, 38.1), "spo2": (100, 95)},
        symptoms={"dehydration": 0.62, "dizziness": 0.36, "fatigue": 0.30, "vomiting": 0.12, "body_ache": 0.10},
        history={"diabetes": 0.18, "hypertension": 0.18, "obese": 0.10},
        weight=0.080,
    ),
    Profile(
        name="polytrauma_emergency",
        department="Emergency",
        primary_conditions=("Acute Trauma", "Hemorrhagic Shock"),
        age_range=(16, 74),
        female_ratio=0.38,
        base_acuity=0.84,
        vitals={"sbp": (84, 162), "hr": (96, 162), "temp": (35.8, 38.0), "spo2": (96, 78)},
        symptoms={"severe_trauma": 0.80, "uncontrolled_bleeding": 0.34, "loss_of_consciousness": 0.26, "dizziness": 0.34, "body_ache": 0.40, "mild_back_pain": 0.32},
        history={"smoker": 0.14},
        weight=0.070,
    ),
    Profile(
        name="anaphylaxis_emergency",
        department="Emergency",
        primary_conditions=("Anaphylaxis",),
        age_range=(8, 70),
        female_ratio=0.52,
        base_acuity=0.76,
        vitals={"sbp": (84, 134), "hr": (92, 148), "temp": (36.0, 38.2), "spo2": (96, 80)},
        symptoms={"severe_allergic_reaction": 0.90, "severe_breathlessness": 0.54, "skin_rash": 0.48, "dizziness": 0.30, "loss_of_consciousness": 0.12},
        history={"asthma": 0.16, "previous_hospitalization": 0.10},
        weight=0.040,
    ),
]


def clamp(value, low, high):
    return float(np.clip(value, low, high))


def logistic(value):
    return 1.0 / (1.0 + np.exp(-value))


def weighted_profile_choice(rng):
    weights = np.array([profile.weight for profile in PROFILES], dtype=float)
    weights /= weights.sum()
    idx = rng.choice(len(PROFILES), p=weights)
    return PROFILES[int(idx)]


def bernoulli(rng, probability):
    return int(rng.random() < probability)


def choose_age(rng, profile):
    low, high = profile.age_range
    center = (low + high) / 2.0
    spread = max(4.0, (high - low) / 5.0)
    age = int(round(rng.normal(center, spread)))
    return int(np.clip(age, low, high))


def choose_gender(rng, profile):
    return "Female" if rng.random() < profile.female_ratio else "Male"


def generate_history(rng, profile, age):
    history = {}
    age_factor = logistic((age - 50) / 12.0)

    base_priors = {
        "diabetes": 0.08 + 0.20 * age_factor,
        "hypertension": 0.10 + 0.28 * age_factor,
        "heart_disease": 0.05 + 0.16 * age_factor,
        "asthma": 0.07,
        "chronic_kidney_disease": 0.03 + 0.12 * age_factor,
        "previous_stroke": 0.02 + 0.10 * age_factor,
        "smoker": 0.10 + 0.06 * age_factor,
        "obese": 0.08 + 0.10 * age_factor,
        "previous_heart_attack": 0.02 + 0.10 * age_factor,
        "previous_hospitalization": 0.05 + 0.12 * age_factor,
    }

    for field in HISTORY_FIELDS:
        probability = base_priors[field]
        probability += profile.history.get(field, 0.0)
        probability = clamp(probability, 0.01, 0.96)
        history[field] = bernoulli(rng, probability)

    if profile.department == "Pediatrics":
        for field in ["diabetes", "hypertension", "heart_disease", "chronic_kidney_disease", "previous_heart_attack"]:
            history[field] = 0

    return history


def interpolate_vital(rng, mild, severe, acuity, noise, low, high):
    center = mild + (severe - mild) * acuity
    return clamp(rng.normal(center, noise), low, high)


def generate_vitals(rng, profile, history, acuity, time_step):
    trend = (time_step - (TIMESTEPS - 1) / 2.0) / max(1.0, TIMESTEPS - 1)
    drift = rng.normal(0.0, 0.04) + trend * rng.normal(0.03, 0.02)
    acuity_t = clamp(acuity + drift, 0.02, 1.0)

    sbp = interpolate_vital(rng, *profile.vitals["sbp"], acuity_t, 8.0, 82.0, 210.0)
    hr = interpolate_vital(rng, *profile.vitals["hr"], acuity_t, 7.0, 45.0, 185.0)
    temp = interpolate_vital(rng, *profile.vitals["temp"], acuity_t, 0.25, 35.0, 40.7)
    spo2 = interpolate_vital(rng, *profile.vitals["spo2"], acuity_t, 1.6, 76.0, 100.0)

    if history["hypertension"]:
        sbp += rng.normal(8.0, 4.0)
    if history["heart_disease"]:
        hr += rng.normal(4.0, 3.0)
    if history["asthma"]:
        spo2 -= rng.normal(1.6, 1.0)
    if history["chronic_kidney_disease"]:
        sbp += rng.normal(5.0, 3.0)
    if history["obese"]:
        hr += rng.normal(2.0, 1.5)

    return {
        "Systolic_BP": round(clamp(sbp, 82.0, 210.0), 1),
        "Heart_Rate": round(clamp(hr, 45.0, 185.0), 1),
        "Temperature": round(clamp(temp, 35.0, 40.7), 1),
        "Oxygen": round(clamp(spo2, 76.0, 100.0), 1),
        "_acuity": acuity_t,
    }


def generate_symptoms(rng, profile, vitals, previous):
    symptoms = {field: 0 for field in SYMPTOM_FIELDS}
    acuity = vitals["_acuity"]
    sbp = vitals["Systolic_BP"]
    hr = vitals["Heart_Rate"]
    temp = vitals["Temperature"]
    spo2 = vitals["Oxygen"]

    generic = {
        "fatigue": 0.10 + 0.18 * acuity,
        "body_ache": 0.06 + 0.10 * acuity,
        "dizziness": 0.06 + 0.15 * acuity,
        "moderate_breathlessness": 0.02 + 0.12 * acuity,
        "mild_headache": 0.05 + 0.08 * acuity,
    }

    for field in SYMPTOM_FIELDS:
        probability = generic.get(field, 0.0)
        probability += profile.symptoms.get(field, 0.0)

        if field == "persistent_fever":
            probability += 0.18 if temp >= 38.0 else 0.0
        if field in {"severe_breathlessness", "moderate_breathlessness"}:
            probability += 0.22 if spo2 < 90 else 0.08 if spo2 < 94 else 0.0
        if field == "chest_pain":
            probability += 0.10 if sbp > 160 or hr > 118 else 0.0
        if field == "palpitations":
            probability += 0.16 if hr > 115 else 0.0
        if field == "dehydration":
            probability += 0.12 if hr > 110 and sbp < 102 else 0.0
        if field == "loss_of_consciousness":
            probability += 0.10 if spo2 < 84 or sbp < 92 else 0.0
        if field == "stroke_symptoms":
            probability += 0.08 if sbp > 175 else 0.0
        if field == "uncontrolled_bleeding":
            probability += 0.05 if profile.department == "Emergency" else 0.0

        if previous and previous[field] == 1:
            probability = max(probability, 0.40)

        symptoms[field] = bernoulli(rng, clamp(probability, 0.0, 0.98))

    if symptoms["severe_breathlessness"]:
        symptoms["moderate_breathlessness"] = 1
    if symptoms["stroke_symptoms"]:
        symptoms["sudden_confusion"] = max(symptoms["sudden_confusion"], bernoulli(rng, 0.55))
    if symptoms["severe_trauma"]:
        symptoms["body_ache"] = 1
        symptoms["mild_back_pain"] = max(symptoms["mild_back_pain"], bernoulli(rng, 0.55))
    if symptoms["persistent_cough"]:
        symptoms["mild_cough"] = 1

    return symptoms


def maybe_mask_vitals(rng, row):
    temperature_missing = 0
    oxygen_missing = 0

    if rng.random() < 0.035:
        row["Temperature"] = np.nan
        temperature_missing = 1

    if rng.random() < 0.03:
        row["Oxygen"] = np.nan
        oxygen_missing = 1

    row["Temperature_missing"] = temperature_missing
    row["Oxygen_missing"] = oxygen_missing


def generate_patient_rows(patient_id, rng):
    profile = weighted_profile_choice(rng)
    age = choose_age(rng, profile)
    gender = choose_gender(rng, profile)
    history = generate_history(rng, profile, age)
    base_acuity = clamp(rng.normal(profile.base_acuity, 0.08), 0.06, 0.97)

    rows = []
    previous_symptoms = None

    for time_step in range(TIMESTEPS):
        vitals = generate_vitals(rng, profile, history, base_acuity, time_step)
        symptoms = generate_symptoms(rng, profile, vitals, previous_symptoms)

        row = {
            "Patient_ID": patient_id,
            "Time": time_step,
            "Age": age,
            "Gender": gender,
            "Systolic_BP": vitals["Systolic_BP"],
            "Heart_Rate": vitals["Heart_Rate"],
            "Temperature": vitals["Temperature"],
            "Oxygen": vitals["Oxygen"],
            "Profile": profile.name,
            "Primary_Department": profile.department,
            "Primary_Conditions": json.dumps(list(profile.primary_conditions)),
        }
        row.update(symptoms)
        row.update(history)
        maybe_mask_vitals(rng, row)
        rows.append(row)
        previous_symptoms = symptoms

    return rows


def generate_dataset(n_patients=N_PATIENTS, seed=SEED):
    set_seed(seed)
    rng = np.random.default_rng(seed)
    rows = []

    for patient_id in range(n_patients):
        rows.extend(generate_patient_rows(patient_id, rng))

    return pd.DataFrame(rows)


def main():
    df = generate_dataset()
    output = BASE_DIR / "master_dataset_v2.csv"
    df.to_csv(output, index=False)
    print(f"Generated {output.name} with shape {df.shape}")


if __name__ == "__main__":
    main()
