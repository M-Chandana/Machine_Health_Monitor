from flask import Flask

from . import errors, health, models, seed  # noqa: F401
from .config import load_config, require_secrets
from .extensions import db


def create_app(overrides=None):
    app = Flask(__name__)
    app.config.update(load_config())
    app.config.update(overrides or {})
    require_secrets(app.config)

    db.init_app(app)

    errors.register(app)
    app.register_blueprint(health.bp)

    seed.register(app)

    with app.app_context():
        db.create_all()
    return app
