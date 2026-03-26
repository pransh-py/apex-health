import ast
import json
import random
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    f1_score,
    hamming_loss,
)
from sklearn.model_selection import GroupKFold, GroupShuffleSplit


SEED = 42
BASE_DIR = Path(__file__).resolve().parent

RISK_LABELS = ["Low", "Moderate", "High"]

DEPARTMENTS = [
    "Emergency",
    "General_Medicine",
    "Cardiology",
    "Neurology",
    "Pulmonology",
    "Gastroenterology",
    "Orthopedics",
    "Pediatrics",
    "Nephrology",
    "Endocrinology",
]

SYMPTOM_FIELDS = [
    "chest_pain",
    "severe_breathlessness",
    "sudden_confusion",
    "stroke_symptoms",
    "seizure",
    "severe_trauma",
    "uncontrolled_bleeding",
    "loss_of_consciousness",
    "severe_allergic_reaction",
    "persistent_fever",
    "vomiting",
    "moderate_abdominal_pain",
    "persistent_cough",
    "moderate_breathlessness",
    "severe_headache",
    "dizziness",
    "dehydration",
    "palpitations",
    "migraine",
    "mild_headache",
    "sore_throat",
    "runny_nose",
    "mild_cough",
    "fatigue",
    "body_ache",
    "mild_abdominal_pain",
    "skin_rash",
    "mild_back_pain",
    "mild_joint_pain",
]

HISTORY_FIELDS = [
    "diabetes",
    "hypertension",
    "heart_disease",
    "asthma",
    "chronic_kidney_disease",
    "previous_stroke",
    "smoker",
    "obese",
    "previous_heart_attack",
    "previous_hospitalization",
]

TASK_DROP_COLUMNS = {
    "risk": {
        "Risk",
        "Risk_Score",
        "Risk_Confidence",
        "Top_Factors",
        "Department",
        "Department_Confidence",
        "Predicted_Conditions",
        "Primary_Department",
        "Primary_Conditions",
        "Profile",
    },
    "department": {
        "Department",
        "Department_Confidence",
        "Predicted_Conditions",
        "Primary_Department",
        "Primary_Conditions",
        "Profile",
        "Risk",
        "Risk_Score",
        "Risk_Confidence",
        "Top_Factors",
    },
    "condition": {
        "Predicted_Conditions",
        "Primary_Department",
        "Primary_Conditions",
        "Profile",
        "Risk",
        "Risk_Score",
        "Risk_Confidence",
        "Top_Factors",
        "Department",
        "Department_Confidence",
    },
}


def set_seed(seed=SEED):
    random.seed(seed)
    np.random.seed(seed)


def write_json(path, payload):
    Path(path).write_text(json.dumps(payload, indent=2), encoding="utf-8")


def read_csv(name):
    return pd.read_csv(BASE_DIR / name)


def parse_condition_list(value):
    if isinstance(value, list):
        return value
    if pd.isna(value):
        return []
    if isinstance(value, str):
        parsed = ast.literal_eval(value)
        return parsed if isinstance(parsed, list) else []
    return []


def build_feature_frame(df, task):
    frame = df.copy()

    if "Gender" in frame.columns:
        frame = pd.get_dummies(frame, columns=["Gender"], drop_first=False)

    drop_cols = set(TASK_DROP_COLUMNS[task])
    drop_cols.update({"Patient_ID", "Time"})
    feature_frame = frame.drop(columns=[c for c in drop_cols if c in frame.columns])
    feature_frame = feature_frame.select_dtypes(include=["int64", "float64", "bool"])
    feature_frame = feature_frame.astype(float)
    feature_frame = feature_frame.fillna(feature_frame.median(numeric_only=True))
    return feature_frame


def align_feature_frame(df, feature_names):
    frame = df.copy()
    missing = [c for c in feature_names if c not in frame.columns]
    for col in missing:
        frame[col] = 0.0
    return frame.reindex(columns=feature_names, fill_value=0.0).astype(float)


def grouped_holdout(df, test_size=0.2, seed=SEED):
    splitter = GroupShuffleSplit(n_splits=1, test_size=test_size, random_state=seed)
    train_idx, test_idx = next(splitter.split(df, groups=df["Patient_ID"]))
    return train_idx, test_idx


def grouped_cv(df, n_splits=4):
    return GroupKFold(n_splits=n_splits)


def summarize_classification(y_true, y_pred):
    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "macro_f1": float(f1_score(y_true, y_pred, average="macro")),
        "weighted_f1": float(f1_score(y_true, y_pred, average="weighted")),
        "report": classification_report(y_true, y_pred, output_dict=True, zero_division=0),
    }


def summarize_multilabel(y_true, y_pred, label_names):
    return {
        "micro_f1": float(f1_score(y_true, y_pred, average="micro", zero_division=0)),
        "macro_f1": float(f1_score(y_true, y_pred, average="macro", zero_division=0)),
        "samples_f1": float(f1_score(y_true, y_pred, average="samples", zero_division=0)),
        "hamming_loss": float(hamming_loss(y_true, y_pred)),
        "exact_match": float((y_true == y_pred).all(axis=1).mean()),
        "report": classification_report(
            y_true,
            y_pred,
            target_names=label_names,
            output_dict=True,
            zero_division=0,
        ),
    }


def save_model_bundle(model, model_path, feature_names, feature_path, metrics, metrics_path):
    joblib.dump(model, BASE_DIR / model_path)
    joblib.dump(list(feature_names), BASE_DIR / feature_path)
    write_json(BASE_DIR / metrics_path, metrics)
