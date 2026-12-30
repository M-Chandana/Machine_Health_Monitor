import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseLimits, toTexts } from './limitForm.ts';

const limits = {
  temperature: { warning: 75, critical: 90 },
  pressure: { warning: 8, critical: 10 },
  vibration: { warning: 4.5, critical: 7 },
};

test('limits survive being shown and read back', () => {
  assert.deepEqual(parseLimits(toTexts(limits)), limits);
});

test('a decimal comma works', () => {
  const texts = { ...toTexts(limits), vibration: { warning: '4,2', critical: ' 7 ' } };
  assert.deepEqual(parseLimits(texts), { ...limits, vibration: { warning: 4.2, critical: 7 } });
});

test('mistakes are explained', () => {
  const change = (warning: string, critical: string) =>
    parseLimits({ ...toTexts(limits), pressure: { warning, critical } });
  assert.match(String(change('', '10')), /Enter pressure/);
  assert.match(String(change('abc', '10')), /Enter pressure/);
  assert.match(String(change('10', '8')), /below the critical/);
});
