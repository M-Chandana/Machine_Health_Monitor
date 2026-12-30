import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Alert, Machine, Reading } from '../api/types.ts';
import { appendReading, applyReading, upsertAlert } from './merge.ts';

const start = Date.parse('2026-01-01T00:00:00.000Z');
const reading = (seconds: number, machine_id = 1): Reading => ({
  machine_id,
  temperature: 60,
  pressure: 6,
  vibration: 2,
  recorded_at: new Date(start + seconds * 1000).toISOString(),
});
const machine = (id: number, status: Machine['status']): Machine => ({
  id,
  status,
  name: `M${id}`,
  location: 'Hall',
  limits: {
    temperature: { warning: 75, critical: 90 },
    pressure: { warning: 8, critical: 10 },
    vibration: { warning: 4.5, critical: 7 },
  },
  latest: null,
});

test('a reading updates only its own machine', () => {
  const [first, second] = applyReading([machine(1, 'no_data'), machine(2, 'normal')], reading(0));
  assert.equal(first.status, 'normal');
  assert.equal(first.latest?.temperature, 60);
  assert.equal(second.latest, null);
});

test('a reading does not hide an open alert', () => {
  assert.equal(applyReading([machine(1, 'critical')], reading(0))[0].status, 'critical');
});

test('a 15 minute chart never grows past its range', () => {
  let points = appendReading([], reading(0), '15m');
  for (let second = 2; second <= 3600; second += 2) {
    points = appendReading(points, reading(second), '15m');
  }
  assert.equal(points.length, 451);
});

test('long charts skip readings that are too close together', () => {
  const points = appendReading([], reading(0), '1h');
  assert.equal(appendReading(points, reading(2), '1h').length, 1);
  assert.equal(appendReading(points, reading(14), '1h').length, 2);
});

test('repeated and late readings are ignored', () => {
  const points = appendReading([], reading(10), '15m');
  assert.equal(appendReading(points, reading(10), '15m'), points);
  assert.equal(appendReading(points, reading(4), '15m'), points);
});

test('a changed alert replaces the old one and a new one goes first', () => {
  const alert = (id: number, note: string | null) => ({ id, note }) as Alert;
  const alerts = [alert(1, null)];
  assert.deepEqual(upsertAlert(alerts, alert(1, 'done')), [alert(1, 'done')]);
  assert.deepEqual(
    upsertAlert(alerts, alert(2, null)).map((item) => item.id),
    [2, 1],
  );
});
