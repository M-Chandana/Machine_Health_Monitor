from werkzeug.security import check_password_hash, generate_password_hash

from .extensions import db
from .timeutil import to_iso

ROLES = ("operator", "manager")


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.Enum(*ROLES, name="user_role"), nullable=False)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {"id": self.id, "email": self.email, "role": self.role}


class Machine(db.Model):
    __tablename__ = "machines"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), unique=True, nullable=False)
    location = db.Column(db.String(120), nullable=False)


class Reading(db.Model):
    __tablename__ = "readings"
    __table_args__ = (db.Index("ix_readings_machine_time", "machine_id", "recorded_at"),)

    id = db.Column(db.Integer, primary_key=True)
    machine_id = db.Column(db.ForeignKey("machines.id"), nullable=False)
    temperature = db.Column(db.Float, nullable=False)
    pressure = db.Column(db.Float, nullable=False)
    vibration = db.Column(db.Float, nullable=False)
    recorded_at = db.Column(db.DateTime, nullable=False)

    def to_dict(self):
        return {
            "machine_id": self.machine_id,
            "temperature": self.temperature,
            "pressure": self.pressure,
            "vibration": self.vibration,
            "recorded_at": to_iso(self.recorded_at),
        }
