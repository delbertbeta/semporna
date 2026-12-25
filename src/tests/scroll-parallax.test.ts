import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BG_PATTERN_TILE_SIZE,
  computeDesktopBannerParallax,
  computeMobileBannerParallax,
  computeWallPatternOffset,
  DESKTOP_BANNER_BLEED,
  getMasonryColumnWeight,
  MAX_COLUMN_INERTIA,
  stepColumnInertia,
} from '../utils/scroll-parallax.ts';

test('computeDesktopBannerParallax returns identity at top and clamps within vertical bleed', () => {
  assert.deepEqual(computeDesktopBannerParallax(0, 440), {
    mediaOffsetY: 0,
    captionOffsetY: -0,
    captionOpacity: 1,
  });

  const mid = computeDesktopBannerParallax(100, 400);
  assert.equal(mid.mediaOffsetY, 18);
  assert.ok(mid.captionOffsetY < 0);
  assert.ok(mid.captionOpacity < 1 && mid.captionOpacity > 0.35);

  const far = computeDesktopBannerParallax(5000, 440);
  assert.equal(far.mediaOffsetY, DESKTOP_BANNER_BLEED);
  assert.equal(far.captionOffsetY, -22);
  assert.equal(far.captionOpacity, 0.35);
});

test('computeMobileBannerParallax stays bounded and fades caption smoothly', () => {
  const top = computeMobileBannerParallax(0, 800);
  assert.equal(top.mediaOffsetY, 0);
  assert.equal(top.captionOpacity, 1);

  const far = computeMobileBannerParallax(2000, 800);
  assert.equal(far.mediaOffsetY, 800 * 0.35);
  assert.equal(far.captionOpacity, 0.28);
});

test('computeWallPatternOffset wraps seamlessly within tile size', () => {
  assert.equal(computeWallPatternOffset(0), 0);
  assert.equal(computeWallPatternOffset(-50), 0);
  const wrapped = computeWallPatternOffset(10000);
  assert.ok(wrapped <= 0 && wrapped > -BG_PATTERN_TILE_SIZE);
});

test('getMasonryColumnWeight anchors column 0 and staggers remaining columns', () => {
  assert.equal(getMasonryColumnWeight(0), 0);
  assert.ok(getMasonryColumnWeight(1) > 0);
  assert.ok(getMasonryColumnWeight(2) < 0);
  assert.ok(getMasonryColumnWeight(3) > 0);
});

test('stepColumnInertia clamps impulse and settles cleanly to zero when idle', () => {
  const impulse = stepColumnInertia(0, 0, 1000, 16.7);
  assert.equal(impulse.target, MAX_COLUMN_INERTIA);
  assert.ok(impulse.current > 0);
  assert.equal(impulse.settled, false);

  let state = impulse;
  for (let i = 0; i < 120 && !state.settled; i += 1) {
    state = stepColumnInertia(state.target, state.current, 0, 16.7);
  }
  assert.equal(state.settled, true);
  assert.equal(state.target, 0);
  assert.equal(state.current, 0);
});
