import pytest

from app.escalation import escalate_overdue


@pytest.fixture
def alert_id(client, headers, send):
    for ago in (700, 698, 696):
        send(ago=ago, temperature=80)
    return client.get("/alerts", headers=headers()).json[0]["id"]


def test_an_ignored_alert_escalates_once(app, client, headers, alert_id):
    with app.app_context():
        assert escalate_overdue() == [alert_id]
        assert escalate_overdue() == []
    assert client.get("/alerts", headers=headers()).json[0]["escalated_at"]


def test_a_recent_alert_does_not_escalate(app, send):
    for ago in (300, 298, 296):
        send(ago=ago, temperature=80)
    with app.app_context():
        assert escalate_overdue() == []


def test_an_acknowledged_alert_does_not_escalate(app, client, headers, alert_id):
    client.post(f"/alerts/{alert_id}/ack", headers=headers())
    with app.app_context():
        assert escalate_overdue() == []
