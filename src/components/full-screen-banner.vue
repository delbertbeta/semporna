<template>
  <section
    class="full-screen-banner kinetic-banner"
    :data-intro-stage="homeIntroStage"
    aria-roledescription="carousel"
    aria-label="精选相册"
  >
    <div class="kinetic-wrapper">
      <div
        v-if="targetAlbums.length && activeAlbum"
        class="kinetic-frame"
        role="button"
        tabindex="0"
        :aria-label="`打开 ${formatLocation(activeAlbum)}`"
        @pointerdown="handleSwipePointerDown"
        @pointerup="handleSwipePointerUp"
        @pointercancel="resetSwipePointer"
        @click="handleMainPrintClick"
      >
        <div class="kinetic-photo-layer">
          <img
            v-if="outgoingAlbum"
            :key="`out-${outgoingAlbum.id}-${transitionSeq}`"
            class="kinetic-photo is-outgoing sdr-limit"
            :class="slideDirection > 0 ? 'dir-next' : 'dir-prev'"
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
          :key="`kinetic-cap-${activeAlbum.id}-${transitionSeq}`"
          class="kinetic-caption"
          :class="{ 'is-switched': transitionSeq > 0 }"
          aria-hidden="true"
        >
          <div class="kinetic-title">{{ formatLocation(activeAlbum) }}</div>
          <div class="kinetic-meta">{{ formatDate(activeAlbum) }}</div>
        </div>

        <!-- Compositor-only mechanical shutter blades; unmounted once intro finishes -->
        <template v-if="homeIntroStage !== 'done'">
          <div class="shutter-blade shutter-blade--top" aria-hidden="true" />
          <div class="shutter-blade shutter-blade--bottom" aria-hidden="true" />
        </template>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import dayjs from 'dayjs';

import { AlbumMeta } from '@/typings';
import { useAlbumStore } from '@/store/album';
import { useAppStore } from '@/store';
import { getSdrPosterUrl } from '@/utils/hdr';

const MANUAL_WIPE_MS = 560;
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
const activeWipeClass = ref<'' | 'is-wiping-next' | 'is-wiping-prev'>('');

let outgoingTimer: ReturnType<typeof setTimeout> | null = null;
let autoplayTimer: ReturnType<typeof setTimeout> | null = null;

const activeAlbum = computed(
  () => targetAlbums.value[activeIndex.value] ?? targetAlbums.value[0] ?? null
);

const outgoingAlbum = computed(() =>
  outgoingIndex.value !== null
    ? targetAlbums.value[outgoingIndex.value] ?? null
    : null
);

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

const scheduleAutoplay = () => {
  clearAutoplayTimer();
  if (
    prefersReducedMotion() ||
    isAnyModalOpen.value ||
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

watch(
  [homeIntroStage, isAnyModalOpen, () => targetAlbums.value.length],
  ([stage, open, len]) => {
    if (len > 0 && activeIndex.value >= len) {
      activeIndex.value = 0;
      outgoingIndex.value = null;
    }
    if (stage === 'done' && !open) {
      scheduleAutoplay();
    } else {
      clearAutoplayTimer();
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  clearOutgoingTimer();
  clearAutoplayTimer();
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
  if (homeIntroStage.value !== 'done') {
    appStore.completeIntroEntrance();
  }

  clearOutgoingTimer();
  outgoingIndex.value = activeIndex.value;
  slideDirection.value = delta;
  activeWipeClass.value = delta > 0 ? 'is-wiping-next' : 'is-wiping-prev';
  activeIndex.value = (activeIndex.value + delta + total) % total;
  transitionSeq.value += 1;

  outgoingTimer = setTimeout(() => {
    outgoingIndex.value = null;
    activeWipeClass.value = '';
    outgoingTimer = null;
  }, MANUAL_WIPE_MS + 40);

  scheduleAutoplay();
};

// Axis-locked horizontal swipe on cover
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
  background: #171614;
  cursor: pointer;
  touch-action: pan-y;
}

.kinetic-photo-layer {
  position: absolute;
  inset: 0;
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
    animation: photo-outgoing-next 560ms @glide-ease both;
  }

  &.is-outgoing.dir-prev {
    animation: photo-outgoing-prev 560ms @glide-ease both;
  }

  &.is-wiping-next {
    animation: photo-wipe-next 560ms @glide-ease both;
  }

  &.is-wiping-prev {
    animation: photo-wipe-prev 560ms @glide-ease both;
  }

  &.is-hero-hidden {
    opacity: 0;
  }
}

@keyframes photo-wipe-next {
  from {
    clip-path: inset(0 0 0 100%);
    transform: translate3d(14px, 0, 0) scale(1.045);
  }
  to {
    clip-path: inset(0 0 0 0);
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes photo-wipe-prev {
  from {
    clip-path: inset(0 100% 0 0);
    transform: translate3d(-14px, 0, 0) scale(1.045);
  }
  to {
    clip-path: inset(0 0 0 0);
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes photo-outgoing-next {
  from {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
  to {
    opacity: 0.72;
    transform: translate3d(-14px, 0, 0);
  }
}

@keyframes photo-outgoing-prev {
  from {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
  to {
    opacity: 0.72;
    transform: translate3d(14px, 0, 0);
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
    animation: kinetic-caption-rise 320ms @glide-ease both;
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

/* =========================================================
 * Camera Shutter Split Entrance (100% GPU compositor-only)
 * ========================================================= */
.shutter-blade {
  position: absolute;
  left: 0;
  right: 0;
  height: 50.5%;
  z-index: 5;
  background: #171614;
  pointer-events: none;
  will-change: transform;
}

.shutter-blade--top {
  top: 0;
  border-bottom: 1px solid rgba(247, 245, 240, 0.14);
}

.shutter-blade--bottom {
  bottom: 0;
  border-top: 1px solid rgba(247, 245, 240, 0.14);
}

.kinetic-banner[data-intro-stage='loading'] {
  .kinetic-masthead,
  .kinetic-caption {
    opacity: 0;
  }
}

.kinetic-banner[data-intro-stage='entering'] {
  .shutter-blade--top {
    animation: shutter-open-top 440ms @glide-ease both;
  }

  .shutter-blade--bottom {
    animation: shutter-open-bottom 440ms @glide-ease both;
  }

  .kinetic-photo.is-active {
    animation: shutter-photo-settle 560ms @glide-ease both;
  }

  .kinetic-masthead {
    animation: kinetic-masthead-in 300ms var(--ease-out) 140ms both;
  }

  .kinetic-caption {
    animation: kinetic-caption-rise 360ms @glide-ease 180ms both;
  }
}

@keyframes shutter-open-top {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(0, -102%, 0);
  }
}

@keyframes shutter-open-bottom {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(0, 102%, 0);
  }
}

@keyframes shutter-photo-settle {
  from {
    transform: scale(1.055);
  }
  to {
    transform: scale(1);
  }
}

@keyframes kinetic-caption-rise {
  from {
    opacity: 0;
    transform: translate3d(0, 10px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes kinetic-masthead-in {
  from {
    opacity: 0;
    transform: translate3d(0, -6px, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .shutter-blade {
    display: none;
  }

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
