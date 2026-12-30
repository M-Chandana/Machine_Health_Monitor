"""Alert limits. The defaults are demo values, not safety limits for real equipment."""
import math

from .extensions import db
from .models import MachineLimit

DEFAULT_LIMITS = {
    "temperature": {"warning": 75, "critical": 90},
    "pressure": {"warning": 8, "critical": 10},
    "vibration": {"warning": 4.5, "critical": 7},
}


def all_custom_limits(machine_id=None):
    query = MachineLimit.query
    if machine_id is not None:
        query = query.filter_by(machine_id=machine_id)
    custom = {}
    for row in query:
        custom.setdefault(row.machine_id, {})[row.metric] = {
            "warning": row.warning,
            "critical": row.critical,
        }
    return custom


def limits_for(machine_id):
    return {**DEFAULT_LIMITS, **all_custom_limits(machine_id).get(machine_id, {})}


def parse_limits(body):
    """Return clean limits for every measure, or raise ValueError with a clear reason."""
    parsed = {}
    for metric in DEFAULT_LIMITS:
        pair = body.get(metric)
        if not isinstance(pair, dict):
            raise ValueError(f"{metric} needs a warning and a critical limit.")
        values = [pair.get("warning"), pair.get("critical")]
        for value in values:
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                raise ValueError(f"{metric} limits must be numbers.")
            if not math.isfinite(value) or value <= 0:
                raise ValueError(f"{metric} limits must be above zero.")
        if values[0] >= values[1]:
            raise ValueError(f"The {metric} warning limit must be below the critical limit.")
        parsed[metric] = {"warning": float(values[0]), "critical": float(values[1])}
    return parsed


def save_limits(machine_id, limits):
    for metric, pair in limits.items():
        db.session.merge(MachineLimit(machine_id=machine_id, metric=metric, **pair))
    db.session.commit()
