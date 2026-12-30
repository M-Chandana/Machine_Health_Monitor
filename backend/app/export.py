import csv
import io
from datetime import timedelta

from flask import Blueprint, Response, abort, request

from .models import Alert
from .permissions import role_required
from .timeutil import to_iso, utcnow

bp = Blueprint("export", __name__)

MAX_DAYS = 365
COLUMNS = {
    "Machine": lambda alert: alert.machine.name,
    "Measure": lambda alert: alert.metric,
    "Value": lambda alert: alert.value,
    "Severity": lambda alert: alert.severity,
    "Status": lambda alert: alert.status,
    "Started (UTC)": lambda alert: to_iso(alert.created_at),
    "Closed (UTC)": lambda alert: to_iso(alert.resolved_at),
    "Assigned to": lambda alert: alert.assignee.email if alert.assignee else None,
    "Escalated (UTC)": lambda alert: to_iso(alert.escalated_at),
    "Acknowledged by": lambda alert: alert.acknowledger.email if alert.acknowledger else None,
    "Acknowledged (UTC)": lambda alert: to_iso(alert.acknowledged_at),
    "Note": lambda alert: alert.note,
}


def safe_cell(value):
    """Stop spreadsheets from running text that someone typed as a formula."""
    if isinstance(value, str) and value.startswith(("=", "+", "-", "@", "\t", "\r")):
        return "'" + value
    return value


@bp.get("/alerts/export")
@role_required("manager")
def export_alerts():
    days = request.args.get("days", 30, type=int)
    if not 1 <= days <= MAX_DAYS:
        abort(400, description=f"days must be between 1 and {MAX_DAYS}.")
    since = utcnow() - timedelta(days=days)
    alerts = Alert.query.filter(Alert.created_at >= since).order_by(Alert.created_at.desc())

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(COLUMNS)
    for alert in alerts:
        writer.writerow(safe_cell(read(alert)) for read in COLUMNS.values())
    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=alerts.csv"},
    )
