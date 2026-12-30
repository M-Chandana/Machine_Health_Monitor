"""Times are stored as UTC without a timezone and sent to clients with a Z."""
from datetime import datetime, timezone


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def to_iso(value):
    return value.isoformat(timespec="milliseconds") + "Z" if value else None


def parse_iso(text):
    value = datetime.fromisoformat(text)
    if value.tzinfo is None:
        raise ValueError("a timezone is required")
    return value.astimezone(timezone.utc).replace(tzinfo=None)
