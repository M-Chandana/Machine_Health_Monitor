from .escalation import escalate_overdue
from .extensions import db, socketio
from .maintenance import remind_due

CHECK_EVERY_SECONDS = 15


def start_worker(app):
    """Run regular checks in the background of the server process."""

    def loop():
        while True:
            socketio.sleep(CHECK_EVERY_SECONDS)
            with app.app_context():
                for check in (escalate_overdue, remind_due):
                    try:
                        check()
                    except Exception:  # One failed check must not stop the others.
                        db.session.rollback()
                        app.logger.exception("A background check failed")

    socketio.start_background_task(loop)
