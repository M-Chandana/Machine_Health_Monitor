from flask import Blueprint, abort

from .errors import json_object
from .extensions import db
from .models import Machine, Reading
from .permissions import sensor_key_required
from .timeutil import utcnow

bp = Blueprint("readings", __name__)


@bp.post("/readings")
@sensor_key_required
def receive_reading():
    body = json_object()
    machine = db.session.get(Machine, body.get("machine_id") or 0)
    if not machine:
        abort(404, description="Machine not found.")
    reading = Reading(
        machine_id=machine.id,
        temperature=body.get("temperature"),
        pressure=body.get("pressure"),
        vibration=body.get("vibration"),
        recorded_at=utcnow(),
    )
    db.session.add(reading)
    db.session.commit()
    return reading.to_dict(), 201
