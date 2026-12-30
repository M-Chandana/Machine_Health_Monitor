import pytest

from app.alert_rules import level
from app.limits import DEFAULT_LIMITS
from app.models import Alert


@pytest.fixture
def alerts(app):
    def _alerts():
        with app.app_context():
            return Alert.query.order_by(Alert.id).all()

    return _alerts


@pytest.mark.parametrize(
    "value, expected", [(75, None), (75.1, "warning"), (90, "warning"), (90.1, "critical")]
)
def test_limits_are_exclusive(value, expected):
    assert level(DEFAULT_LIMITS, "temperature", value) == expected


def test_two_high_readings_are_not_enough(send, alerts):
    send(ago=20, temperature=80)
    send(ago=18, temperature=80)
    assert alerts() == []


def test_a_normal_reading_breaks_the_run(send, alerts):
    for ago, value in [(20, 80), (18, 80), (16, 60), (14, 80), (12, 80)]:
        send(ago=ago, temperature=value)
    assert alerts() == []


def test_sustained_spike_creates_exactly_one_alert(send, alerts):
    for ago in range(40, 0, -2):
        send(ago=ago, temperature=80)
    assert [(a.metric, a.severity, a.status) for a in alerts()] == [
        ("temperature", "warning", "active")
    ]


def test_mixed_high_readings_raise_a_warning(send, alerts):
    for ago, value in [(6, 95), (4, 80), (2, 95)]:
        send(ago=ago, temperature=value)
    assert [a.severity for a in alerts()] == ["warning"]


def test_warning_is_upgraded_not_duplicated(send, alerts):
    for ago, value in [(20, 80), (18, 80), (16, 80), (14, 95), (12, 95), (10, 95)]:
        send(ago=ago, temperature=value)
    assert [(a.severity, a.value) for a in alerts()] == [("critical", 95)]


def test_each_measure_and_machine_has_its_own_alert(send, alerts):
    for ago in (6, 4, 2):
        send(machine_id=1, ago=ago, temperature=80, vibration=8)
        send(machine_id=2, ago=ago, temperature=80)
    assert len(alerts()) == 3


def test_alert_closes_after_a_normal_minute(send, alerts):
    for ago in (100, 98, 96):
        send(ago=ago, temperature=80)
    send(ago=94)
    send(ago=40)
    assert alerts()[0].status == "active"
    send(ago=34)
    assert alerts()[0].status == "resolved"


def test_one_normal_reading_after_a_gap_does_not_close(send, alerts):
    for ago in (600, 598, 596):
        send(ago=ago, temperature=80)
    send(ago=2)
    assert alerts()[0].status == "active"


def test_new_spike_after_closing_creates_a_new_alert(send, alerts):
    for ago in (200, 198, 196):
        send(ago=ago, temperature=80)
    send(ago=190)
    send(ago=120)
    for ago in (60, 58, 56):
        send(ago=ago, temperature=80)
    assert [a.status for a in alerts()] == ["resolved", "active"]
