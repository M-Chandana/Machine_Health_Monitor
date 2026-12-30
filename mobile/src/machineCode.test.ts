import assert from 'node:assert/strict';
import { test } from 'node:test';

import { machineFromCode } from './machineCode.ts';

test('only our own machine labels are accepted', () => {
  assert.equal(machineFromCode('machinehealth://machine/3'), 3);
  assert.equal(machineFromCode(' machinehealth://machine/12 '), 12);
  assert.equal(machineFromCode('https://example.com/machine/3'), null);
  assert.equal(machineFromCode('machinehealth://machine/3/../settings'), null);
  assert.equal(machineFromCode('machinehealth://machine/'), null);
});
