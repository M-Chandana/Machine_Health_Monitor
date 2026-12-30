from flask import Flask

from .config import load_config, require_secrets


def create_app(overrides=None):
    app = Flask(__name__)
    app.config.update(load_config())
    app.config.update(overrides or {})
    require_secrets(app.config)
    return app
