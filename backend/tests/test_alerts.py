import pytest

from app.extensions import db
from app.models import User


@pytest.fixture
def alert_id(client, headers, send):
    for ago in (6, 4, 2):
        send(ago=ago, temperature=80)
    return client.get("/alerts", headers=headers()).json[0]["id"]


@pytest.fixture
def second_operator(app, client):
    with app.app_context():
        user = User(email="second@example.com", role="operator")
        user.set_password("demo1234")
        db.session.add(user)
        db.session.commit()
    body = client.post(
        "/auth/login", json={"email": "second@example.com", "password": "demo1234"}
    ).json
    return {"Authorization": f"Bearer {body['access_token']}"}


def test_list_filters_by_status(client, headers, alert_id):
    assert len(client.get("/alerts?status=active", headers=headers()).json) == 1
    assert client.get("/alerts?status=resolved", headers=headers()).json == []
    assert client.get("/alerts?status=odd", headers=headers()).status_code == 400


def test_operator_acknowledges_with_a_note(client, headers, alert_id):
    body = client.post(f"/alerts/{alert_id}/ack", json={"note": " Oiled "}, headers=headers()).json
    assert body["acknowledged_by"] == "operator@example.com"
    assert body["note"] == "Oiled"
    assert body["status"] == "active"


def test_first_acknowledgement_is_kept(client, headers, alert_id, second_operator):
    url = f"/alerts/{alert_id}/ack"
    client.post(url, json={"note": "first"}, headers=headers())
    late = client.post(url, json={"note": "second"}, headers=second_operator)
    assert late.status_code == 409
    assert late.json["alert"]["note"] == "first"


def test_repeating_your_own_acknowledgement_is_safe(client, headers, alert_id):
    url = f"/alerts/{alert_id}/ack"
    client.post(url, json={"note": "first"}, headers=headers())
    again = client.post(url, json={"note": "retry"}, headers=headers())
    assert again.status_code == 200
    assert again.json["note"] == "first"


def test_manager_cannot_acknowledge(client, headers, alert_id):
    assert client.post(f"/alerts/{alert_id}/ack", headers=headers("manager")).status_code == 403


def test_bad_acknowledgements(client, headers, alert_id):
    url = f"/alerts/{alert_id}/ack"
    assert client.post(url, json={"note": 5}, headers=headers()).status_code == 400
    assert client.post(url, json={"note": "x" * 501}, headers=headers()).status_code == 400
    assert client.post("/alerts/999/ack", headers=headers()).status_code == 404
