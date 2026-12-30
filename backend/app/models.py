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


class Alert(db.Model):
    __tablename__ = "alerts"
    # The database itself guarantees one open alert per machine and measure.
    __table_args__ = (
        db.Index(
            "uq_alerts_one_active",
            "machine_id",
            "metric",
            unique=True,
            sqlite_where=db.text("status = 'active'"),
            postgresql_where=db.text("status = 'active'"),
        ),
        db.Index("ix_alerts_created", "created_at"),
    )

    id = db.Column(db.Integer, primary_key=True)
    machine_id = db.Column(db.ForeignKey("machines.id"), nullable=False)
    metric = db.Column(db.String(20), nullable=False)
    value = db.Column(db.Float, nullable=False)
    severity = db.Column(db.Enum("warning", "critical", name="alert_severity"), nullable=False)
    status = db.Column(
        db.Enum("active", "resolved", name="alert_status"), nullable=False, default="active"
    )
    created_at = db.Column(db.DateTime, nullable=False)
    resolved_at = db.Column(db.DateTime)
    acknowledged_by = db.Column(db.ForeignKey("users.id"))
    acknowledged_at = db.Column(db.DateTime)
    note = db.Column(db.String(500))
    assigned_to = db.Column(db.ForeignKey("users.id"))
    escalated_at = db.Column(db.DateTime)

    machine = db.relationship(Machine, lazy="joined")
    acknowledger = db.relationship(User, lazy="joined", foreign_keys=[acknowledged_by])
    assignee = db.relationship(User, lazy="joined", foreign_keys=[assigned_to])
    photos = db.relationship("AlertPhoto", lazy="selectin", order_by="AlertPhoto.id")

    def to_dict(self):
        return {
            "id": self.id,
            "machine_id": self.machine_id,
            "machine_name": self.machine.name,
            "metric": self.metric,
            "value": self.value,
            "severity": self.severity,
            "status": self.status,
            "created_at": to_iso(self.created_at),
            "resolved_at": to_iso(self.resolved_at),
            "acknowledged_by": self.acknowledger.email if self.acknowledger else None,
            "acknowledged_at": to_iso(self.acknowledged_at),
            "note": self.note,
            "assigned_to": self.assignee.email if self.assignee else None,
            "escalated_at": to_iso(self.escalated_at),
            "photo_ids": [photo.id for photo in self.photos],
        }


class Device(db.Model):
    """A phone that receives push notifications while its user is signed in."""

    __tablename__ = "devices"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.ForeignKey("users.id"), nullable=False)
    push_token = db.Column(db.String(255), unique=True, nullable=False)


class MachineLimit(db.Model):
    """Limits a manager chose for one machine. Measures without a row use the defaults."""

    __tablename__ = "machine_limits"

    machine_id = db.Column(db.ForeignKey("machines.id"), primary_key=True)
    metric = db.Column(db.String(20), primary_key=True)
    warning = db.Column(db.Float, nullable=False)
    critical = db.Column(db.Float, nullable=False)


class AlertPhoto(db.Model):
    __tablename__ = "alert_photos"

    id = db.Column(db.Integer, primary_key=True)
    alert_id = db.Column(db.ForeignKey("alerts.id"), nullable=False, index=True)
    uploaded_by = db.Column(db.ForeignKey("users.id"), nullable=False)
    filename = db.Column(db.String(60), unique=True, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False)


class MaintenanceTask(db.Model):
    """Regular service work on a machine. Dates are UTC days."""

    __tablename__ = "maintenance_tasks"

    id = db.Column(db.Integer, primary_key=True)
    machine_id = db.Column(db.ForeignKey("machines.id"), nullable=False, index=True)
    title = db.Column(db.String(120), nullable=False)
    interval_days = db.Column(db.Integer, nullable=False)
    due_on = db.Column(db.Date, nullable=False)
    done_at = db.Column(db.DateTime)
    done_by = db.Column(db.ForeignKey("users.id"))
    reminded_for = db.Column(db.Date)

    machine = db.relationship(Machine, lazy="joined")
    last_worker = db.relationship(User, lazy="joined")

    def to_dict(self):
        return {
            "id": self.id,
            "machine_id": self.machine_id,
            "machine_name": self.machine.name,
            "title": self.title,
            "interval_days": self.interval_days,
            "due_on": self.due_on.isoformat(),
            "done_at": to_iso(self.done_at),
            "done_by": self.last_worker.email if self.last_worker else None,
        }
