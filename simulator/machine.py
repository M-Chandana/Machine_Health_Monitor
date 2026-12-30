import random

NORMAL = {"temperature": 60.0, "pressure": 6.0, "vibration": 2.0}
JITTER = {"temperature": 0.6, "pressure": 0.08, "vibration": 0.08}
PULL_TO_NORMAL = 0.1


class SimulatedMachine:
    """Produces readings that wander around normal values."""

    def __init__(self, machine_id, rng=None):
        self.machine_id = machine_id
        self.rng = rng or random.Random()
        self.base = {m: v * self.rng.uniform(0.92, 1.05) for m, v in NORMAL.items()}
        self.values = dict(self.base)

    def step(self):
        for metric, base in self.base.items():
            drift = (base - self.values[metric]) * PULL_TO_NORMAL
            self.values[metric] += drift + self.rng.gauss(0, JITTER[metric])
        return {
            "machine_id": self.machine_id,
            **{metric: round(max(value, 0), 2) for metric, value in self.values.items()},
        }
