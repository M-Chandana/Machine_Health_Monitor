from flask import Blueprint, abort
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    get_jwt_identity,
    jwt_required,
)

from .errors import json_object
from .extensions import db
from .models import User
from .permissions import role_required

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


@bp.post("/refresh")
@jwt_required(refresh=True)
def refresh():
    user = db.session.get(User, int(get_jwt_identity()))
    if not user:
        abort(401, description="This account no longer exists.")
    return {"access_token": access_token_for(user)}


@bp.get("/operators")
@role_required("manager")
def list_operators():
    """The people an alert can be assigned to."""
    return [user.to_dict() for user in User.query.filter_by(role="operator").order_by(User.email)]
