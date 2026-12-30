import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Alert, Machine, MaintenanceTask, ReadingPoint, Summary } from '../api/types.ts';
import { DemoError, DemoServer, TICK_MS } from './server.ts';

const operator = { token: 'demo-1' };
const manager = { token: 'demo-2' };

function setup() {
  let time = Date.parse('2026-01-31T12:00:00.000Z');
  // Never low enough for a random spike, so only the planned one happens.
  const server = new DemoServer(
    () => time,
    () => 0.5,
  );
  const run = (seconds: number) => {
    for (let passed = 0; passed < seconds * 1000; passed += TICK_MS) {
      time += TICK_MS;
      server.tick();
    }
  };
  const active = () =>
    (server.handle('/alerts', operator) as Alert[]).filter((alert) => alert.status === 'active');
  return { server, run, active };
}
const fails = (status: number) => (error: unknown) =>
  error instanceof DemoError && error.status === status;

test('signing in needs the right password', () => {
  const { server } = setup();
  const body = { email: 'manager@example.com', password: 'demo1234' };
  assert.partialDeepStrictEqual(server.handle('/auth/login', { method: 'POST', body }), {
    user: { role: 'manager' },
  });
  const wrong = { ...body, password: 'x' };
  assert.throws(() => server.handle('/auth/login', { method: 'POST', body: wrong }), fails(401));
  assert.throws(() => server.handle('/machines'), fails(401));
});

test('a sustained spike raises one alert, which closes after a normal minute', () => {
  const { server, run, active } = setup();
  run(4);
  assert.equal(active().length, 0);
  run(2);
  assert.deepEqual(
    active().map((alert) => [alert.machine_id, alert.severity]),
    [[3, 'critical']],
  );
  assert.equal((server.handle('/machines', operator) as Machine[])[2].status, 'critical');
  run(60);
  assert.equal(active().length, 1);
  run(40);
  assert.equal(active().length, 0);
});

test('managers are told when nobody responds for ten minutes', () => {
  const { server, run, active } = setup();
  const limits = { warning: 1, critical: 2 };
  const body = { temperature: limits, pressure: limits, vibration: { warning: 90, critical: 99 } };
  server.handle('/machines/1/limits', { method: 'PUT', body, ...manager });
  run(6);
  const [first, second] = active().filter((alert) => alert.machine_id === 1);
  server.handle(`/alerts/${first.id}/ack`, {
    method: 'POST',
    body: { note: ' Seen ' },
    ...operator,
  });
  run(601);
  const alerts = server.handle('/alerts', manager) as Alert[];
  assert.equal(alerts.find((alert) => alert.id === first.id)?.note, 'Seen');
  assert.equal(alerts.find((alert) => alert.id === first.id)?.escalated_at, null);
  assert.ok(alerts.find((alert) => alert.id === second.id)?.escalated_at);
});

test('roles are enforced and a second acknowledgement is refused', () => {
  const { server, run, active } = setup();
  run(6);
  const path = `/alerts/${active()[0].id}`;
  assert.throws(() => server.handle(`${path}/ack`, { method: 'POST', ...manager }), fails(403));
  assert.throws(() => server.handle('/analytics/summary', operator), fails(403));
  const assign = { method: 'PUT', body: { user_id: 3 }, ...manager };
  assert.equal(
    (server.handle(`${path}/assignee`, assign) as Alert).assigned_to,
    'operator2@example.com',
  );
  server.handle(`${path}/ack`, { method: 'POST', ...operator });
  assert.throws(
    () => server.handle(`${path}/ack`, { method: 'POST', token: 'demo-3' }),
    fails(409),
  );
});

test('charts and analytics have data from the start', () => {
  const { server } = setup();
  const points = server.handle('/machines/1/readings?range=24h', operator) as ReadingPoint[];
  assert.ok(points.length > 250 && points.length <= 300);
  const summary = server.handle('/analytics/summary?days=30', manager) as Summary;
  assert.equal(summary.daily.length, 30);
  assert.ok(summary.daily.every((day) => day.pressure.maximum >= day.pressure.average));
});

test('completing a task plans the next one only once', () => {
  const { server } = setup();
  const [task] = server.handle('/maintenance', operator) as MaintenanceTask[];
  const done = { method: 'POST', body: { due_on: task.due_on }, ...operator };
  const next = server.handle(`/maintenance/${task.id}/done`, done) as MaintenanceTask;
  assert.ok(next.due_on > task.due_on);
  assert.throws(() => server.handle(`/maintenance/${task.id}/done`, done), fails(409));
});
