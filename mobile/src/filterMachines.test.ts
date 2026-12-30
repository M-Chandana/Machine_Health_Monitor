import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Machine } from './api/types.ts';
import { filterMachines } from './filterMachines.ts';

const machines = [
  { name: 'CNC Mill 1', location: 'Hall A', status: 'normal' },
  { name: 'CNC Mill 2', location: 'Hall B', status: 'critical' },
  { name: 'Cooling Pump', location: 'Utility Room', status: 'critical' },
] as Machine[];
const names = (...args: [string, Machine['status'] | null]) =>
  filterMachines(machines, ...args).map((machine) => machine.name);

test('search looks at name and location, in any order and case', () => {
  assert.deepEqual(names('mill', null), ['CNC Mill 1', 'CNC Mill 2']);
  assert.deepEqual(names(' b  MILL ', null), ['CNC Mill 2']);
  assert.deepEqual(names('xyz', null), []);
});

test('status and search work together', () => {
  assert.deepEqual(names('', 'critical'), ['CNC Mill 2', 'Cooling Pump']);
  assert.deepEqual(names('mill', 'critical'), ['CNC Mill 2']);
  assert.equal(names('', null).length, 3);
});
