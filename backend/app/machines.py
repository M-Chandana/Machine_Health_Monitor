from datetime import timedelta

from flask import Blueprint, abort, request
from flask_jwt_extended import jwt_required

from .downsample import average_into_buckets
from .errors import json_object
from .extensions import db
from .limits import DEFAULT_LIMITS, all_custom_limits, limits_for, parse_limits, save_limits
from .models import Alert, Machine, Reading
from .permissions import role_required
from .timeutil import utcnow

bp = Blueprint("machines", __name__, url_prefix="/machines")

RANGES = {
    "15m": timedelta(minutes=15),
    "1h": timedelta(hours=1),
    "24h": timedelta(hours=24),
}
MAX_CHART_POINTS = 300
SILENT_AFTER = timedelta(seconds=30)


def machine_status(latest, severities, now):
    """Critical comes first. A silent machine is never reported as warning or normal."""
    if "critical" in severities:
        return "critical"
    if latest is None or now - latest.recorded_at > SILENT_AFTER:
        return "no_data"
    return "warning" if severities else "normal"


def machines_with_latest_reading():
    newest = db.aliased(Reading)
    latest_id = (
        db.select(newest.id)
        .where(newest.machine_id == Machine.id)
        .order_by(newest.recorded_at.desc())
        .limit(1)
        .scalar_subquery()
    )
    query = db.select(Machine, Reading).outerjoin(Reading, Reading.id == latest_id)
    return db.session.execute(query.order_by(Machine.id)).all()


@bp.get("")
@jwt_required()
def list_machines():
    now = utcnow()
    open_severities = {}
    for alert in Alert.query.filter_by(status="active"):
        open_severities.setdefault(alert.machine_id, set()).add(alert.severity)
    custom_limits = all_custom_limits()
    return [
        {
            "id": machine.id,
            "name": machine.name,
            "location": machine.location,
            "status": machine_status(reading, open_severities.get(machine.id, set()), now),
            "limits": {**DEFAULT_LIMITS, **custom_limits.get(machine.id, {})},
            "latest": reading.to_dict() if reading else None,
        }
        for machine, reading in machines_with_latest_reading()
    ]


@bp.get("/<int:machine_id>/readings")
@jwt_required()
def reading_history(machine_id):
    span = RANGES.get(request.args.get("range", "1h"))
    if not span:
        abort(400, description=f"range must be one of: {', '.join(RANGES)}.")
    if not db.session.get(Machine, machine_id):
        abort(404, description="Machine not found.")
    start = utcnow() - span
    rows = db.session.execute(
        db.select(Reading.recorded_at, Reading.temperature, Reading.pressure, Reading.vibration)
        .where(Reading.machine_id == machine_id, Reading.recorded_at >= start)
        .order_by(Reading.recorded_at)
    )
    return average_into_buckets(rows, start, span, MAX_CHART_POINTS)


@bp.put("/<int:machine_id>/limits")
@role_required("manager")
def change_limits(machine_id):
    if not db.session.get(Machine, machine_id):
        abort(404, description="Machine not found.")
    try:
        limits = parse_limits(json_object())
    except ValueError as error:
        abort(400, description=str(error))
    save_limits(machine_id, limits)
    return limits_for(machine_id)
