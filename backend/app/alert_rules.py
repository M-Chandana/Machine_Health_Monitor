"""Alert rules. Limits are demo values, not safety limits for real equipment."""

LIMITS = {
    "temperature": {"warning": 75, "critical": 90},
    "pressure": {"warning": 8, "critical": 10},
    "vibration": {"warning": 4.5, "critical": 7},
}


def level(metric, value):
    if value > LIMITS[metric]["critical"]:
        return "critical"
    if value > LIMITS[metric]["warning"]:
        return "warning"
    return None
