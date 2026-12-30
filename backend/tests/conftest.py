import shutil
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app  # noqa: E402
from app.extensions import db  # noqa: E402
from app.seed import seed_machines, seed_users  # noqa: E402

API_KEY = "test-sensor-key"


def make_app(database):
    return create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": f"sqlite:///{database.as_posix()}",
            "JWT_SECRET_KEY": "test-secret-that-is-long-enough-for-hs256",
            "SENSOR_API_KEY": API_KEY,
            "PUSH_ENABLED": False,
            "UPLOAD_DIR": str(database.parent / "uploads"),
        }
    )


@pytest.fixture(scope="session")
def seeded_database(tmp_path_factory):
    """Seed once per run, because hashing passwords is slow. Each test gets a copy."""
    path = tmp_path_factory.mktemp("seed") / "seeded.db"
    app = make_app(path)
    with app.app_context():
        seed_machines()
        seed_users("demo1234")
        db.session.remove()
        db.engine.dispose()
    return path


@pytest.fixture
def app(seeded_database, tmp_path):
    shutil.copy(seeded_database, tmp_path / "test.db")
    app = make_app(tmp_path / "test.db")
    yield app
    with app.app_context():
        db.session.remove()
        db.engine.dispose()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def login(client):
    def _login(role="operator"):
        response = client.post(
            "/auth/login", json={"email": f"{role}@example.com", "password": "demo1234"}
        )
        return response.json

    return _login


@pytest.fixture
def headers(login):
    def _headers(role="operator"):
        return {"Authorization": f"Bearer {login(role)['access_token']}"}

    return _headers


@pytest.fixture
def send(client):
    """Send one reading. Unset measures use safe values; `ago` is in seconds."""
    from datetime import timedelta

    from app.timeutil import to_iso, utcnow

    def _send(machine_id=1, ago=0, **values):
        body = {"machine_id": machine_id, "temperature": 60, "pressure": 6, "vibration": 2}
        body["recorded_at"] = to_iso(utcnow() - timedelta(seconds=ago))
        return client.post("/readings", json={**body, **values}, headers={"X-API-Key": API_KEY})

    return _send


@pytest.fixture
def alert_id(client, headers, send):
    """An open temperature warning on machine 1."""
    for ago in (100, 98, 96):
        send(ago=ago, temperature=80)
    return client.get("/alerts", headers=headers()).json[0]["id"]
