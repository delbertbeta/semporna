<template>
  <section
    class="full-screen-banner kinetic-banner"
    :class="{
      'is-sweeping': isIntroSweeping,
      'is-sweep-finale': isSweepFinale,
    }"
    :data-intro-stage="homeIntroStage"
    aria-roledescription="carousel"
    aria-label="精选相册"
  >
    <div class="kinetic-wrapper">
      <div
        v-if="targetAlbums.length && activeAlbum"
        class="kinetic-frame"
        :style="kineticFrameStyle"
        role="button"
        tabindex="0"
        :aria-label="`打开 ${formatLocation(activeAlbum)}`"
        @pointerdown="handleSwipePointerDown"
        @pointerup="handleSwipePointerUp"
        @pointercancel="resetSwipePointer"
        @click="handleMainPrintClick"
      >
        <!-- Preload all featured posters behind the darkroom veil so the intro sweep has zero blank frames -->
        <div class="preload-bin" aria-hidden="true">
          <img
            v-for="album in targetAlbums"
            :key="`preload-${album.id}`"
            class="sdr-limit"
            :src="getBannerPosterSrc(album)"
            alt=""
            decoding="async"
          />
        </div>

        <div class="kinetic-parallax-layer" :style="kineticPhotoStyle">
          <img
            v-if="outgoingAlbum"
            :key="`out-${outgoingAlbum.id}-${transitionSeq}`"
            class="kinetic-photo is-outgoing sdr-limit"
            :class="slideDirection > 0 ? 'dir-next' : 'dir-prev'"
            :style="wipeDurationStyle"
            :src="getBannerPosterSrc(outgoingAlbum)"
            alt=""
          />
          <img
            :key="`in-${activeAlbum.id}-${transitionSeq}`"
            class="kinetic-photo is-active sdr-limit"
            :class="[
              activeWipeClass,
              {
                'is-hero-hidden':
                  hiddenSourceKey === `banner:${activeAlbum.id}`,
              },
            ]"
            :style="wipeDurationStyle"
            :data-album-banner-id="activeAlbum.id"
            :src="getBannerPosterSrc(activeAlbum)"
            :alt="formatLocation(activeAlbum)"
          />
        </div>

        <div class="kinetic-top-scrim" aria-hidden="true" />
        <div v-show="!isAnyModalOpen" class="kinetic-masthead">
          <div class="masthead-brand">
            <img
              class="masthead-logo"
              src="../assets/img/logo.png"
              alt="Delbert & Shyrii"
            />
            <span class="masthead-name">DELBERT &amp; SHYRII</span>
          </div>
          <button
            v-if="targetAlbums.length > 1"
            type="button"
            class="masthead-issue"
            aria-label="切换下一期精选"
            @click.stop="stepSlide(1)"
          >
            {{ formatIndex(activeIndex) }} / {{ formatIndex(targetAlbums.length - 1) }}
          </button>
        </div>

        <div class="kinetic-bottom-scrim" aria-hidden="true" />
        <div
          v-show="!isIntroSweeping || isSweepFinale"
          :key="`kinetic-cap-${activeAlbum.id}-${captionSeq}`"
          class="kinetic-caption"
          :class="{ 'is-switched': captionSeq > 0 }"
          aria-hidden="true"
        >
          <div class="kinetic-title">{{ formatLocation(activeAlbum) }}</div>
          <div class="kinetic-meta">{{ formatDate(activeAlbum) }}</div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import dayjs from 'dayjs';

import { AlbumMeta } from '@/typings';
import { useAlbumStore } from '@/store/album';
import { useAppStore } from '@/store';
import { getSdrPosterUrl } from '@/utils/hdr';
import {
  buildIntroSweepSchedule,
  computeScrollProgress,
} from '@/utils/mobile-banner';

const MANUAL_WIPE_MS = 680;
const AUTOPLAY_INTERVAL_MS = 8000;

const albumStore = useAlbumStore();
const appStore = useAppStore();
const { albums } = storeToRefs(albumStore);
const { isAnyModalOpen, hiddenSourceKey, homeIntroStage } =
  storeToRefs(appStore);

const targetAlbums = computed(() => albums.value.slice(0, 5));
const activeIndex = ref(0);
const outgoingIndex = ref<number | null>(null);
const slideDirection = ref<1 | -1>(1);
const transitionSeq = ref(0);
const captionSeq = ref(0);
const activeWipeMs = ref(MANUAL_WIPE_MS);
const activeWipeClass = ref<
  '' | 'is-wiping-next' | 'is-wiping-prev' | 'is-wiping-finale'
>('');
const isIntroSweeping = ref(false);
const isSweepFinale = ref(false);

let outgoingTimer: ReturnType<typeof setTimeout> | null = null;
let autoplayTimer: ReturnType<typeof setTimeout> | null = null;
let sweepTimers: ReturnType<typeof setTimeout>[] = [];
let hasPlayedIntroSweep = false;

const activeAlbum = computed(
  () => targetAlbums.value[activeIndex.value] ?? targetAlbums.value[0] ?? null
);

const outgoingAlbum = computed(() =>
  outgoingIndex.value !== null
    ? targetAlbums.value[outgoingIndex.value] ?? null
    : null
);

const wipeDurationStyle = computed(() => ({
  '--wipe-duration': `${activeWipeMs.value}ms`,
}));

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const clearOutgoingTimer = () => {
  if (outgoingTimer) {
    clearTimeout(outgoingTimer);
    outgoingTimer = null;
  }
};

const clearAutoplayTimer = () => {
  if (autoplayTimer) {
    clearTimeout(autoplayTimer);
    autoplayTimer = null;
  }
};

const clearSweepTimers = () => {
  sweepTimers.forEach((timer) => clearTimeout(timer));
  sweepTimers = [];
};

const stopIntroSweep = () => {
  clearSweepTimers();
  isIntroSweeping.value = false;
  isSweepFinale.value = false;
};

const scheduleAutoplay = () => {
  clearAutoplayTimer();
  if (
    prefersReducedMotion() ||
    isAnyModalOpen.value ||
    isIntroSweeping.value ||
    homeIntroStage.value !== 'done' ||
    targetAlbums.value.length <= 1
  ) {
    return;
  }
  autoplayTimer = setTimeout(() => {
    autoplayTimer = null;
    stepSlide(1);
  }, AUTOPLAY_INTERVAL_MS);
};

const transitionToIndex = (
  nextIdx: number,
  direction: 1 | -1,
  wipeMs: number,
  updateCaption: boolean,
  isFinale = false
) => {
  clearOutgoingTimer();
  outgoingIndex.value = activeIndex.value;
  slideDirection.value = direction;
  activeWipeMs.value = wipeMs;
  activeWipeClass.value = isFinale
    ? 'is-wiping-finale'
    : direction > 0
      ? 'is-wiping-next'
      : 'is-wiping-prev';
  activeIndex.value = nextIdx;
  transitionSeq.value += 1;
  if (updateCaption) {
    captionSeq.value += 1;
  }

  outgoingTimer = setTimeout(() => {
    outgoingIndex.value = null;
    activeWipeClass.value = '';
    outgoingTimer = null;
  }, wipeMs + 40);
};

const startIntroSweep = () => {
  if (hasPlayedIntroSweep || prefersReducedMotion()) {
    return;
  }
  const schedule = buildIntroSweepSchedule(targetAlbums.value.length);
  if (schedule.length === 0) {
    return;
  }

  hasPlayedIntroSweep = true;
  clearSweepTimers();
  clearAutoplayTimer();
  isIntroSweeping.value = true;
  isSweepFinale.value = false;

  // Start immediately on step 0 (album index 1) as the darkroom unveils
  activeIndex.value = schedule[0].albumIndex;
  outgoingIndex.value = null;

  schedule.slice(1).forEach((step) => {
    const timer = setTimeout(() => {
      if (step.isFinale) {
        isSweepFinale.value = true;
      }
      transitionToIndex(
        step.albumIndex,
        1,
        step.wipeMs,
        step.isFinale,
        step.isFinale
      );

      if (step.isFinale) {
        const settleTimer = setTimeout(() => {
          isIntroSweeping.value = false;
          isSweepFinale.value = false;
          activeWipeMs.value = MANUAL_WIPE_MS;
          scheduleAutoplay();
        }, step.wipeMs + 40);
        sweepTimers.push(settleTimer);
      }
    }, step.atMs);
    sweepTimers.push(timer);
  });
};

// Trigger reel sweep once data is ready and darkroom opens
watch(
  [homeIntroStage, () => targetAlbums.value.length],
  ([stage, len]) => {
    if (stage === 'entering' && len > 1 && !hasPlayedIntroSweep) {
      startIntroSweep();
    } else if (stage === 'done' && !isIntroSweeping.value) {
      scheduleAutoplay();
    }
  },
  { immediate: true }
);

watch(isAnyModalOpen, (open) => {
  if (open) {
    clearAutoplayTimer();
  } else {
    scheduleAutoplay();
  }
});

watch(
  () => targetAlbums.value.length,
  (len) => {
    if (len > 0 && activeIndex.value >= len) {
      activeIndex.value = 0;
      outgoingIndex.value = null;
    }
  }
);

// Scroll-linked kinetic contraction into cotton-paper gallery
const scrollProgress = ref(0);
let rafId: number | null = null;

const syncScrollProgress = () => {
  rafId = null;
  if (prefersReducedMotion()) {
    scrollProgress.value = 0;
    return;
  }
  scrollProgress.value = computeScrollProgress(window.scrollY, 260);
};

const handleWindowScroll = () => {
  if (rafId !== null) {
    return;
  }
  rafId = window.requestAnimationFrame(syncScrollProgress);
};

onMounted(() => {
  syncScrollProgress();
  window.addEventListener('scroll', handleWindowScroll, { passive: true });
});

onBeforeUnmount(() => {
  clearOutgoingTimer();
  clearAutoplayTimer();
  clearSweepTimers();
  window.removeEventListener('scroll', handleWindowScroll);
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
});

const kineticFrameStyle = computed(() => {
  const p = scrollProgress.value;
  if (p <= 0) {
    return undefined;
  }
  const scale = 1 - p * 0.085;
  const shiftY = p * 10;
  const radius = p * 22;
  return {
    transform: `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`,
    borderRadius: `${radius.toFixed(1)}px`,
  };
});

const kineticPhotoStyle = computed(() => {
  const p = scrollProgress.value;
  if (p <= 0) {
    return undefined;
  }
  return {
    transform: `translate3d(0, ${(p * 28).toFixed(1)}px, 0) scale(${(
      1 +
      p * 0.045
    ).toFixed(4)})`,
  };
});

const getBannerPosterSrc = (album: AlbumMeta) =>
  getSdrPosterUrl(album.poster, { preferHighResWithCssLimit: true });

const formatLocation = (album: AlbumMeta) =>
  [album.mainArea, album.subArea].filter(Boolean).join(' · ');

const formatDate = (album: AlbumMeta) => dayjs(album.date).format('YYYY.MM');

const formatIndex = (idx: number) => String(idx + 1).padStart(2, '0');

const stepSlide = (delta: 1 | -1) => {
  const total = targetAlbums.value.length;
  if (total <= 1) {
    return;
  }
  if (isIntroSweeping.value) {
    stopIntroSweep();
  }
  if (homeIntroStage.value !== 'done') {
    appStore.completeIntroEntrance();
  }

  const nextIdx = (activeIndex.value + delta + total) % total;
  transitionToIndex(nextIdx, delta, MANUAL_WIPE_MS, true);
  scheduleAutoplay();
};

// Axis-locked horizontal swipe on kinetic cover
let pointerId: number | null = null;
let startX = 0;
let startY = 0;
let suppressNextClick = false;

const resetSwipePointer = () => {
  pointerId = null;
};

const handleSwipePointerDown = (event: PointerEvent) => {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return;
  }
  pointerId = event.pointerId;
  startX = event.clientX;
  startY = event.clientY;
  suppressNextClick = false;
};

const handleSwipePointerUp = (event: PointerEvent) => {
  if (pointerId !== event.pointerId) {
    return;
  }
  const dx = event.clientX - startX;
  const dy = event.clientY - startY;
  pointerId = null;

  if (Math.abs(dx) >= 32 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    suppressNextClick = true;
    stepSlide(dx < 0 ? 1 : -1);
  }
};

const handleMainPrintClick = (event: Event) => {
  if (suppressNextClick) {
    suppressNextClick = false;
    return;
  }
  if (isIntroSweeping.value) {
    stopIntroSweep();
  }
  if (!activeAlbum.value) {
    return;
  }
  const root = (event.currentTarget as HTMLElement | null)?.closest(
    '.kinetic-banner'
  );
  const img = root?.querySelector(
    'img.kinetic-photo.is-active'
  ) as HTMLImageElement | null;
  void appStore.openAlbumModal(activeAlbum.value, {
    el: img,
    sourceKind: 'banner',
  });
};
</script>

<style lang="less" scoped>
@glide-ease: cubic-bezier(0.22, 1, 0.36, 1);

.kinetic-banner {
  position: relative;
  width: 100%;
  box-sizing: border-box;
}

.preload-bin {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}

.kinetic-wrapper {
  position: relative;
  width: 100%;
  height: 86svh;
  min-height: 520px;
  max-height: 760px;
}

.kinetic-frame {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #1a1815;
  cursor: pointer;
  touch-action: pan-y;
  transform-origin: center top;
  will-change: transform, border-radius;
}

.kinetic-parallax-layer {
  position: absolute;
  inset: 0;
  will-change: transform;
}

.kinetic-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  pointer-events: none;

  &.is-active {
    z-index: 2;
  }

  &.is-outgoing {
    z-index: 1;
  }

  &.is-outgoing.dir-next {
    animation: photo-outgoing-next var(--wipe-duration, 680ms) @glide-ease both;
  }

  &.is-outgoing.dir-prev {
    animation: photo-outgoing-prev var(--wipe-duration, 680ms) @glide-ease both;
  }

  &.is-wiping-next {
    animation: photo-wipe-next var(--wipe-duration, 680ms) @glide-ease both;
  }

  &.is-wiping-prev {
    animation: photo-wipe-prev var(--wipe-duration, 680ms) @glide-ease both;
  }

  &.is-wiping-finale {
    animation: photo-wipe-finale var(--wipe-duration, 640ms) @glide-ease both;
  }

  &.is-hero-hidden {
    opacity: 0;
  }
}

@keyframes photo-wipe-next {
  from {
    clip-path: inset(0 0 0 100%);
    transform: scale(1.06) translateX(14px);
  }
  to {
    clip-path: inset(0 0 0 0);
    transform: scale(1) translateX(0);
  }
}

@keyframes photo-wipe-prev {
  from {
    clip-path: inset(0 100% 0 0);
    transform: scale(1.06) translateX(-14px);
  }
  to {
    clip-path: inset(0 0 0 0);
    transform: scale(1) translateX(0);
  }
}

@keyframes photo-wipe-finale {
  from {
    clip-path: inset(0 0 0 100%);
    transform: scale(1.08) translateX(18px);
    filter: blur(4px) brightness(0.84) saturate(0.75);
  }
  to {
    clip-path: inset(0 0 0 0);
    transform: scale(1) translateX(0);
    filter: blur(0) brightness(1) saturate(1);
  }
}

@keyframes photo-outgoing-next {
  from {
    transform: translateX(0);
    filter: brightness(1);
  }
  to {
    transform: translateX(-16px);
    filter: brightness(0.84);
  }
}

@keyframes photo-outgoing-prev {
  from {
    transform: translateX(0);
    filter: brightness(1);
  }
  to {
    transform: translateX(16px);
    filter: brightness(0.84);
  }
}

.kinetic-top-scrim {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: calc(env(safe-area-inset-top, 0px) + 74px);
  z-index: 3;
  pointer-events: none;
  background: linear-gradient(
    to bottom,
    rgba(16, 14, 12, 0.34) 0%,
    rgba(16, 14, 12, 0.1) 58%,
    rgba(16, 14, 12, 0) 100%
  );
}

.kinetic-masthead {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 4;
  padding: calc(env(safe-area-inset-top, 0px) + 14px) 20px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.masthead-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.masthead-logo {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  flex: 0 0 auto;
  filter: drop-shadow(0 1px 4px rgba(0, 0, 0, 0.32));
}

.masthead-name {
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.24em;
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.32);
  white-space: nowrap;
}

.masthead-issue {
  flex-shrink: 0;
  padding: 4px 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  font-family: inherit;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.14em;
  color: rgba(255, 255, 255, 0.82);
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.32);
  transition: opacity 160ms ease;

  &:active {
    opacity: 0.45;
  }
}

.kinetic-bottom-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 192px;
  z-index: 3;
  pointer-events: none;
  background: linear-gradient(
    to top,
    rgba(15, 13, 11, 0.64) 0%,
    rgba(15, 13, 11, 0.22) 56%,
    rgba(15, 13, 11, 0) 100%
  );
}

.kinetic-caption {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 22px;
  z-index: 4;
  pointer-events: none;

  &.is-switched {
    animation: kinetic-caption-rise 460ms @glide-ease both;
  }
}

.kinetic-title {
  font-size: 28px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: 0.01em;
  color: #ffffff;
  text-shadow: 0 2px 14px rgba(0, 0, 0, 0.28);
}

.kinetic-meta {
  margin-top: 6px;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.16em;
  color: rgba(255, 255, 255, 0.8);
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.28);
}

@keyframes kinetic-caption-rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* =========================================================
 * Darkroom Aperture Entrance
 * ========================================================= */
.kinetic-banner[data-intro-stage='loading'] {
  .kinetic-photo,
  .kinetic-masthead,
  .kinetic-caption {
    opacity: 0;
  }
}

.kinetic-banner[data-intro-stage='entering']:not(.is-sweeping) {
  .kinetic-photo.is-active {
    animation: kinetic-darkroom-photo 840ms @glide-ease both;
  }

  .kinetic-caption {
    animation: kinetic-caption-rise 480ms @glide-ease 220ms both;
  }
}

.kinetic-banner[data-intro-stage='entering'] {
  .kinetic-masthead {
    animation: kinetic-masthead-in 420ms var(--ease-out) 120ms both;
  }
}

.kinetic-banner.is-sweeping
  .kinetic-photo.is-active:not(.is-wiping-next):not(.is-wiping-prev):not(.is-wiping-finale) {
  animation: kinetic-sweep-open 360ms @glide-ease both;
}

@keyframes kinetic-darkroom-photo {
  from {
    opacity: 0;
    transform: scale(1.09);
    filter: blur(9px) brightness(0.68) saturate(0.46);
  }
  to {
    opacity: 1;
    transform: scale(1);
    filter: blur(0) brightness(1) saturate(1);
  }
}

@keyframes kinetic-sweep-open {
  from {
    opacity: 0;
    transform: scale(1.07);
    filter: blur(6px) brightness(0.74) saturate(0.6);
  }
  to {
    opacity: 1;
    transform: scale(1);
    filter: blur(0) brightness(1) saturate(1);
  }
}

@keyframes kinetic-masthead-in {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .kinetic-banner {
    .kinetic-photo,
    .kinetic-masthead,
    .kinetic-caption {
      opacity: 1 !important;
      animation: none !important;
    }
  }
}
</style>
