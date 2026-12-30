from app.models import Device

TOKEN = {"push_token": "ExponentPushToken[abc]"}


def owners(app):
    with app.app_context():
        return [device.user_id for device in Device.query]


def test_shared_phone_moves_to_the_latest_user(app, client, headers):
    client.post("/devices", json=TOKEN, headers=headers("operator"))
    client.post("/devices", json=TOKEN, headers=headers("manager"))
    assert owners(app) == [2]


def test_logout_removes_only_your_own_device(app, client, headers):
    client.post("/devices", json=TOKEN, headers=headers("operator"))
    client.delete("/devices", json=TOKEN, headers=headers("manager"))
    assert owners(app) == [1]
    assert client.delete("/devices", json=TOKEN, headers=headers()).status_code == 204
    assert owners(app) == []


def test_invalid_push_token(client, headers):
    assert client.post("/devices", json={"push_token": "x"}, headers=headers()).status_code == 400
