import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BG_PATTERN_TILE_SIZE,
  CARD_PHOTO_SHIFT_PERCENT,
  computeCardViewportParallax,
  computeDesktopBannerParallax,
  computeMobileBannerParallax,
  computeScrollProgress,
  computeWallPatternOffset,
  DESKTOP_BANNER_BLEED,
  getMasonryColumnWeight,
  MAX_COLUMN_INERTIA,
  stepColumnInertia,
} from '../utils/scroll-parallax.ts';

test('computeDesktopBannerParallax returns identity at top and recedes within vertical bleed', () => {
  assert.deepEqual(computeDesktopBannerParallax(0, 440), {
    mediaOffsetY: 0,
    mediaScale: 1,
    trackOffsetY: 0,
    trackScale: 1,
    trackTiltDeg: 0,
    trackOpacity: 1,
    captionOffsetY: -0,
    captionOpacity: 1,
  });

  const mid = computeDesktopBannerParallax(220, 440);
  assert.equal(mid.mediaOffsetY, DESKTOP_BANNER_BLEED);
  assert.ok(mid.mediaScale > 1);
  assert.ok(mid.trackScale < 1 && mid.trackTiltDeg > 0);
  assert.ok(mid.captionOffsetY < 0 && mid.captionOpacity < 1);

  const far = computeDesktopBannerParallax(5000, 440);
  assert.equal(far.mediaOffsetY, DESKTOP_BANNER_BLEED);
  assert.equal(far.captionOffsetY, -34);
  assert.ok(Math.abs(far.captionOpacity - 0.15) < 1e-9);
});

test('computeMobileBannerParallax pushes media and fades caption smoothly', () => {
  const top = computeMobileBannerParallax(0, 800);
  assert.equal(top.mediaOffsetY, 0);
  assert.equal(top.mediaScale, 1);
  assert.equal(top.captionOpacity, 1);

  const far = computeMobileBannerParallax(2000, 800);
  assert.equal(far.mediaOffsetY, 800 * 0.46);
  assert.equal(far.mediaScale, 1.08);
  assert.equal(far.captionOpacity, 0.1);
});

test('computeCardViewportParallax stays inside photo bleed and fully settles above reveal zone', () => {
  const entering = computeCardViewportParallax(880, 320, 900);
  assert.equal(entering.isFullyRevealed, false);
  assert.ok(entering.revealOffsetY > 0);
  assert.ok(entering.revealRotateXDeg > 0);
  assert.ok(entering.photoShiftPercent < 0);
  assert.ok(Math.abs(entering.photoShiftPercent) <= CARD_PHOTO_SHIFT_PERCENT);

  const readingZone = computeCardViewportParallax(180, 320, 900);
  assert.equal(readingZone.isFullyRevealed, true);
  assert.equal(readingZone.revealOffsetY, 0);
  assert.equal(readingZone.revealScale, 1);
  assert.equal(readingZone.revealRotateXDeg, 0);
  assert.equal(readingZone.revealOpacity, 1);
  assert.ok(Math.abs(readingZone.photoShiftPercent) <= CARD_PHOTO_SHIFT_PERCENT);
});

test('computeWallPatternOffset wraps seamlessly within tile size', () => {
  assert.equal(computeWallPatternOffset(0), 0);
  assert.equal(computeWallPatternOffset(-50), 0);
  const wrapped = computeWallPatternOffset(10000);
  assert.ok(wrapped <= 0 && wrapped > -BG_PATTERN_TILE_SIZE);
});

test('computeScrollProgress clamps between 0 and 1', () => {
  assert.equal(computeScrollProgress(0, 2000, 800), 0);
  assert.equal(computeScrollProgress(600, 2000, 800), 0.5);
  assert.equal(computeScrollProgress(5000, 2000, 800), 1);
  assert.equal(computeScrollProgress(100, 600, 800), 0);
});

test('getMasonryColumnWeight anchors column 0 and staggers remaining columns', () => {
  assert.equal(getMasonryColumnWeight(0), 0);
  assert.equal(getMasonryColumnWeight(1), 1);
  assert.ok(getMasonryColumnWeight(2) < 0);
  assert.ok(getMasonryColumnWeight(3) > 0);
});

test('stepColumnInertia clamps impulse and settles cleanly to zero when idle', () => {
  const impulse = stepColumnInertia(0, 0, 1000, 16.7);
  assert.equal(impulse.target, MAX_COLUMN_INERTIA);
  assert.ok(impulse.current > 0);
  assert.equal(impulse.settled, false);

  let state = impulse;
  for (let i = 0; i < 160 && !state.settled; i += 1) {
    state = stepColumnInertia(state.target, state.current, 0, 16.7);
  }
  assert.equal(state.settled, true);
  assert.equal(state.target, 0);
  assert.equal(state.current, 0);
});
