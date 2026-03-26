# =============================================================
# Vital Parameter Analysis Utility
# Clinical ranges based on NMC (National Medical Commission)
# and standard Indian hospital triage protocols
# =============================================================

VITAL_RANGES = {
    "heart_rate": {
        "unit": "bpm",
        "ranges": [
            {"min": 0,   "max": 39,  "status": "critical", "label": "Severe Bradycardia",  "color": "#ef4444"},
            {"min": 40,  "max": 49,  "status": "warning",  "label": "Bradycardia",         "color": "#f59e0b"},
            {"min": 50,  "max": 59,  "status": "warning",  "label": "Low Normal",           "color": "#eab308"},
            {"min": 60,  "max": 100, "status": "normal",   "label": "Normal",               "color": "#22c55e"},
            {"min": 101, "max": 119, "status": "warning",  "label": "Tachycardia",          "color": "#f59e0b"},
            {"min": 120, "max": 139, "status": "warning",  "label": "High Tachycardia",     "color": "#f97316"},
            {"min": 140, "max": 999, "status": "critical", "label": "Severe Tachycardia",   "color": "#ef4444"},
        ]
    },
    "oxygen": {
        "unit": "%",
        "ranges": [
            {"min": 0,   "max": 84,  "status": "critical", "label": "Severe Hypoxia",      "color": "#ef4444"},
            {"min": 85,  "max": 89,  "status": "critical", "label": "Hypoxia",              "color": "#ef4444"},
            {"min": 90,  "max": 93,  "status": "warning",  "label": "Mild Hypoxia",         "color": "#f59e0b"},
            {"min": 94,  "max": 100, "status": "normal",   "label": "Normal",               "color": "#22c55e"},
        ]
    },
    "temperature": {
        "unit": "°C",
        "ranges": [
            {"min": 0,    "max": 34.9, "status": "critical", "label": "Severe Hypothermia", "color": "#ef4444"},
            {"min": 35.0, "max": 36.0, "status": "warning",  "label": "Hypothermia",        "color": "#f59e0b"},
            {"min": 36.1, "max": 37.2, "status": "normal",   "label": "Normal",             "color": "#22c55e"},
            {"min": 37.3, "max": 38.0, "status": "warning",  "label": "Low-Grade Fever",    "color": "#eab308"},
            {"min": 38.1, "max": 39.0, "status": "warning",  "label": "Fever",              "color": "#f59e0b"},
            {"min": 39.1, "max": 40.0, "status": "critical", "label": "High Fever",         "color": "#f97316"},
            {"min": 40.1, "max": 99.0, "status": "critical", "label": "Hyperpyrexia",       "color": "#ef4444"},
        ]
    },
    "systolic_bp": {
        "unit": "mmHg",
        "ranges": [
            {"min": 0,   "max": 79,  "status": "critical", "label": "Severe Hypotension",   "color": "#ef4444"},
            {"min": 80,  "max": 89,  "status": "warning",  "label": "Hypotension",           "color": "#f59e0b"},
            {"min": 90,  "max": 120, "status": "normal",   "label": "Normal",                "color": "#22c55e"},
            {"min": 121, "max": 139, "status": "warning",  "label": "Elevated",              "color": "#eab308"},
            {"min": 140, "max": 159, "status": "warning",  "label": "Hypertension Stage 1",  "color": "#f59e0b"},
            {"min": 160, "max": 179, "status": "critical", "label": "Hypertension Stage 2",  "color": "#f97316"},
            {"min": 180, "max": 999, "status": "critical", "label": "Hypertensive Crisis",   "color": "#ef4444"},
        ]
    },
    "diastolic_bp": {
        "unit": "mmHg",
        "ranges": [
            {"min": 0,   "max": 49,  "status": "critical", "label": "Severe Hypotension",   "color": "#ef4444"},
            {"min": 50,  "max": 59,  "status": "warning",  "label": "Low",                   "color": "#f59e0b"},
            {"min": 60,  "max": 80,  "status": "normal",   "label": "Normal",                "color": "#22c55e"},
            {"min": 81,  "max": 89,  "status": "warning",  "label": "Elevated",              "color": "#eab308"},
            {"min": 90,  "max": 99,  "status": "warning",  "label": "High",                  "color": "#f59e0b"},
            {"min": 100, "max": 109, "status": "critical", "label": "Hypertension Stage 2",  "color": "#f97316"},
            {"min": 110, "max": 999, "status": "critical", "label": "Hypertensive Crisis",   "color": "#ef4444"},
        ]
    },
}


def analyze_vital(vital_name, value):
    """
    Analyze a single vital parameter against clinical ranges.

    Args:
        vital_name: one of 'heart_rate', 'oxygen', 'temperature', 'systolic_bp', 'diastolic_bp'
        value: numeric value of the vital

    Returns:
        dict with keys: value, unit, status, label, color
        Returns None if vital_name is not recognized or value is None.
    """
    if value is None or vital_name not in VITAL_RANGES:
        return None

    config = VITAL_RANGES[vital_name]
    value = float(value)

    for r in config["ranges"]:
        if r["min"] <= value <= r["max"]:
            return {
                "value": value,
                "unit": config["unit"],
                "status": r["status"],
                "label": r["label"],
                "color": r["color"],
            }

    # Fallback if value is out of all defined ranges
    return {
        "value": value,
        "unit": config["unit"],
        "status": "unknown",
        "label": "Out of Range",
        "color": "#6b7280",
    }


def analyze_all_vitals(heart_rate=None, oxygen=None, temperature=None,
                       systolic_bp=None, diastolic_bp=None):
    """
    Analyze all vitals at once. Returns a dict keyed by vital name.
    Only includes vitals that have a non-None value.
    """
    result = {}
    vitals = {
        "heart_rate": heart_rate,
        "oxygen": oxygen,
        "temperature": temperature,
        "systolic_bp": systolic_bp,
        "diastolic_bp": diastolic_bp,
    }
    for name, val in vitals.items():
        if val is not None:
            analysis = analyze_vital(name, val)
            if analysis:
                result[name] = analysis
    return result


def get_overall_status(vital_analysis):
    """
    Given the output of analyze_all_vitals(), return the worst status
    across all vitals: 'critical' > 'warning' > 'normal'.
    """
    if not vital_analysis:
        return "normal"

    statuses = [v.get("status", "normal") for v in vital_analysis.values()]

    if "critical" in statuses:
        return "critical"
    if "warning" in statuses:
        return "warning"
    return "normal"
