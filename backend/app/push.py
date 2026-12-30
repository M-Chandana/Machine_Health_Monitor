"""Send alert notifications through Expo, which passes them to FCM and APNs."""
import requests
from flask import current_app

from .extensions import db, socketio
from .models import Device, User

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"
BATCH_SIZE = 100


def deliver(messages):
    for start in range(0, len(messages), BATCH_SIZE):
        batch = messages[start : start + BATCH_SIZE]
        response = requests.post(EXPO_PUSH_URL, json=batch, timeout=10)
        response.raise_for_status()
        for message, ticket in zip(batch, response.json()["data"]):
            if ticket.get("status") == "ok":
                continue
            current_app.logger.warning("Push failed: %s", ticket.get("message"))
            if ticket.get("details", {}).get("error") == "DeviceNotRegistered":
                Device.query.filter_by(push_token=message["to"]).delete()
    db.session.commit()


def notify(title, body, data, role=None, user_id=None):
    """Notify phones without delaying the request. Choose a role or user, or reach everyone."""
    if not current_app.config["PUSH_ENABLED"]:
        return
    query = Device.query
    if role:
        query = query.join(User, User.id == Device.user_id).filter(User.role == role)
    if user_id:
        query = query.filter(Device.user_id == user_id)
    messages = [
        {
            "to": device.push_token,
            "title": title,
            "body": body,
            "priority": "high",
            "channelId": "alerts",
            "data": data,
        }
        for device in query
    ]
    if not messages:
        return
    app = current_app._get_current_object()

    def run():
        with app.app_context():
            try:
                deliver(messages)
            except (requests.RequestException, KeyError, ValueError):
                app.logger.exception("Could not send push notifications")

    socketio.start_background_task(run)


def notify_alert(alert, title=None, **recipients):
    notify(
        title or f"{alert['severity'].capitalize()}: {alert['machine_name']}",
        f"{alert['metric'].capitalize()} reached {alert['value']:g}",
        {"alertId": alert["id"], "machineId": alert["machine_id"]},
        **recipients,
    )
