from datetime import timedelta

from flask import Blueprint, abort, request

from .downsample import METRICS
from .extensions import db
from .models import Alert, Machine, Reading
from .permissions import role_required
from .timeutil import utcnow

bp = Blueprint("analytics", __name__, url_prefix="/analytics")

MAX_DAYS = 30


def daily_figures(since, machine_id):
    day = db.func.date(Reading.recorded_at)
    columns = [day.label("day")]
    for metric in METRICS:
        column = getattr(Reading, metric)
        columns += [db.func.avg(column), db.func.max(column)]
    query = db.select(*columns).where(Reading.recorded_at >= since)
    if machine_id is not None:
        query = query.where(Reading.machine_id == machine_id)

    result = []
    for row in db.session.execute(query.group_by(day).order_by(day)):
        entry = {"date": str(row[0])}
        for index, metric in enumerate(METRICS):
            average, maximum = row[1 + 2 * index], row[2 + 2 * index]
            entry[metric] = {"average": round(average, 2), "maximum": round(maximum, 2)}
        result.append(entry)
    return result


def alerts_per_machine(since):
    in_period = db.and_(Alert.machine_id == Machine.id, Alert.created_at >= since)
    critical = db.func.sum(db.case((Alert.severity == "critical", 1), else_=0))
    total = db.func.count(Alert.id)
    query = (
        db.select(Machine.id, Machine.name, total, critical)
        .outerjoin(Alert, in_period)
        .group_by(Machine.id, Machine.name)
        .order_by(total.desc(), Machine.name)
    )
    return [
        {"machine_id": row[0], "machine_name": row[1], "total": row[2], "critical": row[3]}
        for row in db.session.execute(query)
    ]


@bp.get("/summary")
@role_required("manager")
def summary():
    """Daily averages and maximums. Days are UTC days."""
    days = request.args.get("days", 7, type=int)
    if not 1 <= days <= MAX_DAYS:
        abort(400, description=f"days must be between 1 and {MAX_DAYS}.")
    machine_id = request.args.get("machine_id", type=int)
    if machine_id is not None and not db.session.get(Machine, machine_id):
        abort(404, description="Machine not found.")

    midnight = utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    since = midnight - timedelta(days=days - 1)
    return {
        "days": days,
        "daily": daily_figures(since, machine_id),
        "alerts_per_machine": alerts_per_machine(since),
        "unacknowledged": Alert.query.filter_by(status="active", acknowledged_by=None).count(),
    }
