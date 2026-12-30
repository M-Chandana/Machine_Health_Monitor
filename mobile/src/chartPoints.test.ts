import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toChartPoints } from './chartPoints.ts';

const start = Date.parse('2026-01-01T00:00:00.000Z');
const at = (...seconds: number[]) =>
  seconds.map((second) => ({
    temperature: second,
    pressure: 6,
    vibration: 2,
    recorded_at: new Date(start + second * 1000).toISOString(),
  }));
const values = (...seconds: number[]) =>
  toChartPoints(at(...seconds), 'temperature').map((point) => point.value);

test('steady readings are joined', () => {
  assert.deepEqual(values(0, 2, 4, 6), [0, 2, 4, 6]);
  assert.deepEqual(values(0, 288, 576), [0, 288, 576]);
});

test('a silent period breaks the line', () => {
  assert.deepEqual(values(0, 2, 4, 300, 302), [0, 2, 4, null, 300, 302]);
});

test('short lists do not fail', () => {
  assert.deepEqual(values(), []);
  assert.deepEqual(values(5), [5]);
});
