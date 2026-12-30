from flask import Blueprint, abort, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from .errors import json_object
from .extensions import db, socketio
from .models import Alert, User
from .permissions import role_required
from .push import notify_alert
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


@bp.put("/<int:alert_id>/assignee")
@role_required("manager")
def assign(alert_id):
    """Give an open alert to an operator. A user_id of null removes the assignment."""
    alert = db.session.get(Alert, alert_id)
    if not alert:
        abort(404, description="Alert not found.")
    if alert.status != "active":
        abort(409, description="This alert is already closed.")

    user_id = json_object().get("user_id")
    if user_id is not None:
        user = db.session.get(User, user_id) if type(user_id) is int else None
        if not user or user.role != "operator":
            abort(400, description="Choose an operator.")

    changed = alert.assigned_to != user_id
    alert.assigned_to = user_id
    db.session.commit()
    body = alert.to_dict()
    if changed:
        socketio.emit("alert", body)
        if user_id:
            notify_alert(body, title=f"Assigned to you: {body['machine_name']}", user_id=user_id)
    return body
