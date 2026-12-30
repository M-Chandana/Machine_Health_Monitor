import random
from datetime import datetime, timedelta

from app.limits import DEFAULT_LIMITS
from app.models import Alert, Reading
from app.seed import machine_history, seed_history, seed_maintenance, seed_users


def test_history_fills_charts_and_matches_the_alerts(app, client, headers):
    with app.app_context():
        assert seed_history(random.Random(1))
        assert not seed_history()
        alerts = Alert.query.all()
        assert alerts and all(alert.status == "resolved" for alert in alerts)
        for alert in alerts:
            at_alert = Reading.query.filter_by(
                machine_id=alert.machine_id, recorded_at=alert.created_at
            ).one()
            assert alert.acknowledger.role == "operator"
            assert getattr(at_alert, alert.metric) > DEFAULT_LIMITS[alert.metric][alert.severity]
    history = client.get("/machines/1/readings?range=24h", headers=headers()).json
    assert len(history) > 250
    summary = client.get("/analytics/summary", headers=headers("manager")).json
    assert len(summary["daily"]) == 7


def test_seeding_again_adds_only_what_is_missing(app):
    with app.app_context():
        assert not seed_users("demo1234")
        assert seed_maintenance()
        assert not seed_maintenance()


def test_recent_history_has_no_gaps_that_look_like_silence():
    now = datetime(2026, 1, 8)
    readings, _ = machine_history(1, now, random.Random(1), operator_id=1)
    times = [reading["recorded_at"] for reading in readings]
    recent = [time for time in times if time >= now - timedelta(minutes=15)]
    assert times == sorted(times)
    assert recent[-1] == now
    assert all(b - a < timedelta(seconds=30) for a, b in zip(recent, recent[1:]))
