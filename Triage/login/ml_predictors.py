from functools import lru_cache
from pathlib import Path

import joblib
import pandas as pd


REPO_ROOT = Path(__file__).resolve().parents[2]
ML_DIR = REPO_ROOT / "ml"
LEGACY_DEPARTMENT_DIR = Path(__file__).resolve().parent / "D"

SYMPTOM_ALIASES = {
    "Chest_Pain": "chest_pain",
    "Severe_Breathlessness": "severe_breathlessness",
    "Sudden_Confusion": "sudden_confusion",
    "Stroke_Symptoms": "stroke_symptoms",
    "Seizure": "seizure",
    "Severe_Trauma": "severe_trauma",
    "Uncontrolled_Bleeding": "uncontrolled_bleeding",
    "Loss_of_Consciousness": "loss_of_consciousness",
    "Severe_Allergic_Reaction": "severe_allergic_reaction",
    "Persistent_Fever": "persistent_fever",
    "Vomiting": "vomiting",
    "Moderate_Abdominal_Pain": "moderate_abdominal_pain",
    "Persistent_Cough": "persistent_cough",
    "Moderate_Breathlessness": "moderate_breathlessness",
    "Severe_Headache": "severe_headache",
    "Dizziness": "dizziness",
    "Dehydration": "dehydration",
    "Palpitations": "palpitations",
    "Migraine": "migraine",
    "Mild_Headache": "mild_headache",
    "Sore_Throat": "sore_throat",
    "Runny_Nose": "runny_nose",
    "Mild_Cough": "mild_cough",
    "Fatigue": "fatigue",
    "Body_Ache": "body_ache",
    "Mild_Abdominal_Pain": "mild_abdominal_pain",
    "Skin_Rash": "skin_rash",
    "Mild_Back_Pain": "mild_back_pain",
    "Mild_Joint_Pain": "mild_joint_pain",
}

HISTORY_ALIASES = {
    "Diabetes": "diabetes",
    "Hypertension": "hypertension",
    "Heart_Disease": "heart_disease",
    "Asthma": "asthma",
    "Chronic_Kidney_Disease": "chronic_kidney_disease",
    "Previous_Stroke": "previous_stroke",
    "Smoker": "smoker",
    "Obese": "obese",
    "Previous_Heart_Attack": "previous_heart_attack",
    "Previous_Hospitalization": "previous_hospitalization",
}

BASE_FIELD_ALIASES = {
    "Age": "Age",
    "Gender": "Gender",
    "Systolic_BP": "Systolic_BP",
    "Heart_Rate": "Heart_Rate",
    "Temperature": "Temperature",
    "Oxygen": "Oxygen",
    "Temperature_missing": "Temperature_missing",
    "Oxygen_missing": "Oxygen_missing",
}


def _safe_float(value, fallback=0.0):
    if value is None or value == "":
        return fallback
    try:
        return float(value)
    except (TypeError, ValueError):
        return fallback


def _safe_int(value, fallback=0):
    if value is None or value == "":
        return fallback
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return fallback


def _safe_bool(value):
    if isinstance(value, bool):
        return int(value)
    if isinstance(value, (int, float)):
        return int(value != 0)
    if isinstance(value, str):
        return int(value.strip().lower() in {"1", "true", "yes", "y"})
    return 0


def _canonicalize_input(input_row):
    normalized = {
        "Age": _safe_int(input_row.get("Age", input_row.get("age")), 0),
        "Gender": input_row.get("Gender", input_row.get("gender", "Female")) or "Female",
        "Systolic_BP": _safe_float(input_row.get("Systolic_BP", input_row.get("systolic_bp")), 120.0),
        "Heart_Rate": _safe_float(input_row.get("Heart_Rate", input_row.get("heart_rate")), 80.0),
        "Temperature": input_row.get("Temperature", input_row.get("temperature")),
        "Oxygen": input_row.get("Oxygen", input_row.get("oxygen")),
    }

    normalized["Temperature_missing"] = _safe_bool(input_row.get("Temperature_missing", normalized["Temperature"] in (None, "")))
    normalized["Oxygen_missing"] = _safe_bool(input_row.get("Oxygen_missing", normalized["Oxygen"] in (None, "")))

    normalized["Temperature"] = _safe_float(normalized["Temperature"], 37.0)
    normalized["Oxygen"] = _safe_float(normalized["Oxygen"], 97.0)

    for source, target in SYMPTOM_ALIASES.items():
        normalized[target] = _safe_bool(input_row.get(target, input_row.get(source, 0)))

    for source, target in HISTORY_ALIASES.items():
        normalized[target] = _safe_bool(input_row.get(target, input_row.get(source, 0)))

    return normalized


def _build_feature_frame(input_row):
    normalized = _canonicalize_input(input_row)
    frame = pd.DataFrame([normalized])
    if "Gender" in frame.columns:
        frame = pd.get_dummies(frame, columns=["Gender"], drop_first=False)
    frame = frame.select_dtypes(include=["int64", "float64", "bool"]).astype(float)
    return frame


def _align(frame, feature_names):
    aligned = frame.copy()
    for feature in feature_names:
        if feature not in aligned.columns:
            aligned[feature] = 0.0
    return aligned.reindex(columns=feature_names, fill_value=0.0).astype(float)


def _legacy_department_risk_label(value):
    label = str(value or "High").strip()
    if label == "Moderate":
        return "Medium"
    return label


def _build_legacy_department_frame(input_row):
    frame = pd.DataFrame([{
        "Age": _safe_int(input_row.get("Age", input_row.get("age")), 0),
        "Gender": input_row.get("Gender", input_row.get("gender", "Female")) or "Female",
        "Systolic_BP": _safe_float(input_row.get("Systolic_BP", input_row.get("systolic_bp")), 120.0),
        "Heart_Rate": _safe_float(input_row.get("Heart_Rate", input_row.get("heart_rate")), 80.0),
        "Temperature": _safe_float(input_row.get("Temperature", input_row.get("temperature")), 37.0),
        "Oxygen": _safe_float(input_row.get("Oxygen", input_row.get("oxygen")), 97.0),
        "Risk": _legacy_department_risk_label(input_row.get("Risk", input_row.get("risk", "High"))),
    }])

    for source, target in SYMPTOM_ALIASES.items():
        frame[source] = _safe_bool(input_row.get(source, input_row.get(target, 0)))

    for source, target in HISTORY_ALIASES.items():
        frame[source] = _safe_bool(input_row.get(source, input_row.get(target, 0)))

    frame = pd.get_dummies(frame, columns=["Gender"], drop_first=True)
    frame = pd.get_dummies(frame, columns=["Risk"], drop_first=True)
    return frame


@lru_cache(maxsize=1)
def _risk_bundle():
    return (
        joblib.load(ML_DIR / "risk_model.pkl"),
        joblib.load(ML_DIR / "risk_features.pkl"),
    )


@lru_cache(maxsize=1)
def _department_bundle():
    model = joblib.load(LEGACY_DEPARTMENT_DIR / "department_model.pkl")
    if hasattr(model, "n_jobs"):
        model.n_jobs = 1
    return (
        model,
        joblib.load(LEGACY_DEPARTMENT_DIR / "department_model_features.pkl"),
    )


@lru_cache(maxsize=1)
def _condition_bundle():
    return (
        joblib.load(ML_DIR / "condition_model.pkl"),
        joblib.load(ML_DIR / "condition_features.pkl"),
        joblib.load(ML_DIR / "condition_labels.pkl"),
    )


def predict_risk(input_row):
    model, features = _risk_bundle()
    frame = _align(_build_feature_frame(input_row), features)
    prediction = model.predict(frame)[0]
    probabilities = model.predict_proba(frame)[0]
    confidence = max(float(prob) for prob in probabilities)

    return {
        "Risk": str(prediction),
        "Confidence": round(confidence * 100, 2),
        "Probabilities": {
            str(label): round(float(prob) * 100, 2)
            for label, prob in zip(model.classes_, probabilities)
        },
    }


def predict_department(input_row):
    model, features = _department_bundle()
    frame = _align(_build_legacy_department_frame(input_row), features)
    prediction = model.predict(frame)[0]
    probabilities = model.predict_proba(frame)[0]
    confidence = max(float(prob) for prob in probabilities)

    return {
        "Department": str(prediction),
        "Confidence": round(confidence * 100, 2),
        "Probabilities": {
            str(label): round(float(prob) * 100, 2)
            for label, prob in zip(model.classes_, probabilities)
        },
    }


def predict_conditions(input_row, threshold=0.45, top_n=5):
    model, features, labels = _condition_bundle()
    frame = _align(_build_feature_frame(input_row), features)
    predictions = model.predict(frame)[0]
    probabilities = model.predict_proba(frame)

    results = []
    for idx, label in enumerate(labels):
        probability = float(probabilities[0][idx]) if getattr(probabilities, "ndim", 1) == 2 else float(probabilities[idx][0][1])
        if int(predictions[idx]) == 1 or probability >= threshold:
            results.append(
                {
                    "condition": str(label),
                    "confidence": round(probability * 100, 1),
                }
            )

    results.sort(key=lambda item: item["confidence"], reverse=True)
    return results[:top_n]
