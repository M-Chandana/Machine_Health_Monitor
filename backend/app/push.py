"""Send alert notifications through Expo, which passes them to FCM and APNs."""
import requests
from flask import current_app

from .extensions import db, socketio
from .models import Device

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"
BATCH_SIZE = 100


def build_messages(alert, tokens):
    title = f"{alert['severity'].capitalize()}: {alert['machine_name']}"
    body = f"{alert['metric'].capitalize()} is {alert['value']:g}"
    return [
        {
            "to": token,
            "title": title,
            "body": body,
            "priority": "high",
            "channelId": "alerts",
            "data": {"alertId": alert["id"], "machineId": alert["machine_id"]},
        }
        for token in tokens
    ]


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


def push_alert(alert):
    """Notify every registered phone without delaying the sensor request."""
    if not current_app.config["PUSH_ENABLED"]:
        return
    tokens = [device.push_token for device in Device.query]
    if not tokens:
        return
    app = current_app._get_current_object()

    def run():
        with app.app_context():
            try:
                deliver(build_messages(alert, tokens))
            except (requests.RequestException, KeyError, ValueError):
                app.logger.exception("Could not send push notifications")

    socketio.start_background_task(run)
