from datetime import timedelta

import pytest

from app.maintenance import remind_due
from app.timeutil import utcnow


@pytest.fixture
def add(client, headers):
    def _add(role="manager", **changes):
        body = {"machine_id": 1, "title": "Change oil", "interval_days": 30, **changes}
        return client.post("/maintenance", json=body, headers=headers(role))

    return _add


def test_done_task_moves_to_the_next_period(client, headers, add):
    task = add(due_on="2020-01-01").json
    url = f"/maintenance/{task['id']}/done"
    done = client.post(url, json={"due_on": task["due_on"]}, headers=headers()).json
    assert done["due_on"] == (utcnow().date() + timedelta(days=30)).isoformat()
    assert done["done_by"] == "operator@example.com"
    # A second tap still carries the old date, so it changes nothing.
    again = client.post(url, json={"due_on": task["due_on"]}, headers=headers())
    assert again.status_code == 409
    assert client.get("/maintenance", headers=headers()).json[0]["due_on"] == done["due_on"]


def test_most_urgent_task_comes_first(client, headers, add):
    add(title="Later")
    add(title="Sooner", interval_days=2)
    titles = [task["title"] for task in client.get("/maintenance", headers=headers()).json]
    assert titles == ["Sooner", "Later"]


def test_roles(client, headers, add):
    task = add().json
    assert add(role="operator").status_code == 403
    done = client.post(
        f"/maintenance/{task['id']}/done",
        json={"due_on": task["due_on"]},
        headers=headers("manager"),
    )
    assert done.status_code == 403
    assert client.delete(f"/maintenance/{task['id']}", headers=headers()).status_code == 403
    url = f"/maintenance/{task['id']}"
    assert client.delete(url, headers=headers("manager")).status_code == 204


@pytest.mark.parametrize(
    "bad",
    [{"title": " "}, {"interval_days": 0}, {"interval_days": True}, {"due_on": "soon"}],
)
def test_bad_tasks_are_rejected(add, bad):
    assert add(**bad).status_code == 400


def test_reminder_is_sent_once_for_each_due_date(app, client, headers, add):
    today = utcnow().date()
    task = add(due_on=(today + timedelta(days=1)).isoformat()).json
    add(title="Far away")
    with app.app_context():
        assert remind_due() == [task["id"]]
        assert remind_due() == []
    client.post(
        f"/maintenance/{task['id']}/done", json={"due_on": task["due_on"]}, headers=headers()
    )
    with app.app_context():
        assert remind_due() == []
        assert task["id"] in remind_due(today + timedelta(days=29))
