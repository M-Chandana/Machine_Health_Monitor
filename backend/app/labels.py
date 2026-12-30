from html import escape
from pathlib import Path

import click
import segno

from .models import Machine

PAGE = """<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Machine labels</title>
<style>
body {{ font-family: sans-serif; display: flex; flex-wrap: wrap; gap: 16px; }}
.label {{ border: 1px solid #999; padding: 16px; text-align: center; break-inside: avoid; }}
h2 {{ margin: 8px 0 0; font-size: 18px; }} p {{ margin: 4px 0 0; }}
</style>
{labels}
</html>
"""


def machine_link(machine_id):
    return f"machinehealth://machine/{machine_id}"


def build_labels(machines):
    labels = [
        f'<div class="label">{segno.make(machine_link(machine.id)).svg_inline(scale=6)}'
        f"<h2>{escape(machine.name)}</h2><p>{escape(machine.location)}</p></div>"
        for machine in machines
    ]
    return PAGE.format(labels="\n".join(labels))


def register(app):
    @app.cli.command("labels")
    @click.option("--out", default="labels.html", help="Where to save the page.")
    def labels(out):
        """Create a printable page with a QR code for each machine."""
        path = Path(out).resolve()
        path.write_text(build_labels(Machine.query.order_by(Machine.id)), encoding="utf-8")
        click.echo(f"Open {path} in a browser to print or scan the labels")
