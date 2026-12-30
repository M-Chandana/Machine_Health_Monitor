import pytest


@pytest.fixture
def alert_id(client, headers, send):
    for ago in (100, 98, 96):
        send(ago=ago, temperature=80)
    return client.get("/alerts", headers=headers()).json[0]["id"]


def test_manager_assigns_and_removes_an_operator(client, headers, alert_id):
    manager = headers("manager")
    operator = client.get("/auth/operators", headers=manager).json[0]
    url = f"/alerts/{alert_id}/assignee"
    assigned = client.put(url, json={"user_id": operator["id"]}, headers=manager).json
    assert assigned["assigned_to"] == "operator@example.com"
    assert client.put(url, json={"user_id": None}, headers=manager).json["assigned_to"] is None


def test_only_operators_can_be_chosen(client, headers, alert_id):
    for user_id in (2, 99, "1", True):
        response = client.put(
            f"/alerts/{alert_id}/assignee", json={"user_id": user_id}, headers=headers("manager")
        )
        assert response.status_code == 400


def test_operators_cannot_assign(client, headers, alert_id):
    response = client.put(f"/alerts/{alert_id}/assignee", json={"user_id": 1}, headers=headers())
    assert response.status_code == 403
    assert client.get("/auth/operators", headers=headers()).status_code == 403


def test_closed_alerts_cannot_be_assigned(client, headers, send, alert_id):
    send(ago=94)
    send(ago=30)
    response = client.put(
        f"/alerts/{alert_id}/assignee", json={"user_id": 1}, headers=headers("manager")
    )
    assert response.status_code == 409
