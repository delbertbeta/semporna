import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_MOBILE_BANNER_VARIANT,
  parseMobileBannerVariant,
  resolveScrubFrameIndex,
} from '../utils/mobile-banner.ts';

test('parseMobileBannerVariant resolves accordion and loupe aliases', () => {
  assert.equal(parseMobileBannerVariant(''), DEFAULT_MOBILE_BANNER_VARIANT);
  assert.equal(parseMobileBannerVariant(undefined), DEFAULT_MOBILE_BANNER_VARIANT);
  assert.equal(parseMobileBannerVariant('?mb=accordion'), 'accordion');
  assert.equal(parseMobileBannerVariant('?mb=2'), 'accordion');
  assert.equal(parseMobileBannerVariant('?mb=loupe'), 'loupe');
  assert.equal(parseMobileBannerVariant('?mb=3'), 'loupe');
  assert.equal(parseMobileBannerVariant('?mobileBanner=LOUPE'), 'loupe');
  assert.equal(parseMobileBannerVariant('?mb=unknown'), DEFAULT_MOBILE_BANNER_VARIANT);
});

test('resolveScrubFrameIndex maps pointer X across contact strip and clamps edges', () => {
  assert.equal(resolveScrubFrameIndex(0, 10, 500, 5), 0);
  assert.equal(resolveScrubFrameIndex(10, 10, 500, 5), 0);
  assert.equal(resolveScrubFrameIndex(150, 10, 500, 5), 1);
  assert.equal(resolveScrubFrameIndex(260, 10, 500, 5), 2);
  assert.equal(resolveScrubFrameIndex(510, 10, 500, 5), 4);
  assert.equal(resolveScrubFrameIndex(999, 10, 500, 5), 4);
});
