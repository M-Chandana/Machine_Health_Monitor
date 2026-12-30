from flask import Blueprint, abort
from flask_jwt_extended import create_access_token, create_refresh_token

from .errors import json_object
from .models import User

bp = Blueprint("auth", __name__, url_prefix="/auth")


def access_token_for(user):
    return create_access_token(identity=str(user.id), additional_claims={"role": user.role})


@bp.post("/login")
def login():
    body = json_object()
    email, password = body.get("email"), body.get("password")
    if not isinstance(email, str) or not isinstance(password, str):
        abort(400, description="Email and password are required.")

    user = User.query.filter_by(email=email.strip().lower()).first()
    if not user or not user.check_password(password):
        abort(401, description="Email or password is incorrect.")

    return {
        "access_token": access_token_for(user),
        "refresh_token": create_refresh_token(identity=str(user.id)),
        "user": user.to_dict(),
    }
