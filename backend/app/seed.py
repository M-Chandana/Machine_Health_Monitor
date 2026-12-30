import click

from .extensions import db
from .models import Machine, User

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


def seed_machines():
    if Machine.query.count():
        return False
    db.session.add_all(Machine(name=name, location=location) for name, location in MACHINES)
    db.session.commit()
    return True


def seed_users(password):
    if User.query.count():
        return False
    for role in ("operator", "manager"):
        user = User(email=f"{role}@example.com", role=role)
        user.set_password(password)
        db.session.add(user)
    db.session.commit()
    return True


def register(app):
    @app.cli.command("seed")
    @click.option("--password", default="demo1234", help="Password for the demo users.")
    def seed(password):
        """Fill an empty database with demo data."""
        click.echo("Machines added" if seed_machines() else "Machines already exist")
        click.echo("Users added" if seed_users(password) else "Users already exist")
