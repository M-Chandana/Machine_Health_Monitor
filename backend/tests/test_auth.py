import pytest


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def test_login_returns_tokens_and_role(login):
    body = login("manager")
    assert body["access_token"] and body["refresh_token"]
    assert body["user"]["role"] == "manager"


def test_wrong_password_and_unknown_email_look_the_same(client):
    wrong = client.post("/auth/login", json={"email": "operator@example.com", "password": "no"})
    unknown = client.post("/auth/login", json={"email": "x@example.com", "password": "no"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json == unknown.json


@pytest.mark.parametrize("body", [None, [], {}, {"email": 1, "password": "x"}])
def test_bad_login_body_is_rejected(client, body):
    assert client.post("/auth/login", json=body).status_code == 400


def test_refresh_needs_the_refresh_token(client, login):
    tokens = login()
    assert client.post("/auth/refresh", headers=bearer(tokens["refresh_token"])).status_code == 200
    assert client.post("/auth/refresh", headers=bearer(tokens["access_token"])).status_code == 422
