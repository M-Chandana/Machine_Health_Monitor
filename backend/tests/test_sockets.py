import pytest

from app.extensions import socketio


@pytest.fixture
def connect(app):
    def _connect(token=None):
        return socketio.test_client(app, auth={"token": token} if token else None)

    return _connect


def events(socket, name):
    return [e["args"][0] for e in socket.get_received() if e["name"] == name]


def test_only_access_tokens_can_connect(connect, login):
    tokens = login()
    assert connect(tokens["access_token"]).is_connected()
    assert not connect(tokens["refresh_token"]).is_connected()
    assert not connect("forged").is_connected()
    assert not connect().is_connected()


def test_readings_and_alerts_are_sent_live(connect, login, send, client, headers):
    socket = connect(login()["access_token"])
    for _ in range(4):
        send(temperature=80)
    received = socket.get_received()
    assert [e["name"] for e in received].count("reading") == 4
    alerts = [e["args"][0] for e in received if e["name"] == "alert"]
    assert len(alerts) == 1

    client.post(f"/alerts/{alerts[0]['id']}/ack", headers=headers())
    assert events(socket, "alert")[0]["acknowledged_by"] == "operator@example.com"


def test_phones_can_connect_with_the_server_as_origin(client):
    response = client.get(
        "/socket.io/?EIO=4&transport=polling", headers={"Origin": "http://192.168.1.5:5000"}
    )
    assert response.status_code == 200
