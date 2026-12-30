from flask import current_app

from .extensions import db, socketio
from .models import Alert
from .push import notify_alert
from .timeutil import utcnow


def escalate_overdue(now=None):
    """Tell managers about open alerts nobody has acknowledged in time. Each one only once."""
    now = now or utcnow()
    waiting = (
        Alert.status == "active",
        Alert.acknowledged_by.is_(None),
        Alert.escalated_at.is_(None),
    )
    cutoff = now - current_app.config["ESCALATE_AFTER"]
    overdue = db.session.scalars(
        db.select(Alert.id).where(*waiting, Alert.created_at <= cutoff)
    ).all()

    escalated = []
    for alert_id in overdue:
        # Check again while updating, because someone may acknowledge at this moment.
        result = db.session.execute(
            db.update(Alert).where(Alert.id == alert_id, *waiting).values(escalated_at=now)
        )
        db.session.commit()
        if result.rowcount:
            body = db.session.get(Alert, alert_id).to_dict()
            socketio.emit("alert", body)
            notify_alert(body, title=f"No response yet: {body['machine_name']}", role="manager")
            escalated.append(alert_id)
    return escalated
