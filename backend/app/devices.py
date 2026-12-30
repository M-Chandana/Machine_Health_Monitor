from flask import Blueprint, abort
from flask_jwt_extended import get_jwt_identity, jwt_required

from .errors import json_object
from .extensions import db
from .models import Device

bp = Blueprint("devices", __name__, url_prefix="/devices")


def push_token_from_body():
    token = json_object().get("push_token")
    if not isinstance(token, str) or not token.startswith("ExponentPushToken["):
        abort(400, description="A valid push_token is required.")
    return token


@bp.post("")
@jwt_required()
def register_device():
    token = push_token_from_body()
    device = Device.query.filter_by(push_token=token).first() or Device(push_token=token)
    # A shared phone belongs to whoever signed in last.
    device.user_id = int(get_jwt_identity())
    db.session.add(device)
    db.session.commit()
    return "", 204


@bp.delete("")
@jwt_required()
def remove_device():
    Device.query.filter_by(
        push_token=push_token_from_body(), user_id=int(get_jwt_identity())
    ).delete()
    db.session.commit()
    return "", 204
