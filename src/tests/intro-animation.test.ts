import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BANNER_PANEL_STAGGER_MS,
  CARD_INTRO_STAGGER_MS,
  DEFAULT_INTRO_VARIANT,
  getBannerPanelIntroDelayMs,
  getCardIntroDelayMs,
  parseIntroVariant,
} from '../utils/intro-animation.ts';

test('parseIntroVariant resolves named variants, numeric aliases, off, and default', () => {
  assert.equal(parseIntroVariant(''), DEFAULT_INTRO_VARIANT);
  assert.equal(parseIntroVariant(undefined), DEFAULT_INTRO_VARIANT);
  assert.equal(parseIntroVariant('?intro=curtain'), 'curtain');
  assert.equal(parseIntroVariant('?intro=1'), 'curtain');
  assert.equal(parseIntroVariant('?intro=darkroom'), 'darkroom');
  assert.equal(parseIntroVariant('?intro=2'), 'darkroom');
  assert.equal(parseIntroVariant('?intro=choreo'), 'choreo');
  assert.equal(parseIntroVariant('?intro=3'), 'choreo');
  assert.equal(parseIntroVariant('?intro=OFF'), 'off');
  assert.equal(parseIntroVariant('?intro=0'), 'off');
  assert.equal(parseIntroVariant('?foo=bar&intro=unknown'), DEFAULT_INTRO_VARIANT);
});

test('card stagger delays are non-uniform, strictly shrinking, and capped after index 5', () => {
  const gaps: number[] = [];
  for (let i = 1; i < CARD_INTRO_STAGGER_MS.length; i += 1) {
    gaps.push(CARD_INTRO_STAGGER_MS[i] - CARD_INTRO_STAGGER_MS[i - 1]);
  }
  for (let i = 1; i < gaps.length; i += 1) {
    assert.ok(gaps[i] < gaps[i - 1], `expected shrinking gaps, got ${gaps.join(',')}`);
  }

  assert.equal(getCardIntroDelayMs(-1), CARD_INTRO_STAGGER_MS[0]);
  assert.equal(getCardIntroDelayMs(0), CARD_INTRO_STAGGER_MS[0]);
  assert.equal(
    getCardIntroDelayMs(20),
    CARD_INTRO_STAGGER_MS[CARD_INTRO_STAGGER_MS.length - 1]
  );
});

test('banner panel stagger delays clamp cleanly to the 5-panel schedule', () => {
  assert.equal(getBannerPanelIntroDelayMs(0), BANNER_PANEL_STAGGER_MS[0]);
  assert.equal(getBannerPanelIntroDelayMs(4), BANNER_PANEL_STAGGER_MS[4]);
  assert.equal(getBannerPanelIntroDelayMs(10), BANNER_PANEL_STAGGER_MS[4]);
});
