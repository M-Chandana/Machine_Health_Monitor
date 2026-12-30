import copy

import pytest

from app.limits import DEFAULT_LIMITS


@pytest.fixture
def limits():
    return copy.deepcopy(DEFAULT_LIMITS)


def active(client, headers):
    return client.get("/alerts?status=active", headers=headers()).json


def test_a_machine_with_its_own_limit_alerts_earlier(client, headers, send, limits):
    limits["temperature"] = {"warning": 50, "critical": 55}
    assert client.put("/machines/1/limits", json=limits, headers=headers("manager")).json == limits
    for machine_id in (1, 2):
        for _ in range(3):
            send(machine_id=machine_id, temperature=60)
    assert [(a["machine_id"], a["severity"]) for a in active(client, headers)] == [(1, "critical")]


def test_machine_list_shows_the_limits_in_use(client, headers, limits):
    limits["pressure"] = {"warning": 3, "critical": 4}
    client.put("/machines/2/limits", json=limits, headers=headers("manager"))
    machines = client.get("/machines", headers=headers()).json
    assert machines[0]["limits"] == DEFAULT_LIMITS
    assert machines[1]["limits"]["pressure"] == {"warning": 3, "critical": 4}


def test_only_managers_change_limits(client, headers, limits):
    assert client.put("/machines/1/limits", json=limits, headers=headers()).status_code == 403


@pytest.mark.parametrize(
    "pair", [None, {"warning": 90, "critical": 80}, {"warning": 0, "critical": 5}, {"warning": "1"}]
)
def test_bad_limits_are_rejected(client, headers, limits, pair):
    limits["temperature"] = pair
    response = client.put("/machines/1/limits", json=limits, headers=headers("manager"))
    assert response.status_code == 400
