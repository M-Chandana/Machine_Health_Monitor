from .escalation import escalate_overdue
from .extensions import db, socketio

CHECK_EVERY_SECONDS = 15


def start_worker(app):
    """Run regular checks in the background of the server process."""

    def loop():
        while True:
            socketio.sleep(CHECK_EVERY_SECONDS)
            with app.app_context():
                try:
                    escalate_overdue()
                except Exception:  # One failed check must not stop the later ones.
                    db.session.rollback()
                    app.logger.exception("A background check failed")

    socketio.start_background_task(loop)
