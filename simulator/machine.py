import random

NORMAL = {"temperature": 60.0, "pressure": 6.0, "vibration": 2.0}
JITTER = {"temperature": 0.6, "pressure": 0.08, "vibration": 0.08}
PULL_TO_NORMAL = 0.1

SPIKES = {
    "warning": {"temperature": 82.0, "pressure": 9.0, "vibration": 5.6},
    "critical": {"temperature": 97.0, "pressure": 11.2, "vibration": 8.3},
}
SPIKE_STEPS = 15


class SimulatedMachine:
    """Produces readings that wander around normal values, with occasional spikes."""

    def __init__(self, machine_id, spike_chance=0.0, rng=None):
        self.machine_id = machine_id
        self.spike_chance = spike_chance
        self.rng = rng or random.Random()
        self.base = {m: v * self.rng.uniform(0.92, 1.05) for m, v in NORMAL.items()}
        self.values = dict(self.base)
        self.spike = None

    def start_spike(self, metric, severity, steps=SPIKE_STEPS):
        self.spike = {"metric": metric, "target": SPIKES[severity][metric], "steps": steps}

    def step(self):
        if self.spike is None and self.rng.random() < self.spike_chance:
            self.start_spike(self.rng.choice(list(NORMAL)), self.rng.choice(list(SPIKES)))

        if self.spike and self.spike["steps"] == 0:
            self.values[self.spike["metric"]] = self.base[self.spike["metric"]]
            self.spike = None

        for metric, base in self.base.items():
            drift = (base - self.values[metric]) * PULL_TO_NORMAL
            self.values[metric] += drift + self.rng.gauss(0, JITTER[metric])
        if self.spike:
            metric = self.spike["metric"]
            self.values[metric] = self.spike["target"] + self.rng.gauss(0, JITTER[metric])
            self.spike["steps"] -= 1
        return {
            "machine_id": self.machine_id,
            **{metric: round(max(value, 0), 2) for metric, value in self.values.items()},
        }
