"""Alert rules. Limits are demo values, not safety limits for real equipment."""
from .models import Alert, Reading

READINGS_TO_ALERT = 3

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


def sustained_level(metric, readings):
    """Return the level every one of the last few readings reached, if any."""
    if len(readings) < READINGS_TO_ALERT:
        return None
    levels = [level(metric, getattr(reading, metric)) for reading in readings]
    if None in levels:
        return None
    return "warning" if "warning" in levels else "critical"


def evaluate(reading, session):
    """Apply the rules to a newly saved reading and return the alerts that changed."""
    recent = (
        Reading.query.filter_by(machine_id=reading.machine_id)
        .order_by(Reading.recorded_at.desc(), Reading.id.desc())
        .limit(READINGS_TO_ALERT)
        .all()
    )
    open_alerts = {
        alert.metric: alert
        for alert in Alert.query.filter_by(machine_id=reading.machine_id, status="active")
    }
    changed = []
    for metric in LIMITS:
        severity = sustained_level(metric, recent)
        alert = open_alerts.get(metric)
        if alert:
            if severity == "critical" and alert.severity == "warning":
                alert.severity = "critical"
                alert.value = getattr(reading, metric)
                changed.append(alert)
        elif severity:
            alert = Alert(
                machine_id=reading.machine_id,
                metric=metric,
                value=getattr(reading, metric),
                severity=severity,
                created_at=reading.recorded_at,
            )
            session.add(alert)
            changed.append(alert)
    return changed
