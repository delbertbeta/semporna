import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_MOBILE_BANNER_VARIANT,
  parseMobileBannerVariant,
  usesPaperMobileHeader,
} from '../utils/mobile-banner.ts';

test('parseMobileBannerVariant resolves mb and mobileBanner query aliases', () => {
  assert.equal(parseMobileBannerVariant(''), DEFAULT_MOBILE_BANNER_VARIANT);
  assert.equal(parseMobileBannerVariant(undefined), DEFAULT_MOBILE_BANNER_VARIANT);
  assert.equal(parseMobileBannerVariant('?mb=peek'), 'peek');
  assert.equal(parseMobileBannerVariant('?mb=1'), 'peek');
  assert.equal(parseMobileBannerVariant('?mb=print'), 'print');
  assert.equal(parseMobileBannerVariant('?mb=2'), 'print');
  assert.equal(parseMobileBannerVariant('?mb=cinema'), 'cinema');
  assert.equal(parseMobileBannerVariant('?mb=3'), 'cinema');
  assert.equal(parseMobileBannerVariant('?mobileBanner=PRINT'), 'print');
  assert.equal(parseMobileBannerVariant('?mb=unknown'), DEFAULT_MOBILE_BANNER_VARIANT);
});

test('usesPaperMobileHeader enables paper header for peek and print but not cinema', () => {
  assert.equal(usesPaperMobileHeader('peek'), true);
  assert.equal(usesPaperMobileHeader('print'), true);
  assert.equal(usesPaperMobileHeader('cinema'), false);
});
