import random

from machine import SimulatedMachine

WARNING = {"temperature": 75, "pressure": 8, "vibration": 4.5}


def test_normal_readings_stay_below_the_warning_limits():
    for seed in range(20):
        machine = SimulatedMachine(1, rng=random.Random(seed))
        for _ in range(2000):
            reading = machine.step()
            assert all(reading[metric] < limit for metric, limit in WARNING.items())


def test_spike_lasts_the_given_steps_then_ends():
    machine = SimulatedMachine(1, rng=random.Random(1))
    machine.start_spike("temperature", "critical", steps=5)
    values = [machine.step()["temperature"] for _ in range(8)]
    assert all(value > 90 for value in values[:5])
    assert all(value < 75 for value in values[5:])
