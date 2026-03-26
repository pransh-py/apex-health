"""
Vital Alert Thresholds — based on Indian clinical standards (NMC/MCI guidelines).
"""

ALERT_THRESHOLDS = {
    "heart_rate": {
        "critical_low": 40,
        "warning_low": 50,
        "warning_high": 120,
        "critical_high": 150,
        "unit": "bpm",
    },
    "oxygen": {
        "critical_low": 85,
        "warning_low": 92,
        "unit": "%",
    },
    "temperature": {
        "warning_low": 35.5,
        "critical_low": 35.0,
        "warning_high": 38.5,
        "critical_high": 40.0,
        "unit": "°C",
    },
    "systolic_bp": {
        "critical_low": 80,
        "warning_low": 90,
        "warning_high": 140,
        "critical_high": 180,
        "unit": "mmHg",
    },
}


def check_thresholds(vital_name, value):
    """
    Check a vital value against thresholds.

    Returns: (severity, message) or None if within normal range.
    severity: "critical" or "warning"
    """
    config = ALERT_THRESHOLDS.get(vital_name)
    if not config or value is None:
        return None

    unit = config.get("unit", "")
    label = vital_name.replace("_", " ").title()

    # Critical low
    if "critical_low" in config and value <= config["critical_low"]:
        return ("critical", f"{label} critically low at {value}{unit}")

    # Warning low
    if "warning_low" in config and value <= config["warning_low"]:
        return ("warning", f"{label} low at {value}{unit}")

    # Critical high
    if "critical_high" in config and value >= config["critical_high"]:
        return ("critical", f"{label} critically high at {value}{unit}")

    # Warning high
    if "warning_high" in config and value >= config["warning_high"]:
        return ("warning", f"{label} elevated at {value}{unit}")

    return None
