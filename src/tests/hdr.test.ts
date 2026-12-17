import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  getSdrPosterUrl,
  hasHdrPhoto,
  isLikelyHdrUrl,
} from '../utils/hdr.ts';

test('hasHdrPhoto only returns true when hdr.format is present', () => {
  assert.equal(hasHdrPhoto(null), false);
  assert.equal(hasHdrPhoto({ image: {} }), false);
  assert.equal(hasHdrPhoto({ image: { hdr: null } }), false);
  assert.equal(hasHdrPhoto({ image: { hdr: { format: '' } } }), false);
  assert.equal(
    hasHdrPhoto({ image: { hdr: { format: 'ultrahdr', headroom: 4.93 } } }),
    true
  );
});

test('isLikelyHdrUrl identifies JPEG poster URLs', () => {
  assert.equal(isLikelyHdrUrl('https://cdn.example.com/a_origin.jpg'), true);
  assert.equal(isLikelyHdrUrl('https://cdn.example.com/a_origin.JPEG?v=1'), true);
  assert.equal(isLikelyHdrUrl('https://cdn.example.com/a_origin.webp'), false);
  assert.equal(isLikelyHdrUrl(''), false);
});

test('getSdrPosterUrl picks SDR WebP for list cards and respects CSS limit support for banners', () => {
  const hdrPoster = {
    objectPath: 'https://cdn.example.com/a_origin.jpg',
    proxied: {
      '480p': 'https://cdn.example.com/a_480p.webp',
      '720p': 'https://cdn.example.com/a_720p.webp',
      '1080p': 'https://cdn.example.com/a_1080p.jpg',
    },
  };
  const sdrPoster = {
    objectPath: 'https://cdn.example.com/b_origin.webp',
    proxied: {
      '720p': 'https://cdn.example.com/b_720p.webp',
    },
  };

  // List cards always prefer 720p SDR WebP
  assert.equal(getSdrPosterUrl(hdrPoster), 'https://cdn.example.com/a_720p.webp');
  assert.equal(getSdrPosterUrl(sdrPoster), 'https://cdn.example.com/b_720p.webp');

  // Banner keeps high-res objectPath when browser honors CSS dynamic-range-limit
  assert.equal(
    getSdrPosterUrl(hdrPoster, {
      preferHighResWithCssLimit: true,
      cssLimitSupported: true,
    }),
    'https://cdn.example.com/a_origin.jpg'
  );

  // Banner falls back to 720p SDR WebP on Safari (no dynamic-range-limit) for JPEG posters
  assert.equal(
    getSdrPosterUrl(hdrPoster, {
      preferHighResWithCssLimit: true,
      cssLimitSupported: false,
    }),
    'https://cdn.example.com/a_720p.webp'
  );

  // Banner keeps high-res objectPath on Safari when poster is already SDR WebP
  assert.equal(
    getSdrPosterUrl(sdrPoster, {
      preferHighResWithCssLimit: true,
      cssLimitSupported: false,
    }),
    'https://cdn.example.com/b_origin.webp'
  );
});

test('outer list, banner, and hero overlay clamp dynamic range while album modal renders HDR and gates badge on HDR display', () => {
  const appCss = readFileSync(resolve(process.cwd(), 'src/app.css'), 'utf8');
  const cardSrc = readFileSync(
    resolve(process.cwd(), 'src/components/image-item.vue'),
    'utf8'
  );
  const bannerSrc = readFileSync(
    resolve(process.cwd(), 'src/components/full-screen-banner.vue'),
    'utf8'
  );
  const heroSrc = readFileSync(
    resolve(process.cwd(), 'src/components/album-hero-overlay.vue'),
    'utf8'
  );
  const sliderSrc = readFileSync(
    resolve(process.cwd(), 'src/components/album-modal-slider.vue'),
    'utf8'
  );
  const modalSrc = readFileSync(
    resolve(process.cwd(), 'src/components/album-modal.vue'),
    'utf8'
  );

  assert.match(appCss, /\.sdr-limit\s*{[^}]*dynamic-range-limit:\s*standard;/s);
  assert.match(cardSrc, /sdr-limit/);
  assert.match(cardSrc, /getSdrPosterUrl/);
  assert.match(bannerSrc, /sdr-limit/);
  assert.match(bannerSrc, /getSdrPosterUrl/);
  assert.match(heroSrc, /hero-front-img sdr-limit/);
  assert.match(heroSrc, /hero-back-photo sdr-limit/);
  assert.doesNotMatch(sliderSrc, /sdr-limit/);
  assert.match(modalSrc, /isHdrDisplay\.value && hasHdrPhoto\(currentPhoto\.value\)/);
  assert.match(modalSrc, /desktop-hdr-badge/);
  assert.match(modalSrc, /mobile-hdr-badge/);
});
