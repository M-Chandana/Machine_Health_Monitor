import type { Alert, Machine, Range, Reading, ReadingPoint } from '@/api/types';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/** `step` matches how the server spaces points, so live points do not crowd long charts. */
const RANGES: Record<Range, { span: number; step: number }> = {
  '15m': { span: 15 * MINUTE, step: 0 },
  '1h': { span: 60 * MINUTE, step: 12 * SECOND },
  '24h': { span: 24 * 60 * MINUTE, step: 288 * SECOND },
};

export function applyReading(machines: Machine[], reading: Reading): Machine[] {
  return machines.map((machine) => {
    if (machine.id !== reading.machine_id) return machine;
    // The server decides between warning and critical. Data arriving only ends "no data".
    const status = machine.status === 'no_data' ? 'normal' : machine.status;
    return { ...machine, status, latest: reading };
  });
}

/** Add a live reading to a chart and drop points that are older than its range. */
export function appendReading(points: ReadingPoint[], reading: Reading, range: Range) {
  const { span, step } = RANGES[range];
  const time = Date.parse(reading.recorded_at);
  const last = points.at(-1);
  if (last && time - Date.parse(last.recorded_at) <= step) return points;

  const { machine_id: _, ...point } = reading;
  return [...points.filter((old) => time - Date.parse(old.recorded_at) <= span), point];
}

export function upsertAlert(alerts: Alert[], changed: Alert): Alert[] {
  if (alerts.some((alert) => alert.id === changed.id)) {
    return alerts.map((alert) => (alert.id === changed.id ? changed : alert));
  }
  return [changed, ...alerts];
}
