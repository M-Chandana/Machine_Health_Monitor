import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dueLabel } from './dueLabel.ts';

test('due dates read naturally, also across a month end', () => {
  const text = (due: string) => dueLabel(due, '2026-03-01').text;
  assert.equal(text('2026-02-26'), 'Overdue by 3 days');
  assert.equal(text('2026-02-28'), 'Overdue by 1 day');
  assert.equal(text('2026-03-01'), 'Due today');
  assert.equal(text('2026-03-02'), 'Due tomorrow');
  assert.equal(text('2026-03-31'), 'Due in 30 days');
});

test('only due and overdue work is urgent', () => {
  assert.equal(dueLabel('2026-03-01', '2026-03-01').urgent, true);
  assert.equal(dueLabel('2026-03-02', '2026-03-01').urgent, false);
});
