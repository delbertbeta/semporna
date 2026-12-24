import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getAlbumSliderKey,
  getIndicatorDotOpacity,
  getIndicatorDotScale,
  getInitialAlbumPhotoIndex,
  resolveScrubSlideIndex,
} from '../utils/album-slider.ts';

test('returns a stable empty key when album data is unavailable', () => {
  assert.equal(getAlbumSliderKey(null), 'album-empty');
});

test('includes album id and ordered photo ids in slider key', () => {
  assert.equal(
    getAlbumSliderKey({
      id: 18,
      photos: [{ id: 3 }, { id: 7 }, { id: 11 }],
    }),
    'album-18:3,7,11'
  );
});

test('changes key when photo ordering changes', () => {
  assert.notEqual(
    getAlbumSliderKey({
      id: 18,
      photos: [{ id: 3 }, { id: 7 }],
    }),
    getAlbumSliderKey({
      id: 18,
      photos: [{ id: 7 }, { id: 3 }],
    })
  );
});

test('getIndicatorDotScale shrinks with distance and clamps to a minimum floor', () => {
  assert.equal(getIndicatorDotScale(0), 1);
  assert.equal(getIndicatorDotScale(1), 0.82);
  assert.equal(getIndicatorDotScale(-1), 0.82);
  assert.equal(getIndicatorDotScale(2), 0.66);
  assert.equal(getIndicatorDotScale(3), 0.52);
  assert.equal(getIndicatorDotScale(12), 0.52);
  assert.equal(getIndicatorDotOpacity(0), 1);
  assert.equal(getIndicatorDotOpacity(8), 0.32);
});

test('resolveScrubSlideIndex maps pointer X across bar width and clamps edges', () => {
  assert.equal(resolveScrubSlideIndex(0, 10, 300, 5), 0);
  assert.equal(resolveScrubSlideIndex(10, 10, 300, 5), 0);
  assert.equal(resolveScrubSlideIndex(160, 10, 300, 5), 2);
  assert.equal(resolveScrubSlideIndex(310, 10, 300, 5), 4);
  assert.equal(resolveScrubSlideIndex(999, 10, 300, 5), 4);
  assert.equal(resolveScrubSlideIndex(100, 10, 300, 1), 0);
});

test('getInitialAlbumPhotoIndex selects the cover photo marked isPost and falls back to 0', () => {
  assert.equal(
    getInitialAlbumPhotoIndex({
      id: 'album-1',
      photos: [
        { id: 1, isPost: false },
        { id: 2, isPost: false },
        { id: 3, isPost: true },
      ],
    }),
    2
  );
  assert.equal(
    getInitialAlbumPhotoIndex({
      id: 'album-2',
      photos: [{ id: 1, isPost: false }],
    }),
    0
  );
  assert.equal(getInitialAlbumPhotoIndex(null), 0);
});
