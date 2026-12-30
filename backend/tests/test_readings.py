import pytest


def test_valid_reading_is_saved(send):
    response = send(temperature=61.5)
    assert response.status_code == 201
    assert response.json["temperature"] == 61.5


def test_reading_needs_the_sensor_key(client):
    assert client.post("/readings", json={}).status_code == 401
    assert client.post("/readings", json={}, headers={"X-API-Key": "bad"}).status_code == 401


@pytest.mark.parametrize(
    "bad",
    [
        {"temperature": "hot"},
        {"pressure": None},
        {"vibration": True},
        {"temperature": float("nan")},
        {"machine_id": "1"},
        {"recorded_at": "yesterday"},
        {"recorded_at": "2020-01-01T00:00:00"},
        {"recorded_at": 5},
        {"ago": -3600},
    ],
)
def test_bad_fields_are_rejected(send, bad):
    assert send(**bad).status_code == 400


def test_unknown_machine_is_rejected(send):
    assert send(machine_id=999).status_code == 404
