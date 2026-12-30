from flask import Blueprint, abort, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from .errors import json_object
from .extensions import db, socketio
from .models import Alert
from .permissions import role_required
from .timeutil import utcnow

bp = Blueprint("alerts", __name__, url_prefix="/alerts")

MAX_ALERTS = 200
MAX_NOTE_LENGTH = 500


@bp.get("")
@jwt_required()
def list_alerts():
    query = Alert.query
    status = request.args.get("status")
    if status:
        if status not in ("active", "resolved"):
            abort(400, description="status must be active or resolved.")
        query = query.filter_by(status=status)
    newest_first = query.order_by(Alert.created_at.desc(), Alert.id.desc())
    return [alert.to_dict() for alert in newest_first.limit(MAX_ALERTS)]


@bp.post("/<int:alert_id>/ack")
@role_required("operator")
def acknowledge(alert_id):
    note = json_object().get("note")
    if note is not None and not isinstance(note, str):
        abort(400, description="note must be text.")
    note = (note or "").strip() or None
    if note and len(note) > MAX_NOTE_LENGTH:
        abort(400, description=f"note can have at most {MAX_NOTE_LENGTH} characters.")

    user_id = int(get_jwt_identity())
    # One conditional update, so two people acknowledging together cannot both win.
    result = db.session.execute(
        db.update(Alert)
        .where(Alert.id == alert_id, Alert.acknowledged_by.is_(None))
        .values(acknowledged_by=user_id, acknowledged_at=utcnow(), note=note)
    )
    db.session.commit()

    alert = db.session.get(Alert, alert_id)
    if not alert:
        abort(404, description="Alert not found.")
    if result.rowcount == 0 and alert.acknowledged_by != user_id:
        return {"error": "Someone else already acknowledged this.", "alert": alert.to_dict()}, 409
    if result.rowcount:
        socketio.emit("alert", alert.to_dict())
    return alert.to_dict()
