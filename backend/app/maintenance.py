from datetime import date, timedelta

from flask import Blueprint, abort
from flask_jwt_extended import get_jwt_identity, jwt_required

from .errors import json_object
from .extensions import db
from .models import Machine, MaintenanceTask
from .permissions import role_required
from .push import notify
from .timeutil import utcnow

bp = Blueprint("maintenance", __name__, url_prefix="/maintenance")

REMIND_BEFORE = timedelta(days=1)
MAX_INTERVAL_DAYS = 730
MAX_TITLE_LENGTH = 120


def parse_date(value):
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError):
        abort(400, description="due_on must be a date such as 2026-01-31.")


@bp.get("")
@jwt_required()
def list_tasks():
    tasks = MaintenanceTask.query.order_by(MaintenanceTask.due_on, MaintenanceTask.id)
    return [task.to_dict() for task in tasks]


@bp.post("")
@role_required("manager")
def add_task():
    body = json_object()
    title = body.get("title")
    title = title.strip() if isinstance(title, str) else ""
    if not title or len(title) > MAX_TITLE_LENGTH:
        abort(400, description=f"Enter a task of up to {MAX_TITLE_LENGTH} characters.")
    interval = body.get("interval_days")
    if type(interval) is not int or not 1 <= interval <= MAX_INTERVAL_DAYS:
        abort(400, description=f"Repeat every 1 to {MAX_INTERVAL_DAYS} days.")
    machine_id = body.get("machine_id")
    if type(machine_id) is not int or not db.session.get(Machine, machine_id):
        abort(404, description="Machine not found.")

    due_on = utcnow().date() + timedelta(days=interval)
    if body.get("due_on") is not None:
        due_on = parse_date(body["due_on"])
    task = MaintenanceTask(
        machine_id=machine_id, title=title, interval_days=interval, due_on=due_on
    )
    db.session.add(task)
    db.session.commit()
    return task.to_dict(), 201


@bp.delete("/<int:task_id>")
@role_required("manager")
def remove_task(task_id):
    task = db.session.get(MaintenanceTask, task_id)
    if not task:
        abort(404, description="Task not found.")
    db.session.delete(task)
    db.session.commit()
    return "", 204


@bp.post("/<int:task_id>/done")
@role_required("operator")
def complete_task(task_id):
    """Mark the task done for the given due date and plan the next one.

    Sending the due date means a double tap, or two people, cannot skip a whole period.
    """
    due_on = parse_date(json_object().get("due_on"))
    task = db.session.get(MaintenanceTask, task_id)
    if not task:
        abort(404, description="Task not found.")
    now = utcnow()
    result = db.session.execute(
        db.update(MaintenanceTask)
        .where(MaintenanceTask.id == task_id, MaintenanceTask.due_on == due_on)
        .values(
            due_on=now.date() + timedelta(days=task.interval_days),
            done_at=now,
            done_by=int(get_jwt_identity()),
        )
    )
    db.session.commit()
    if result.rowcount == 0:
        abort(409, description="This was already marked as done.")
    db.session.refresh(task)
    return task.to_dict()


def remind_due(today=None):
    """Notify operators from the day before a task is due. Each due date only once."""
    today = today or utcnow().date()
    tasks = MaintenanceTask.query.filter(
        MaintenanceTask.due_on <= today + REMIND_BEFORE,
        db.or_(
            MaintenanceTask.reminded_for.is_(None),
            MaintenanceTask.reminded_for != MaintenanceTask.due_on,
        ),
    ).all()
    for task in tasks:
        task.reminded_for = task.due_on
        db.session.commit()
        when = "overdue" if task.due_on < today else f"due {task.due_on:%d %b}"
        data = {"maintenanceId": task.id}
        notify(f"Maintenance {when}", f"{task.machine.name}: {task.title}", data, role="operator")
    return [task.id for task in tasks]
