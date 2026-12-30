import secrets
from pathlib import Path

from flask import Blueprint, abort, current_app, request, send_from_directory
from flask_jwt_extended import get_jwt_identity, jwt_required

from .extensions import db, socketio
from .models import Alert, AlertPhoto
from .permissions import role_required
from .timeutil import utcnow

bp = Blueprint("photos", __name__)

MAX_PHOTOS = 5
SIGNATURES = {b"\xff\xd8\xff": "jpg", b"\x89PNG\r\n\x1a\n": "png"}


def image_type(content):
    """Look at the content itself, because names and headers can be wrong or faked."""
    for signature, extension in SIGNATURES.items():
        if content.startswith(signature):
            return extension
    return None


@bp.post("/alerts/<int:alert_id>/photos")
@role_required("operator")
def add_photo(alert_id):
    alert = db.session.get(Alert, alert_id)
    if not alert:
        abort(404, description="Alert not found.")
    if len(alert.photos) >= MAX_PHOTOS:
        abort(409, description=f"An alert can have at most {MAX_PHOTOS} photos.")
    upload = request.files.get("photo")
    content = upload.read() if upload else b""
    extension = image_type(content)
    if not extension:
        abort(400, description="Send a JPEG or PNG photo.")

    folder = Path(current_app.config["UPLOAD_DIR"])
    folder.mkdir(parents=True, exist_ok=True)
    filename = f"{secrets.token_hex(16)}.{extension}"
    (folder / filename).write_bytes(content)
    alert.photos.append(
        AlertPhoto(uploaded_by=int(get_jwt_identity()), filename=filename, created_at=utcnow())
    )
    db.session.commit()
    body = alert.to_dict()
    socketio.emit("alert", body)
    return body, 201


@bp.get("/photos/<int:photo_id>")
@jwt_required()
def get_photo(photo_id):
    photo = db.session.get(AlertPhoto, photo_id)
    if not photo:
        abort(404, description="Photo not found.")
    # A photo never changes, so phones may keep their copy.
    return send_from_directory(current_app.config["UPLOAD_DIR"], photo.filename, max_age=86400)
