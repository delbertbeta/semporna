import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { shouldEnableImageItemHover } from '../utils/image-item-hover.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const imageItemSource = fs.readFileSync(
  path.resolve(__dirname, '../components/image-item.vue'),
  'utf8'
);

test('disables image item hover on mobile', () => {
  assert.equal(shouldEnableImageItemHover(true), false);
});

test('keeps image item hover enabled on desktop', () => {
  assert.equal(shouldEnableImageItemHover(false), true);
});

test('uses fractional negative rotateY angles so CSS minification never folds them into 300+ deg', () => {
  const integerNegativeRotateY = imageItemSource.match(/rotateY\(-\d+deg\)/g);
  assert.equal(integerNegativeRotateY, null);
  assert.match(imageItemSource, /rotateY\(-27\.5deg\)/);
  assert.equal(imageItemSource.includes('filter: blur('), false);
});
