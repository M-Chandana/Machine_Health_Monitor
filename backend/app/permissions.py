import hmac
from functools import wraps

from flask import abort, current_app, request
from flask_jwt_extended import get_jwt, jwt_required


def role_required(role):
    """Allow only signed-in users with the given role."""

    def decorator(view):
        @wraps(view)
        @jwt_required()
        def wrapper(*args, **kwargs):
            if get_jwt().get("role") != role:
                abort(403, description=f"Only a {role} can do this.")
            return view(*args, **kwargs)

        return wrapper

    return decorator


def sensor_key_required(view):
    """Allow only devices that send the shared sensor key."""

    @wraps(view)
    def wrapper(*args, **kwargs):
        sent = request.headers.get("X-API-Key", "").encode()
        if not hmac.compare_digest(sent, current_app.config["SENSOR_API_KEY"].encode()):
            abort(401, description="A valid sensor key is required.")
        return view(*args, **kwargs)

    return wrapper
