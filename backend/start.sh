#!/usr/bin/env bash
# Start the hosted demo: demo data, simulated sensors and the production server.
set -euo pipefail
cd "$(dirname "$0")"

flask --app run seed --password "${DEMO_PASSWORD:?Set DEMO_PASSWORD}"
python -u ../simulator/simulator.py --url "http://127.0.0.1:$PORT" &
exec gunicorn --workers 1 --threads 100 --bind "0.0.0.0:$PORT" wsgi:app
