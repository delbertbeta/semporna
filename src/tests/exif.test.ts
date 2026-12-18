import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  formatEv,
  formatExposureTime,
  formatFNumber,
  formatFocalLength,
  formatIso,
} from '../utils/exif.ts';

test('formatEv converts ugly decimals and rounded values to 1/3 and 1/2 stops', () => {
  assert.equal(formatEv('+0.6666666666666666 ev'), '+2/3 ev');
  assert.equal(formatEv('-0.3333333333333333 ev'), '-1/3 ev');
  assert.equal(formatEv('+0.7 ev'), '+2/3 ev');
  assert.equal(formatEv('-0.7 ev'), '-2/3 ev');
  assert.equal(formatEv('+1.3 ev'), '+1 1/3 ev');
  assert.equal(formatEv('-1.6666666 ev'), '-1 2/3 ev');
  assert.equal(formatEv('+0.5 ev'), '+1/2 ev');
  assert.equal(formatEv('0.0 ev'), '0 ev');
  assert.equal(formatEv('0 ev'), '0 ev');
  assert.equal(formatEv('-1.0 ev'), '-1 ev');
  assert.equal(formatEv('+1 ev'), '+1 ev');
  assert.equal(formatEv('+2/3 ev'), '+2/3 ev');
  assert.equal(formatEv('-1 1/3 ev'), '-1 1/3 ev');
  assert.equal(formatEv('+0.2 ev'), '+0.2 ev');
  assert.equal(formatEv(''), '');
  assert.equal(formatEv(null), '');
});

test('formatFNumber, formatFocalLength, formatExposureTime, and formatIso normalize cleanly', () => {
  assert.equal(formatFNumber('ƒ 1.77999997'), 'ƒ 1.8');
  assert.equal(formatFNumber('f/4.0'), 'ƒ 4');
  assert.equal(formatFNumber('ƒ 5.6'), 'ƒ 5.6');
  assert.equal(formatFocalLength('35.2 mm'), '35 mm');
  assert.equal(formatFocalLength('24'), '24 mm');
  assert.equal(formatExposureTime('0.008'), '1/125s');
  assert.equal(formatExposureTime('1/250s'), '1/250s');
  assert.equal(formatExposureTime('0.5'), '1/2s');
  assert.equal(formatExposureTime('0.6'), '0.6s');
  assert.equal(formatExposureTime('1.5'), '1.5s');
  assert.equal(formatExposureTime('25s'), '25s');
  assert.equal(formatIso('ISO 400'), 'ISO 400');
  assert.equal(formatIso('100'), 'ISO 100');
});

test('album-modal-info keeps stable transition key in unified caption mode so page flips do not animate', () => {
  const infoSrc = readFileSync(
    resolve(process.cwd(), 'src/components/album-modal-info.vue'),
    'utf8'
  );
  const modalSrc = readFileSync(
    resolve(process.cwd(), 'src/components/album-modal.vue'),
    'utf8'
  );

  assert.match(infoSrc, /:key="captionKey"/);
  assert.match(infoSrc, /isUnifiedCaption\.value\s*\?\s*`unified-/);
  assert.match(modalSrc, /activeCaptionTitle/);
  assert.match(modalSrc, /activeCaptionDescription/);
});
