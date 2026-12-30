import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app  # noqa: E402

API_KEY = "test-sensor-key"


@pytest.fixture
def app(tmp_path):
    return create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": f"sqlite:///{(tmp_path / 'test.db').as_posix()}",
            "JWT_SECRET_KEY": "test-secret-that-is-long-enough-for-hs256",
            "SENSOR_API_KEY": API_KEY,
            "PUSH_ENABLED": False,
        }
    )


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture(autouse=True)
def demo_data(app):
    from app.seed import seed_machines, seed_users

    with app.app_context():
        seed_machines()
        seed_users("demo1234")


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
