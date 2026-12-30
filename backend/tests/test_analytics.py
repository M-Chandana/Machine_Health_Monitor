def test_only_managers_see_analytics(client, headers):
    assert client.get("/analytics/summary", headers=headers()).status_code == 403
    assert client.get("/analytics/summary", headers=headers("manager")).status_code == 200


def test_summary_figures(client, headers, send):
    for value in (70, 80, 90):
        send(temperature=value)
    send(machine_id=2, temperature=20)
    body = client.get("/analytics/summary?days=1&machine_id=1", headers=headers("manager")).json
    assert body["daily"][0]["temperature"] == {"average": 80, "maximum": 90}


def test_alert_counts_include_quiet_machines(client, headers, send):
    for _ in range(3):
        send(machine_id=2, vibration=8)
    body = client.get("/analytics/summary", headers=headers("manager")).json
    assert body["alerts_per_machine"][0]["machine_id"] == 2
    assert body["alerts_per_machine"][0]["critical"] == 1
    assert len(body["alerts_per_machine"]) == 8
    assert body["alerts_per_machine"][-1]["total"] == 0
    assert body["unacknowledged"] == 1


def test_bad_parameters(client, headers):
    manager = headers("manager")
    assert client.get("/analytics/summary?days=0", headers=manager).status_code == 400
    assert client.get("/analytics/summary?machine_id=99", headers=manager).status_code == 404
