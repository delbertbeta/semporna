import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_MOBILE_BANNER_VARIANT,
  computeScrollProgress,
  parseMobileBannerVariant,
  usesPaperMobileHeader,
} from '../utils/mobile-banner.ts';

test('parseMobileBannerVariant resolves cereal, diptych, and kinetic aliases', () => {
  assert.equal(parseMobileBannerVariant(''), DEFAULT_MOBILE_BANNER_VARIANT);
  assert.equal(parseMobileBannerVariant(undefined), DEFAULT_MOBILE_BANNER_VARIANT);
  assert.equal(parseMobileBannerVariant('?mb=cereal'), 'cereal');
  assert.equal(parseMobileBannerVariant('?mb=1'), 'cereal');
  assert.equal(parseMobileBannerVariant('?mb=diptych'), 'diptych');
  assert.equal(parseMobileBannerVariant('?mb=2'), 'diptych');
  assert.equal(parseMobileBannerVariant('?mb=kinetic'), 'kinetic');
  assert.equal(parseMobileBannerVariant('?mb=3'), 'kinetic');
  assert.equal(parseMobileBannerVariant('?mobileBanner=KINETIC'), 'kinetic');
  assert.equal(parseMobileBannerVariant('?mb=unknown'), DEFAULT_MOBILE_BANNER_VARIANT);
});

test('usesPaperMobileHeader keeps paper status bar for cereal and diptych, full-bleed for kinetic', () => {
  assert.equal(usesPaperMobileHeader('cereal'), true);
  assert.equal(usesPaperMobileHeader('diptych'), true);
  assert.equal(usesPaperMobileHeader('kinetic'), false);
});

test('computeScrollProgress clamps cleanly between 0 and 1', () => {
  assert.equal(computeScrollProgress(-10, 260), 0);
  assert.equal(computeScrollProgress(0, 260), 0);
  assert.equal(computeScrollProgress(130, 260), 0.5);
  assert.equal(computeScrollProgress(500, 260), 1);
});
