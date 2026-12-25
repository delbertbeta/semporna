import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildIntroSweepSchedule,
  computeScrollProgress,
} from '../utils/mobile-banner.ts';

test('computeScrollProgress clamps cleanly between 0 and 1', () => {
  assert.equal(computeScrollProgress(-10, 260), 0);
  assert.equal(computeScrollProgress(0, 260), 0);
  assert.equal(computeScrollProgress(130, 260), 0.5);
  assert.equal(computeScrollProgress(500, 260), 1);
});

test('buildIntroSweepSchedule visits every featured photo once and decelerates onto index 0', () => {
  assert.deepEqual(buildIntroSweepSchedule(0), []);
  assert.deepEqual(buildIntroSweepSchedule(1), []);

  const steps = buildIntroSweepSchedule(5);
  assert.equal(steps.length, 5);
  assert.deepEqual(
    steps.map((s) => s.albumIndex),
    [1, 2, 3, 4, 0]
  );
  assert.equal(steps[0].atMs, 0);
  assert.equal(steps[steps.length - 1].isFinale, true);

  for (let i = 2; i < steps.length; i += 1) {
    const prevGap = steps[i - 1].atMs - steps[i - 2].atMs;
    const nextGap = steps[i].atMs - steps[i - 1].atMs;
    assert.ok(nextGap > prevGap, `expected decelerating gap at step ${i}`);
  }

  const last = steps[steps.length - 1];
  assert.ok(
    last.atMs + last.wipeMs <= 800,
    `expected mobile sweep <= 800ms, got ${last.atMs + last.wipeMs}ms`
  );
});
