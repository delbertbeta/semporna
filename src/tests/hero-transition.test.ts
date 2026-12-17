import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeAlbumModalRect,
  computeFlipCardMetrics,
  isRectVisibleInViewport,
  unscaleRectFromCenter,
} from '../utils/hero-transition.ts';

test('computeAlbumModalRect computes desktop 80% centered box and mobile fullscreen', () => {
  const desktop = computeAlbumModalRect(1500, 1000, false);
  assert.deepEqual(desktop, {
    left: 150,
    top: 100,
    width: 1200,
    height: 800,
  });

  const mobile = computeAlbumModalRect(390, 844, true);
  assert.deepEqual(mobile, {
    left: 0,
    top: 0,
    width: 390,
    height: 844,
  });
});

test('computeFlipCardMetrics keeps uniform scale and exact front-face crop for portrait card', () => {
  const targetRect = { left: 150, top: 100, width: 1200, height: 800 };
  const sourceRect = { left: 100, top: 200, width: 300, height: 400 };

  const metrics = computeFlipCardMetrics({
    sourceRect,
    sourceRadius: 8,
    targetRect,
    viewportWidth: 1500,
  });

  // scale = max(300/1200, 400/800) = 0.5 -> scaled target is 600x400, source is 300x400 -> 25% horizontal inset
  assert.equal(metrics.startScale, 0.5);
  assert.equal(metrics.frontInsetTopPct, 0);
  assert.equal(metrics.frontInsetLeftPct, 25);
  assert.equal(metrics.frontBoxWidthPct, 50);
  assert.equal(metrics.frontBoxHeightPct, 100);
  assert.equal(metrics.frontBorderRadiusPx, 16);
  assert.equal(metrics.flipDirection, 1);
  assert.equal(
    metrics.frontClipPath,
    'inset(0.000% 25.000% 0.000% 25.000% round 16.00px)'
  );
});

test('computeFlipCardMetrics flips leftward for right-side cards', () => {
  const targetRect = { left: 150, top: 100, width: 1200, height: 800 };
  const rightCard = { left: 1100, top: 200, width: 200, height: 200 };

  const metrics = computeFlipCardMetrics({
    sourceRect: rightCard,
    sourceRadius: 4,
    targetRect,
    viewportWidth: 1500,
  });

  assert.equal(metrics.flipDirection, -1);
});

test('unscaleRectFromCenter restores exact resting rect from scaled background stage', () => {
  const resting = { left: 100, top: 200, width: 300, height: 400 };
  const scale = 0.962;
  const vw = 1200;
  const vh = 800;

  const scaled = {
    left: vw / 2 + (resting.left - vw / 2) * scale,
    top: vh / 2 + (resting.top - vh / 2) * scale,
    width: resting.width * scale,
    height: resting.height * scale,
  };

  const restored = unscaleRectFromCenter(scaled, scale, vw, vh);
  assert.ok(Math.abs(restored.left - resting.left) < 0.01);
  assert.ok(Math.abs(restored.top - resting.top) < 0.01);
  assert.ok(Math.abs(restored.width - resting.width) < 0.01);
  assert.ok(Math.abs(restored.height - resting.height) < 0.01);
});

test('isRectVisibleInViewport rejects offscreen rects', () => {
  assert.equal(
    isRectVisibleInViewport({ left: 10, top: 10, width: 100, height: 100 }, 390, 844),
    true
  );
  assert.equal(
    isRectVisibleInViewport({ left: 10, top: -120, width: 100, height: 100 }, 390, 844),
    false
  );
});
