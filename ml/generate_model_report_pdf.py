from pathlib import Path

import joblib
import pandas as pd
from PIL import Image, ImageDraw, ImageFont
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    hamming_loss,
)

from pipeline_utils import (
    BASE_DIR,
    align_feature_frame,
    build_feature_frame,
    grouped_holdout,
    parse_condition_list,
)


REPORT_PATH = BASE_DIR / "model_reports.pdf"
REPO_ROOT = BASE_DIR.parent
LEGACY_DEPARTMENT_DIR = REPO_ROOT / "Triage" / "login" / "D"

PAGE_WIDTH = 1654
PAGE_HEIGHT = 2339
MARGIN = 80

LEGACY_SYMPTOM_ALIASES = {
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

LEGACY_HISTORY_ALIASES = {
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


def _load_font(size, mono=False):
    candidates = []
    if mono:
        candidates.extend(
            [
                "C:/Windows/Fonts/consola.ttf",
                "C:/Windows/Fonts/cour.ttf",
                "C:/Windows/Fonts/lucon.ttf",
            ]
        )
    else:
        candidates.extend(
            [
                "C:/Windows/Fonts/arial.ttf",
                "C:/Windows/Fonts/calibri.ttf",
                "C:/Windows/Fonts/tahoma.ttf",
            ]
        )
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


TITLE_FONT = _load_font(40)
SUBTITLE_FONT = _load_font(24)
BODY_FONT = _load_font(24)
SMALL_FONT = _load_font(20)
MONO_FONT = _load_font(21, mono=True)


def _new_page(title, subtitle=None):
    page = Image.new("RGB", (PAGE_WIDTH, PAGE_HEIGHT), "white")
    draw = ImageDraw.Draw(page)
    draw.text((MARGIN, MARGIN), title, fill="black", font=TITLE_FONT)
    y = MARGIN + 70
    if subtitle:
        draw.text((MARGIN, y), subtitle, fill=(70, 70, 70), font=SUBTITLE_FONT)
        y += 55
    return page, draw, y + 10


def _line_height(font):
    bbox = font.getbbox("Ag")
    return (bbox[3] - bbox[1]) + 8


def _draw_lines(draw, x, y, lines, font=BODY_FONT, fill="black"):
    for line in lines:
        draw.text((x, y), line, fill=fill, font=font)
        y += _line_height(font)
    return y


def _restore_legacy_department_frame(df):
    frame = pd.DataFrame(
        {
            "Age": df["Age"].astype(int),
            "Gender": df["Gender"].fillna("Female"),
            "Systolic_BP": df["Systolic_BP"].fillna(120.0),
            "Heart_Rate": df["Heart_Rate"].fillna(80.0),
            "Temperature": df["Temperature"].fillna(37.0),
            "Oxygen": df["Oxygen"].fillna(97.0),
            "Risk": df["Risk"].replace({"Moderate": "Medium"}).fillna("High"),
        }
    )

    for legacy_name, source_name in LEGACY_SYMPTOM_ALIASES.items():
        frame[legacy_name] = df[source_name].fillna(0).astype(int)

    for legacy_name, source_name in LEGACY_HISTORY_ALIASES.items():
        frame[legacy_name] = df[source_name].fillna(0).astype(int)

    frame = pd.get_dummies(frame, columns=["Gender"], drop_first=True)
    frame = pd.get_dummies(frame, columns=["Risk"], drop_first=True)
    return frame


def _risk_results():
    df = pd.read_csv(BASE_DIR / "risk_dataset.csv")
    _, test_idx = grouped_holdout(df)
    test_df = df.iloc[test_idx].reset_index(drop=True)
    features = joblib.load(BASE_DIR / "risk_features.pkl")
    model = joblib.load(BASE_DIR / "risk_model.pkl")

    X = align_feature_frame(build_feature_frame(test_df, task="risk"), features)
    y_true = test_df["Risk"]
    y_pred = model.predict(X)
    labels = list(model.classes_)
    return {
        "name": "Risk Model",
        "artifact": str(BASE_DIR / "risk_model.pkl"),
        "dataset": str(BASE_DIR / "risk_dataset.csv"),
        "labels": labels,
        "cm": confusion_matrix(y_true, y_pred, labels=labels),
        "metrics": {
            "accuracy": accuracy_score(y_true, y_pred),
            "macro_f1": f1_score(y_true, y_pred, average="macro"),
            "weighted_f1": f1_score(y_true, y_pred, average="weighted"),
        },
        "report": pd.DataFrame(
            classification_report(y_true, y_pred, output_dict=True, zero_division=0)
        ).transpose().reset_index().rename(columns={"index": "label"}),
    }


def _department_results():
    df = pd.read_csv(BASE_DIR / "department_dataset.csv")
    _, test_idx = grouped_holdout(df)
    test_df = df.iloc[test_idx].reset_index(drop=True)
    model = joblib.load(LEGACY_DEPARTMENT_DIR / "department_model.pkl")
    if hasattr(model, "n_jobs"):
        model.n_jobs = 1
    features = joblib.load(LEGACY_DEPARTMENT_DIR / "department_model_features.pkl")

    X = align_feature_frame(_restore_legacy_department_frame(test_df), features)
    y_true = test_df["Department"]
    y_pred = model.predict(X)
    labels = list(model.classes_)
    return {
        "name": "Department Model (Legacy)",
        "artifact": str(LEGACY_DEPARTMENT_DIR / "department_model.pkl"),
        "dataset": str(BASE_DIR / "department_dataset.csv"),
        "labels": labels,
        "cm": confusion_matrix(y_true, y_pred, labels=labels),
        "metrics": {
            "accuracy": accuracy_score(y_true, y_pred),
            "macro_f1": f1_score(y_true, y_pred, average="macro"),
            "weighted_f1": f1_score(y_true, y_pred, average="weighted"),
        },
        "report": pd.DataFrame(
            classification_report(y_true, y_pred, output_dict=True, zero_division=0)
        ).transpose().reset_index().rename(columns={"index": "label"}),
    }


def _condition_results():
    df = pd.read_csv(BASE_DIR / "condition_dataset.csv")
    _, test_idx = grouped_holdout(df)
    test_df = df.iloc[test_idx].reset_index(drop=True)

    model = joblib.load(BASE_DIR / "condition_model.pkl")
    features = joblib.load(BASE_DIR / "condition_features.pkl")
    labels = joblib.load(BASE_DIR / "condition_labels.pkl")

    X = align_feature_frame(build_feature_frame(test_df, task="condition"), features)
    parsed = test_df["Predicted_Conditions"].apply(parse_condition_list)
    y_true = pd.DataFrame(index=test_df.index)
    for label in labels:
        y_true[label] = parsed.apply(
            lambda conditions: int(any(item["condition"] == label for item in conditions))
        )
    y_pred = pd.DataFrame(model.predict(X), columns=labels, index=test_df.index)

    report = pd.DataFrame(
        classification_report(
            y_true.values,
            y_pred.values,
            target_names=labels,
            output_dict=True,
            zero_division=0,
        )
    ).transpose().reset_index().rename(columns={"index": "label"})

    label_confusions = []
    for label in labels:
        cm = confusion_matrix(y_true[label], y_pred[label], labels=[0, 1])
        label_confusions.append(
            {
                "label": label,
                "tn": int(cm[0, 0]),
                "fp": int(cm[0, 1]),
                "fn": int(cm[1, 0]),
                "tp": int(cm[1, 1]),
                "f1_score": float(report.loc[report["label"] == label, "f1-score"].iloc[0]),
                "support": int(report.loc[report["label"] == label, "support"].iloc[0]),
            }
        )

    return {
        "name": "Condition Model",
        "artifact": str(BASE_DIR / "condition_model.pkl"),
        "dataset": str(BASE_DIR / "condition_dataset.csv"),
        "micro_cm": confusion_matrix(y_true.values.ravel(), y_pred.values.ravel(), labels=[0, 1]),
        "metrics": {
            "micro_f1": f1_score(y_true.values, y_pred.values, average="micro", zero_division=0),
            "macro_f1": f1_score(y_true.values, y_pred.values, average="macro", zero_division=0),
            "samples_f1": f1_score(y_true.values, y_pred.values, average="samples", zero_division=0),
            "exact_match": float((y_true.values == y_pred.values).all(axis=1).mean()),
            "hamming_loss": hamming_loss(y_true.values, y_pred.values),
        },
        "report": report,
        "label_confusions": pd.DataFrame(label_confusions),
    }


def _draw_confusion_matrix(page, draw, x, y, cm, labels, title, area_width=760, area_height=760):
    draw.text((x, y), title, fill="black", font=SUBTITLE_FONT)
    y += 50
    n = len(labels)
    cell = min((area_width - 160) // max(n, 1), (area_height - 160) // max(n, 1))
    grid_x = x + 130
    grid_y = y + 70
    max_val = max(int(cm.max()), 1)

    for idx, label in enumerate(labels):
        draw.text((grid_x + idx * cell + 10, grid_y - 35), str(label)[:12], fill="black", font=SMALL_FONT)
        draw.text((x, grid_y + idx * cell + 10), str(label)[:12], fill="black", font=SMALL_FONT)

    for i in range(n):
        for j in range(n):
            value = int(cm[i, j])
            shade = int(255 - (value / max_val) * 170)
            color = (shade, shade, 255)
            left = grid_x + j * cell
            top = grid_y + i * cell
            draw.rectangle([left, top, left + cell, top + cell], fill=color, outline="black", width=1)
            text = str(value)
            bbox = draw.textbbox((0, 0), text, font=SMALL_FONT)
            tw = bbox[2] - bbox[0]
            th = bbox[3] - bbox[1]
            draw.text((left + (cell - tw) / 2, top + (cell - th) / 2), text, fill="black", font=SMALL_FONT)


def _render_table_lines(headers, rows, widths):
    def fmt(values):
        cells = []
        for value, width in zip(values, widths):
            text = str(value)
            if len(text) > width:
                text = text[: width - 1] + "."
            cells.append(text.ljust(width))
        return "  ".join(cells)

    lines = [fmt(headers), fmt(["-" * min(width, len(header)) for header, width in zip(headers, widths)])]
    for row in rows:
        lines.append(fmt(row))
    return lines


def _add_table_pages(images, title, subtitle, headers, rows, widths, rows_per_page=55):
    start = 0
    while start < len(rows):
        chunk = rows[start : start + rows_per_page]
        page, draw, y = _new_page(title, subtitle)
        lines = _render_table_lines(headers, chunk, widths)
        _draw_lines(draw, MARGIN, y + 10, lines, font=MONO_FONT)
        images.append(page)
        start += rows_per_page


def _summary_page(risk, department, condition):
    page, draw, y = _new_page("Model Evaluation Report", "Currently used project models")
    lines = [
        f"Risk model       : {Path(risk['artifact']).name}",
        f"Department model : {Path(department['artifact']).name} (legacy)",
        f"Condition model  : {Path(condition['artifact']).name}",
        "",
        f"Risk accuracy / macro F1            : {risk['metrics']['accuracy']:.4f} / {risk['metrics']['macro_f1']:.4f}",
        f"Department accuracy / macro F1      : {department['metrics']['accuracy']:.4f} / {department['metrics']['macro_f1']:.4f}",
        f"Condition micro F1 / exact match    : {condition['metrics']['micro_f1']:.4f} / {condition['metrics']['exact_match']:.4f}",
        f"Condition macro F1 / hamming loss   : {condition['metrics']['macro_f1']:.4f} / {condition['metrics']['hamming_loss']:.4f}",
        "",
        f"Risk dataset       : {Path(risk['dataset']).name}",
        f"Department dataset : {Path(department['dataset']).name}",
        f"Condition dataset  : {Path(condition['dataset']).name}",
        "",
        "Notes:",
        "- The department section uses the legacy model currently wired under Triage/login/D.",
        "- The condition model is multi-label, so its confusion matrix is micro-aggregated over 0/1 label decisions.",
    ]
    _draw_lines(draw, MARGIN, y + 20, lines, font=BODY_FONT)
    return page


def _classification_overview_page(result):
    page, draw, y = _new_page(result["name"], Path(result["artifact"]).name)
    lines = [
        f"Artifact     : {result['artifact']}",
        f"Dataset      : {result['dataset']}",
        f"Accuracy     : {result['metrics']['accuracy']:.4f}",
        f"Macro F1     : {result['metrics']['macro_f1']:.4f}",
        f"Weighted F1  : {result['metrics']['weighted_f1']:.4f}",
        f"Class Count  : {len(result['labels'])}",
    ]
    _draw_lines(draw, MARGIN, y + 20, lines, font=BODY_FONT)
    _draw_confusion_matrix(page, draw, MARGIN, y + 240, result["cm"], result["labels"], "Confusion Matrix")
    return page


def _condition_overview_page(result):
    page, draw, y = _new_page(result["name"], Path(result["artifact"]).name)
    lines = [
        f"Artifact      : {result['artifact']}",
        f"Dataset       : {result['dataset']}",
        f"Micro F1      : {result['metrics']['micro_f1']:.4f}",
        f"Macro F1      : {result['metrics']['macro_f1']:.4f}",
        f"Samples F1    : {result['metrics']['samples_f1']:.4f}",
        f"Exact Match   : {result['metrics']['exact_match']:.4f}",
        f"Hamming Loss  : {result['metrics']['hamming_loss']:.4f}",
        f"Label Count   : {len(result['label_confusions'])}",
    ]
    _draw_lines(draw, MARGIN, y + 20, lines, font=BODY_FONT)
    _draw_confusion_matrix(
        page,
        draw,
        MARGIN,
        y + 280,
        result["micro_cm"],
        ["0", "1"],
        "Micro-Aggregated Confusion Matrix",
        area_width=500,
        area_height=500,
    )
    return page


def main():
    risk = _risk_results()
    department = _department_results()
    condition = _condition_results()

    images = [
        _summary_page(risk, department, condition),
        _classification_overview_page(risk),
        _classification_overview_page(department),
        _condition_overview_page(condition),
    ]

    risk_report = risk["report"][["label", "precision", "recall", "f1-score", "support"]].copy()
    risk_rows = [
        [
            row["label"],
            f"{float(row['precision']):.4f}" if pd.notna(row["precision"]) else "",
            f"{float(row['recall']):.4f}" if pd.notna(row["recall"]) else "",
            f"{float(row['f1-score']):.4f}" if pd.notna(row["f1-score"]) else "",
            int(float(row["support"])) if pd.notna(row["support"]) else "",
        ]
        for _, row in risk_report.iterrows()
    ]
    _add_table_pages(
        images,
        "Risk Model Classification Report",
        "Holdout split metrics",
        ["label", "precision", "recall", "f1-score", "support"],
        risk_rows,
        [22, 12, 12, 12, 10],
        rows_per_page=28,
    )

    dept_report = department["report"][["label", "precision", "recall", "f1-score", "support"]].copy()
    dept_rows = [
        [
            row["label"],
            f"{float(row['precision']):.4f}" if pd.notna(row["precision"]) else "",
            f"{float(row['recall']):.4f}" if pd.notna(row["recall"]) else "",
            f"{float(row['f1-score']):.4f}" if pd.notna(row["f1-score"]) else "",
            int(float(row["support"])) if pd.notna(row["support"]) else "",
        ]
        for _, row in dept_report.iterrows()
    ]
    _add_table_pages(
        images,
        "Department Model Classification Report",
        "Legacy model evaluated on the current department dataset holdout split",
        ["label", "precision", "recall", "f1-score", "support"],
        dept_rows,
        [22, 12, 12, 12, 10],
        rows_per_page=28,
    )

    cond_report = condition["report"]
    cond_top = cond_report[cond_report["label"].isin(condition["label_confusions"]["label"])][
        ["label", "precision", "recall", "f1-score", "support"]
    ].sort_values(["support", "f1-score"], ascending=[False, False]).head(26)
    cond_rows = [
        [
            row["label"],
            f"{float(row['precision']):.4f}",
            f"{float(row['recall']):.4f}",
            f"{float(row['f1-score']):.4f}",
            int(float(row["support"])),
        ]
        for _, row in cond_top.iterrows()
    ]
    _add_table_pages(
        images,
        "Condition Model Per-Label Report",
        "Top labels by holdout support",
        ["label", "precision", "recall", "f1-score", "support"],
        cond_rows,
        [34, 12, 12, 12, 10],
        rows_per_page=26,
    )

    cond_worst = condition["label_confusions"].sort_values(["f1_score", "support"], ascending=[True, False]).head(26)
    worst_rows = [
        [
            row["label"],
            row["tn"],
            row["fp"],
            row["fn"],
            row["tp"],
            f"{float(row['f1_score']):.4f}",
        ]
        for _, row in cond_worst.iterrows()
    ]
    _add_table_pages(
        images,
        "Condition Model Lowest-F1 Labels",
        "Per-label confusion counts to highlight error hotspots",
        ["label", "tn", "fp", "fn", "tp", "f1"],
        worst_rows,
        [34, 7, 7, 7, 7, 10],
        rows_per_page=26,
    )

    first, rest = images[0], images[1:]
    first.save(REPORT_PATH, save_all=True, append_images=rest, resolution=100.0)
    print(f"Saved PDF report to {REPORT_PATH}")


if __name__ == "__main__":
    main()
