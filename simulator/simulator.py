"""Send simulated sensor readings to the API."""
import argparse
import os
import time
from pathlib import Path

import requests
from dotenv import load_dotenv

from machine import NORMAL, SPIKES, SimulatedMachine

load_dotenv(Path(__file__).resolve().parent.parent / "backend" / ".env")


def parse_args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://localhost:5000")
    parser.add_argument("--machines", type=int, default=8, help="how many machines to simulate")
    parser.add_argument("--interval", type=float, default=2, help="seconds between readings")
    parser.add_argument(
        "--spike-chance", type=float, default=0.002, help="chance of a spike per reading"
    )
    parser.add_argument("--spike", type=int, metavar="MACHINE", help="start with a spike, for demos")
    parser.add_argument("--metric", choices=list(NORMAL), default="temperature")
    parser.add_argument("--severity", choices=list(SPIKES), default="critical")
    parser.add_argument("--silent", type=int, metavar="MACHINE", help="send nothing for one machine")
    return parser.parse_args()


def main():
    args = parse_args()
    session = requests.Session()
    session.headers["X-API-Key"] = os.environ["SENSOR_API_KEY"]
    machines = [
        SimulatedMachine(number, args.spike_chance) for number in range(1, args.machines + 1)
    ]
    machines = [machine for machine in machines if machine.machine_id != args.silent]
    for machine in machines:
        if machine.machine_id == args.spike:
            machine.start_spike(args.metric, args.severity)
    print(f"Sending readings for {len(machines)} machines to {args.url}. Press Ctrl+C to stop.")

    while True:
        started = time.monotonic()
        for machine in machines:
            try:
                session.post(f"{args.url}/readings", json=machine.step(), timeout=5).raise_for_status()
            except requests.RequestException as error:
                print(f"Machine {machine.machine_id}: {error}")
        time.sleep(max(0, args.interval - (time.monotonic() - started)))


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("Stopped.")
