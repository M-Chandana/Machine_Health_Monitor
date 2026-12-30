from flask import Flask
from flask_cors import CORS

from . import (  # noqa: F401
    alerts,
    analytics,
    auth,
    devices,
    errors,
    export,
    health,
    labels,
    machines,
    maintenance,
    models,
    photos,
    readings,
    seed,
    sockets,
)
from .config import load_config, require_secrets
from .extensions import db, jwt, socketio
from .upgrade import add_missing_columns


def create_app(overrides=None):
    app = Flask(__name__)
    app.config.update(load_config())
    app.config.update(overrides or {})
    require_secrets(app.config)

    db.init_app(app)
    jwt.init_app(app)
    CORS(app, origins=app.config["CORS_ORIGINS"])
    # Phones send the server's own address as origin. Sockets are protected by the
    # access token, not by cookies, so the origin does not need to be checked.
    socketio.init_app(app, cors_allowed_origins="*")

    errors.register(app)
    app.register_blueprint(health.bp)
    app.register_blueprint(auth.bp)
    app.register_blueprint(machines.bp)
    app.register_blueprint(alerts.bp)
    app.register_blueprint(analytics.bp)
    app.register_blueprint(devices.bp)
    app.register_blueprint(export.bp)
    app.register_blueprint(maintenance.bp)
    app.register_blueprint(photos.bp)
    app.register_blueprint(readings.bp)

    seed.register(app)
    labels.register(app)

    with app.app_context():
        db.create_all()
        add_missing_columns()
    return app
