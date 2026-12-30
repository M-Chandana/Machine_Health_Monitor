import random

from app.limits import DEFAULT_LIMITS
from app.models import Alert, Reading
from app.seed import seed_history, seed_maintenance, seed_users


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
