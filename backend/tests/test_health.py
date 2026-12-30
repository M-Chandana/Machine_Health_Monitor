import pytest

from app import create_app


def test_health(client):
    assert client.get("/health").json == {"status": "ok"}


def test_app_refuses_to_start_without_secrets():
    with pytest.raises(RuntimeError, match="JWT_SECRET_KEY"):
        create_app({"JWT_SECRET_KEY": None})
