import random
from datetime import timedelta

import click

from .extensions import db
from .models import Alert, Machine, MaintenanceTask, Reading, User
from .timeutil import utcnow

MACHINES = [
    ("CNC Mill 1", "Hall A"),
    ("CNC Mill 2", "Hall A"),
    ("Hydraulic Press", "Hall A"),
    ("Air Compressor", "Utility Room"),
    ("Cooling Pump", "Utility Room"),
    ("Conveyor Motor", "Hall B"),
    ("Packaging Unit", "Hall B"),
    ("Injection Moulder", "Hall C"),
]

DEMO_USERS = [
    ("operator@example.com", "operator"),
    ("manager@example.com", "manager"),
    ("operator2@example.com", "operator"),
]
MAINTENANCE = [
    ("Change coolant", 90, 21),
    ("Check spindle bearings", 60, 9),
    ("Replace hydraulic oil", 180, -2),
    ("Clean air filter", 14, 0),
    ("Inspect pump seals", 30, 3),
    ("Check belt tension", 30, 12),
    ("Lubricate guide rails", 14, 6),
    ("Clean mould surfaces", 7, 1),
]

HISTORY = timedelta(days=7)
HISTORY_STEP = timedelta(minutes=2)
# The last hour is denser. Next to live readings, a slow pace would look like silence.
RECENT = timedelta(hours=1)
RECENT_STEP = timedelta(seconds=20)
SPIKE_READINGS = 6
NORMAL = {"temperature": (60, 2.5), "pressure": (6, 0.3), "vibration": (2, 0.3)}
SPIKES = {
    ("temperature", "warning"): 82,
    ("temperature", "critical"): 96,
    ("pressure", "warning"): 9,
    ("vibration", "critical"): 8.2,
}
NOTES = {
    "temperature": "Cleaned the cooling fan filter.",
    "pressure": "Adjusted the relief valve.",
    "vibration": "Tightened the mounting bolts.",
}


def seed_machines():
    if Machine.query.count():
        return False
    db.session.add_all(Machine(name=name, location=location) for name, location in MACHINES)
    db.session.commit()
    return True


def seed_users(password):
    existing = {email for (email,) in db.session.query(User.email)}
    added = 0
    for email, role in DEMO_USERS:
        if email not in existing:
            user = User(email=email, role=role)
            user.set_password(password)
            db.session.add(user)
            added += 1
    db.session.commit()
    return added > 0


def seed_maintenance():
    """Plan demo tasks, including one overdue and one due today."""
    if MaintenanceTask.query.first():
        return False
    today = utcnow().date()
    machines = Machine.query.order_by(Machine.id).all()
    for machine, (title, interval, due_in) in zip(machines, MAINTENANCE):
        due_on = today + timedelta(days=due_in)
        db.session.add(
            MaintenanceTask(
                machine_id=machine.id, title=title, interval_days=interval, due_on=due_on
            )
        )
    db.session.commit()
    return True


def normal_values(rng):
    return {
        metric: round(rng.gauss(mean, spread), 2) for metric, (mean, spread) in NORMAL.items()
    }


def machine_history(machine_id, now, rng, operator_id):
    """Build past readings with a few spikes, and one closed alert for each spike."""
    count = (HISTORY - RECENT) // HISTORY_STEP
    readings, alerts = [], []
    # Later machines spike more often, so the analytics screen has something to compare.
    chance = 0.0004 * machine_id
    spike, remaining = None, 0
    for index in range(count):
        time = now - HISTORY + index * HISTORY_STEP
        if remaining == 0 and count - index > 2 * SPIKE_READINGS and rng.random() < chance:
            spike, remaining = rng.choice(list(SPIKES)), SPIKE_READINGS
            alerts.append(
                {
                    "machine_id": machine_id,
                    "metric": spike[0],
                    "severity": spike[1],
                    "value": SPIKES[spike],
                    "status": "resolved",
                    "created_at": time + 2 * HISTORY_STEP,
                    "resolved_at": time + (SPIKE_READINGS + 1) * HISTORY_STEP,
                    "acknowledged_by": operator_id,
                    "acknowledged_at": time + 4 * HISTORY_STEP,
                    "note": NOTES[spike[0]],
                }
            )
        values = normal_values(rng)
        if remaining:
            values[spike[0]] = SPIKES[spike]
            remaining -= 1
        readings.append({"machine_id": machine_id, "recorded_at": time, **values})
    for index in range(RECENT // RECENT_STEP + 1):
        time = now - RECENT + index * RECENT_STEP
        readings.append({"machine_id": machine_id, "recorded_at": time, **normal_values(rng)})
    return readings, alerts


def seed_history(rng=None):
    """Add a week of past data, so charts and analytics are useful from the start."""
    if Reading.query.first():
        return False
    rng = rng or random.Random()
    now = utcnow()
    operator = User.query.filter_by(role="operator").first()
    for machine in Machine.query.all():
        readings, alerts = machine_history(machine.id, now, rng, operator.id)
        db.session.execute(db.insert(Reading), readings)
        if alerts:
            db.session.execute(db.insert(Alert), alerts)
    db.session.commit()
    return True


def register(app):
    @app.cli.command("seed")
    @click.option("--password", default="demo1234", help="Password for the demo users.")
    def seed(password):
        """Fill an empty database with demo data."""
        click.echo("Machines added" if seed_machines() else "Machines already exist")
        click.echo("Users added" if seed_users(password) else "Users already exist")
        click.echo("Maintenance added" if seed_maintenance() else "Maintenance already exists")
        click.echo("History added" if seed_history() else "Readings already exist")
