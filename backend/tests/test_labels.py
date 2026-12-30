from app.labels import build_labels
from app.models import Machine


def test_every_machine_gets_a_label_and_names_are_escaped(app):
    machines = [Machine(id=1, name="Mill <1>", location="Hall A"), Machine(id=2, name="B", location="C")]
    page = build_labels(machines)
    assert page.count("<svg") == 2
    assert "Mill &lt;1&gt;" in page
