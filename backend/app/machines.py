from flask import Blueprint
from flask_jwt_extended import jwt_required

from .extensions import db
from .models import Machine, Reading

bp = Blueprint("machines", __name__, url_prefix="/machines")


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
    return [
        {
            "id": machine.id,
            "name": machine.name,
            "location": machine.location,
            "latest": reading.to_dict() if reading else None,
        }
        for machine, reading in machines_with_latest_reading()
    ]
