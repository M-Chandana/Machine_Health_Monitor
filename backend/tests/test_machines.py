from datetime import datetime, timedelta

from app.downsample import average_into_buckets


def status_of(client, headers, machine_id=1):
    machines = client.get("/machines", headers=headers()).json
    return next(m["status"] for m in machines if m["id"] == machine_id)


def test_machine_list_needs_login(client):
    assert client.get("/machines").status_code == 401


def test_machine_without_recent_readings_shows_no_data(client, headers, send):
    assert status_of(client, headers) == "no_data"
    send(ago=60)
    assert status_of(client, headers) == "no_data"
    send()
    assert status_of(client, headers) == "normal"


def test_status_follows_open_alerts(client, headers, send):
    for ago in (6, 4, 2):
        send(ago=ago, temperature=80)
    assert status_of(client, headers) == "warning"
    for _ in range(3):
        send(temperature=95)
    assert status_of(client, headers) == "critical"


def test_critical_machine_stays_critical_when_silent(client, headers, send):
    for ago in (106, 104, 102):
        send(ago=ago, temperature=95)
    assert status_of(client, headers) == "critical"


def test_history_respects_the_range(client, headers, send):
    send(ago=2 * 3600, temperature=50)
    send(ago=30 * 60, temperature=55)
    send(ago=60, temperature=60)

    def values(name):
        body = client.get(f"/machines/1/readings?range={name}", headers=headers()).json
        return [point["temperature"] for point in body]

    assert values("15m") == [60]
    assert values("1h") == [55, 60]
    assert values("24h") == [50, 55, 60]


def test_unknown_range_or_machine(client, headers):
    assert client.get("/machines/1/readings?range=9y", headers=headers()).status_code == 400
    assert client.get("/machines/99/readings", headers=headers()).status_code == 404


def test_long_history_is_averaged_to_the_point_limit():
    start = datetime(2026, 1, 1)
    rows = [(start + timedelta(seconds=2 * i), float(i % 2), 1.0, 2.0) for i in range(43200)]
    points = average_into_buckets(rows, start, timedelta(hours=24), 300)
    assert len(points) == 300
    assert points[0]["temperature"] == 0.5
