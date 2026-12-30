from flask import current_app
from flask_jwt_extended import decode_token
from flask_socketio import ConnectionRefusedError

from .extensions import socketio


@socketio.on("connect")
def connect(auth):
    """Accept only signed-in users, so every connected client may receive updates."""
    token = auth.get("token") if isinstance(auth, dict) else None
    try:
        claims = decode_token(token)
    except Exception:  # The token can be missing, malformed, expired or forged.
        current_app.logger.info("Refused a socket without a valid token")
        raise ConnectionRefusedError("unauthorized") from None
    if claims.get("type") != "access":
        raise ConnectionRefusedError("unauthorized")
