import math
from datetime import timedelta

from flask import Blueprint, abort

from .alert_rules import evaluate
from .errors import json_object
from .extensions import db, socketio
from .models import Machine, Reading
from .permissions import sensor_key_required
from .push import notify_alert
from .timeutil import parse_iso, utcnow

bp = Blueprint("readings", __name__)

METRICS = ("temperature", "pressure", "vibration")
MAX_CLOCK_DRIFT = timedelta(minutes=1)


def is_number(value):
    return (
        isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)
    )


def parse_reading(body):
    """Check the body and return a Reading, or stop the request with a clear error."""
    machine_id = body.get("machine_id")
    if not isinstance(machine_id, int) or isinstance(machine_id, bool):
        abort(400, description="machine_id must be a whole number.")
    for metric in METRICS:
        if not is_number(body.get(metric)):
            abort(400, description=f"{metric} must be a number.")

    now = utcnow()
    recorded_at = now
    if body.get("recorded_at") is not None:
        try:
            recorded_at = parse_iso(body["recorded_at"])
        except (TypeError, ValueError):
            abort(400, description="recorded_at must be an ISO time with a timezone.")
        if recorded_at > now + MAX_CLOCK_DRIFT:
            abort(400, description="recorded_at is in the future.")

    if not db.session.get(Machine, machine_id):
        abort(404, description="Machine not found.")
    return Reading(
        machine_id=machine_id,
        recorded_at=recorded_at,
        **{metric: float(body[metric]) for metric in METRICS},
    )


@bp.post("/readings")
@sensor_key_required
def receive_reading():
    reading = parse_reading(json_object())
    db.session.add(reading)
    db.session.flush()
    changed_alerts = evaluate(reading, db.session)
    db.session.commit()
    body = reading.to_dict()
    socketio.emit("reading", body)
    for alert in changed_alerts:
        alert_body = alert.to_dict()
        socketio.emit("alert", alert_body)
        if alert.status == "active":
            notify_alert(alert_body)
    return body, 201
