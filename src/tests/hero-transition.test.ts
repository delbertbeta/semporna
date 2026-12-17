import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeAlbumImageContainerRect,
  computeContainedRect,
  computeHeroFlight,
  isRectVisibleInViewport,
  unscaleRectFromCenter,
} from '../utils/hero-transition.ts';

test('computeAlbumImageContainerRect accounts for desktop sidebar and mobile fullscreen', () => {
  const desktop = computeAlbumImageContainerRect(1500, 1000, false);
  assert.deepEqual(desktop, {
    left: 150,
    top: 100,
    width: 700,
    height: 800,
  });

  const mobile = computeAlbumImageContainerRect(390, 844, true);
  assert.deepEqual(mobile, {
    left: 0,
    top: 0,
    width: 390,
    height: 844,
  });
});

test('computeContainedRect preserves aspect ratio for landscape and portrait images', () => {
  const container = { left: 100, top: 50, width: 800, height: 800 };

  const landscape = computeContainedRect(container, 2);
  assert.deepEqual(landscape, {
    left: 100,
    top: 250,
    width: 800,
    height: 400,
  });

  const portrait = computeContainedRect(container, 0.5);
  assert.deepEqual(portrait, {
    left: 300,
    top: 50,
    width: 400,
    height: 800,
  });
});

test('computeHeroFlight computes uniform scale and horizontal crop for wide photo in square card', () => {
  const targetRect = { left: 100, top: 200, width: 800, height: 400 };
  const sourceRect = { left: 50, top: 100, width: 200, height: 200 };

  const flight = computeHeroFlight({
    sourceRect,
    sourceRadius: 8,
    targetRect,
    naturalAspect: 2,
  });

  // virtual source width is 200 * 2 = 400 -> uniform scale 400 / 800 = 0.5
  assert.equal(flight.scale, 0.5);
  assert.match(flight.fromTransform, /scale\(0\.50000\)/);
  // 25% cropped on left and right, radius 8 / 0.5 = 16px
  assert.equal(flight.fromClipPath, 'inset(0.000% 25.000% 0.000% 25.000% round 16.00px)');
  assert.equal(flight.toClipPath, 'inset(0% 0% 0% 0% round 0px)');
});

test('unscaleRectFromCenter restores exact resting rect from scaled background stage', () => {
  const resting = { left: 100, top: 200, width: 300, height: 400 };
  const scale = 0.968;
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
  assert.equal(
    isRectVisibleInViewport({ left: 10, top: 900, width: 100, height: 100 }, 390, 844),
    false
  );
});
