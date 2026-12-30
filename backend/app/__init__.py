from flask import Flask

from . import alerts, analytics, auth, devices, errors, health, machines, models, readings, seed  # noqa: F401
from .config import load_config, require_secrets
from .extensions import db, jwt


def create_app(overrides=None):
    app = Flask(__name__)
    app.config.update(load_config())
    app.config.update(overrides or {})
    require_secrets(app.config)

    db.init_app(app)
    jwt.init_app(app)

    errors.register(app)
    app.register_blueprint(health.bp)
    app.register_blueprint(auth.bp)
    app.register_blueprint(machines.bp)
    app.register_blueprint(alerts.bp)
    app.register_blueprint(analytics.bp)
    app.register_blueprint(devices.bp)
    app.register_blueprint(readings.bp)

    seed.register(app)

    with app.app_context():
        db.create_all()
    return app
