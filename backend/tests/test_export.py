import csv
import io


def test_export_contains_the_alert_and_defuses_formulas(client, headers, alert_id):
    note = "=1+1, checked\nagain"
    client.post(f"/alerts/{alert_id}/ack", json={"note": note}, headers=headers())
    response = client.get("/alerts/export?days=7", headers=headers("manager"))
    assert response.mimetype == "text/csv"
    rows = list(csv.DictReader(io.StringIO(response.text, newline="")))
    assert len(rows) == 1
    assert rows[0]["Machine"] == "CNC Mill 1"
    assert rows[0]["Acknowledged by"] == "operator@example.com"
    assert rows[0]["Note"] == "'" + note


def test_export_rules(client, headers):
    assert client.get("/alerts/export", headers=headers()).status_code == 403
    assert client.get("/alerts/export?days=0", headers=headers("manager")).status_code == 400
