import pytest

from app import push
from app.models import Device

TOKEN = "ExponentPushToken[abc]"


class FakeResponse:
    def __init__(self, tickets):
        self.tickets = tickets

    def raise_for_status(self):
        pass

    def json(self):
        return {"data": self.tickets}


@pytest.fixture
def sent(app, monkeypatch, client, headers):
    """Collect messages instead of sending them, and run background work at once."""
    app.config["PUSH_ENABLED"] = True
    messages = []
    ticket = {"status": "ok"}

    def fake_post(url, json, timeout):
        messages.extend(json)
        return FakeResponse([ticket for _ in json])

    monkeypatch.setattr(push.requests, "post", fake_post)
    monkeypatch.setattr(push.socketio, "start_background_task", lambda run: run())
    client.post("/devices", json={"push_token": TOKEN}, headers=headers())
    messages_and_ticket = messages, ticket
    return messages_and_ticket


def test_one_push_for_a_new_alert_and_one_for_an_upgrade(sent, send):
    for value in (80, 80, 80, 80, 95, 95, 95, 95):
        send(temperature=value)
    assert [message["title"] for message in sent[0]] == [
        "Warning: CNC Mill 1",
        "Critical: CNC Mill 1",
    ]


def test_closing_an_alert_sends_nothing(sent, send):
    for ago in (100, 98, 96):
        send(ago=ago, temperature=80)
    send(ago=94)
    send(ago=30)
    assert len(sent[0]) == 1


def test_uninstalled_phones_are_removed(app, sent, send):
    sent[1].update(status="error", details={"error": "DeviceNotRegistered"})
    for _ in range(3):
        send(temperature=80)
    with app.app_context():
        assert Device.query.count() == 0
