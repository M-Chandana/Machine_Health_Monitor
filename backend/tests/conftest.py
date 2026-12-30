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
