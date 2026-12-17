import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  canAutoplayLivePhoto,
  getLivePhotoReplayKey,
  hasLivePhoto,
} from '../utils/live-photo.ts';

test('hasLivePhoto only returns true when a video path exists', () => {
  assert.equal(hasLivePhoto(null), false);
  assert.equal(hasLivePhoto({ image: {} }), false);
  assert.equal(
    hasLivePhoto({
      image: {
        livePhoto: {
          videoPath: 'https://cdn.example.com/live.mp4',
          mime: 'video/mp4',
        },
      },
    }),
    true
  );
});

test('canAutoplayLivePhoto requires a live photo and enabled autoplay', () => {
  const livePhoto = {
    image: {
      livePhoto: {
        videoPath: 'https://cdn.example.com/live.mp4',
        mime: 'video/mp4',
      },
    },
  };

  assert.equal(canAutoplayLivePhoto(livePhoto, true), true);
  assert.equal(canAutoplayLivePhoto(livePhoto, false), false);
  assert.equal(canAutoplayLivePhoto({ image: {} }, true), false);
});

test('getLivePhotoReplayKey changes when play signal changes', () => {
  assert.equal(getLivePhotoReplayKey(5, 0), 'live-photo-5-0');
  assert.equal(getLivePhotoReplayKey(5, 1), 'live-photo-5-1');
});

test('uses unified top-left live photo pill and checkmark dropdown on desktop and mobile', () => {
  const badgesSource = readFileSync(
    resolve(process.cwd(), 'src/components/album-media-badges.vue'),
    'utf8'
  );
  const modalSource = readFileSync(
    resolve(process.cwd(), 'src/components/album-modal.vue'),
    'utf8'
  );

  assert.match(badgesSource, /live-pill/);
  assert.match(badgesSource, /live-dropdown/);
  assert.match(badgesSource, /CheckIcon/);
  assert.match(badgesSource, /role="menuitemcheckbox"/);
  assert.match(modalSource, /<album-media-badges[\s\S]*desktop-hdr-badge/);
  assert.match(modalSource, /<album-media-badges[\s\S]*mobile-hdr-badge/);
});
