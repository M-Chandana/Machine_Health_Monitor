from .timeutil import to_iso

METRICS = ("temperature", "pressure", "vibration")


def average_into_buckets(rows, start, span, max_points):
    """Average (recorded_at, temperature, pressure, vibration) rows into equal time slots.

    Slots without readings are left out, so gaps in the data stay visible as gaps in time.
    """
    width = span.total_seconds() / max_points
    slots = {}
    for row in rows:
        index = min(int((row[0] - start).total_seconds() // width), max_points - 1)
        slots.setdefault(index, []).append(row)

    points = []
    for index in sorted(slots):
        group = slots[index]
        point = {"recorded_at": to_iso(group[-1][0])}
        for column, metric in enumerate(METRICS, start=1):
            point[metric] = round(sum(row[column] for row in group) / len(group), 2)
        points.append(point)
    return points
