from datetime import timedelta

from flask import Blueprint
from flask_jwt_extended import jwt_required

from .extensions import db
from .models import Alert, Machine, Reading
from .timeutil import utcnow

bp = Blueprint("machines", __name__, url_prefix="/machines")

SILENT_AFTER = timedelta(seconds=30)


def machine_status(latest, severities, now):
    """Critical comes first. A silent machine is never reported as warning or normal."""
    if "critical" in severities:
        return "critical"
    if latest is None or now - latest.recorded_at > SILENT_AFTER:
        return "no_data"
    return "warning" if severities else "normal"


def machines_with_latest_reading():
    latest_id = (
        db.select(Reading.id)
        .where(Reading.machine_id == Machine.id)
        .order_by(Reading.recorded_at.desc())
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
    return [
        {
            "id": machine.id,
            "name": machine.name,
            "location": machine.location,
            "status": machine_status(reading, open_severities.get(machine.id, set()), now),
            "latest": reading.to_dict() if reading else None,
        }
        for machine, reading in machines_with_latest_reading()
    ]
