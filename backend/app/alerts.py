from flask import Blueprint, abort, request
from flask_jwt_extended import jwt_required

from .models import Alert

bp = Blueprint("alerts", __name__, url_prefix="/alerts")

MAX_ALERTS = 200


@bp.get("")
@jwt_required()
def list_alerts():
    query = Alert.query
    status = request.args.get("status")
    if status:
        if status not in ("active", "resolved"):
            abort(400, description="status must be active or resolved.")
        query = query.filter_by(status=status)
    newest_first = query.order_by(Alert.created_at.desc(), Alert.id.desc())
    return [alert.to_dict() for alert in newest_first.limit(MAX_ALERTS)]
