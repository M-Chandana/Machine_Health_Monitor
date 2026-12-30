from flask import jsonify, request
from werkzeug.exceptions import HTTPException


def register(app):
    @app.errorhandler(HTTPException)
    def http_error(error):
        return jsonify(error=error.description), error.code


def json_object():
    """Return the request body as a dict, or an empty dict if it is anything else."""
    body = request.get_json(silent=True)
    return body if isinstance(body, dict) else {}
