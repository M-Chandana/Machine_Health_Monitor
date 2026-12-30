from functools import wraps

from flask import abort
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
