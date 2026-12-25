<template>
  <section
    v-if="targetAlbums.length && activeAlbum"
    class="full-screen-banner editorial-banner"
    :class="`editorial-banner--${variant}`"
    :data-intro-stage="introStage"
    aria-roledescription="carousel"
    aria-label="精选相册"
  >
    <!-- =====================================================
         Variant A: Cereal Asymmetric Bleed Cover
         ===================================================== -->
    <template v-if="variant === 'cereal'">
      <header class="paper-masthead">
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
          @click="stepSlide(1)"
        >
          {{ formatIndex(activeIndex) }} / {{ formatIndex(targetAlbums.length - 1) }}
        </button>
      </header>

      <div class="cereal-stage">
        <div class="cereal-gutter-date" aria-hidden="true">
          {{ formatVerticalDate(activeAlbum) }}
        </div>

        <div
          class="cereal-frame"
          role="button"
          tabindex="0"
          :aria-label="`打开 ${formatLocation(activeAlbum)}`"
          @pointerdown="handleSwipePointerDown"
          @pointerup="handleSwipePointerUp"
          @pointercancel="resetSwipePointer"
          @click="handleMainPrintClick"
        >
          <div class="editorial-parallax-layer" :style="subtleParallaxStyle">
            <img
              v-if="outgoingAlbum"
              :key="`out-${outgoingAlbum.id}-${transitionSeq}`"
              class="editorial-photo is-outgoing sdr-limit"
              :class="slideDirection > 0 ? 'dir-next' : 'dir-prev'"
              :src="getBannerPosterSrc(outgoingAlbum)"
              alt=""
            />
            <img
              :key="`in-${activeAlbum.id}-${transitionSeq}`"
              class="editorial-photo is-active sdr-limit"
              :class="[
                transitionSeq > 0
                  ? slideDirection > 0
                    ? 'is-wiping-next'
                    : 'is-wiping-prev'
                  : '',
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
        </div>

        <div
          :key="`cereal-title-${activeAlbum.id}-${transitionSeq}`"
          class="cereal-notch"
          :class="{ 'is-switched': transitionSeq > 0 }"
          @click="handleMainPrintClick"
        >
          <div class="cereal-title">{{ formatLocation(activeAlbum) }}</div>
          <div class="cereal-meta">{{ formatDate(activeAlbum) }}</div>
        </div>
      </div>

      <div v-if="targetAlbums.length > 1" class="cereal-footer">
        <div class="hairline-track">
          <span
            :key="progressKey"
            class="hairline-fill"
            :class="{ paused: isAutoplayPaused }"
            @animationend="handleAutoplayAdvance"
          />
        </div>
        <button
          type="button"
          class="editorial-next-btn"
          @click="stepSlide(1)"
        >
          NEXT →
        </button>
      </div>
    </template>

    <!-- =====================================================
         Variant B: Asymmetric Magazine Diptych Spread
         ===================================================== -->
    <template v-else-if="variant === 'diptych'">
      <header class="paper-masthead">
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
          @click="stepSlide(1)"
        >
          {{ formatIndex(activeIndex) }} / {{ formatIndex(targetAlbums.length - 1) }}
        </button>
      </header>

      <div class="diptych-canvas">
        <div
          class="diptych-main"
          role="button"
          tabindex="0"
          :aria-label="`打开 ${formatLocation(activeAlbum)}`"
          @pointerdown="handleSwipePointerDown"
          @pointerup="handleSwipePointerUp"
          @pointercancel="resetSwipePointer"
          @click="handleMainPrintClick"
        >
          <div class="editorial-parallax-layer" :style="subtleParallaxStyle">
            <img
              v-if="outgoingAlbum"
              :key="`out-${outgoingAlbum.id}-${transitionSeq}`"
              class="editorial-photo is-outgoing sdr-limit"
              :class="slideDirection > 0 ? 'dir-next' : 'dir-prev'"
              :src="getBannerPosterSrc(outgoingAlbum)"
              alt=""
            />
            <img
              :key="`in-${activeAlbum.id}-${transitionSeq}`"
              class="editorial-photo is-active sdr-limit"
              :class="[
                transitionSeq > 0
                  ? slideDirection > 0
                    ? 'is-wiping-next'
                    : 'is-wiping-prev'
                  : '',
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
        </div>

        <button
          v-if="nextAlbum"
          type="button"
          class="diptych-inset"
          :aria-label="`切换至 ${formatLocation(nextAlbum)}`"
          @click="stepSlide(1)"
        >
          <img
            :key="`inset-${nextAlbum.id}`"
            class="diptych-inset-photo sdr-limit"
            :src="getThumbPosterSrc(nextAlbum)"
            :alt="formatLocation(nextAlbum)"
          />
          <span class="diptych-inset-index" aria-hidden="true">
            {{ formatIndex(nextIndex) }}
          </span>
        </button>

        <div
          :key="`diptych-col-${activeAlbum.id}-${transitionSeq}`"
          class="diptych-colophon"
          :class="{ 'is-switched': transitionSeq > 0 }"
          @click="handleMainPrintClick"
        >
          <div class="diptych-title">{{ formatLocation(activeAlbum) }}</div>
          <div class="diptych-meta">{{ formatDate(activeAlbum) }}</div>
          <div v-if="targetAlbums.length > 1" class="diptych-hairline">
            <span
              :key="progressKey"
              class="hairline-fill"
              :class="{ paused: isAutoplayPaused }"
              @animationend="handleAutoplayAdvance"
            />
          </div>
        </div>
      </div>
    </template>

    <!-- =====================================================
         Variant C: Full-Bleed Kinetic Cover (Scroll-to-Paper)
         ===================================================== -->
    <template v-else>
      <div class="kinetic-wrapper">
        <div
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
          <div class="editorial-parallax-layer" :style="kineticPhotoStyle">
            <img
              v-if="outgoingAlbum"
              :key="`out-${outgoingAlbum.id}-${transitionSeq}`"
              class="editorial-photo is-outgoing sdr-limit"
              :class="slideDirection > 0 ? 'dir-next' : 'dir-prev'"
              :src="getBannerPosterSrc(outgoingAlbum)"
              alt=""
            />
            <img
              :key="`in-${activeAlbum.id}-${transitionSeq}`"
              class="editorial-photo is-active sdr-limit"
              :class="[
                transitionSeq > 0
                  ? slideDirection > 0
                    ? 'is-wiping-next'
                    : 'is-wiping-prev'
                  : '',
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
                class="masthead-logo is-light"
                src="../assets/img/logo.png"
                alt="Delbert & Shyrii"
              />
              <span class="masthead-name is-light">DELBERT &amp; SHYRII</span>
            </div>
            <button
              v-if="targetAlbums.length > 1"
              type="button"
              class="masthead-issue is-light"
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

          <div v-if="targetAlbums.length > 1" class="kinetic-hairline">
            <span
              :key="progressKey"
              class="hairline-fill is-light"
              :class="{ paused: isAutoplayPaused }"
              @animationend="handleAutoplayAdvance"
            />
          </div>
        </div>
      </div>
    </template>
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
  DEFAULT_MOBILE_BANNER_VARIANT,
  MobileBannerVariant,
  computeScrollProgress,
} from '@/utils/mobile-banner';

const WIPE_DURATION_MS = 700;

const props = withDefaults(
  defineProps<{
    variant?: MobileBannerVariant;
  }>(),
  {
    variant: DEFAULT_MOBILE_BANNER_VARIANT,
  }
);

const albumStore = useAlbumStore();
const appStore = useAppStore();
const { albums } = storeToRefs(albumStore);
const { isAnyModalOpen, hiddenSourceKey, introStage } = storeToRefs(appStore);

const targetAlbums = computed(() => albums.value.slice(0, 5));
const activeIndex = ref(0);
const outgoingIndex = ref<number | null>(null);
const slideDirection = ref<1 | -1>(1);
const transitionSeq = ref(0);
const progressKey = ref(0);
let outgoingTimer: ReturnType<typeof setTimeout> | null = null;

const activeAlbum = computed(
  () => targetAlbums.value[activeIndex.value] ?? targetAlbums.value[0] ?? null
);

const outgoingAlbum = computed(() =>
  outgoingIndex.value !== null
    ? targetAlbums.value[outgoingIndex.value] ?? null
    : null
);

const nextIndex = computed(() => {
  const len = targetAlbums.value.length;
  return len > 1 ? (activeIndex.value + 1) % len : 0;
});

const nextAlbum = computed(() =>
  targetAlbums.value.length > 1
    ? targetAlbums.value[nextIndex.value] ?? null
    : null
);

const isAutoplayPaused = computed(
  () =>
    isAnyModalOpen.value ||
    introStage.value !== 'done' ||
    targetAlbums.value.length <= 1
);

const clearOutgoingTimer = () => {
  if (outgoingTimer) {
    clearTimeout(outgoingTimer);
    outgoingTimer = null;
  }
};

watch(
  () => targetAlbums.value.length,
  (len) => {
    if (len > 0 && activeIndex.value >= len) {
      activeIndex.value = 0;
      outgoingIndex.value = null;
    }
  }
);

watch(
  () => props.variant,
  () => {
    clearOutgoingTimer();
    activeIndex.value = 0;
    outgoingIndex.value = null;
    transitionSeq.value = 0;
    progressKey.value += 1;
  }
);

// Scroll-linked parallax & kinetic cover contraction
const scrollProgress = ref(0);
let rafId: number | null = null;
const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  window.removeEventListener('scroll', handleWindowScroll);
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
});

const subtleParallaxStyle = computed(() => {
  const p = scrollProgress.value;
  if (p <= 0) {
    return undefined;
  }
  return {
    transform: `translate3d(0, ${(p * 20).toFixed(1)}px, 0) scale(${(
      1 +
      p * 0.03
    ).toFixed(4)})`,
  };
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

const getThumbPosterSrc = (album: AlbumMeta) => getSdrPosterUrl(album.poster);

const formatLocation = (album: AlbumMeta) =>
  [album.mainArea, album.subArea].filter(Boolean).join(' · ');

const formatDate = (album: AlbumMeta) => dayjs(album.date).format('YYYY.MM');

const formatVerticalDate = (album: AlbumMeta) =>
  dayjs(album.date).format('YYYY · MM');

const formatIndex = (idx: number) => String(idx + 1).padStart(2, '0');

const stepSlide = (delta: 1 | -1) => {
  const total = targetAlbums.value.length;
  if (total <= 1) {
    return;
  }
  if (introStage.value !== 'done') {
    appStore.completeIntroEntrance();
  }

  clearOutgoingTimer();
  outgoingIndex.value = activeIndex.value;
  slideDirection.value = delta;
  activeIndex.value = (activeIndex.value + delta + total) % total;
  transitionSeq.value += 1;
  progressKey.value += 1;

  outgoingTimer = setTimeout(() => {
    outgoingIndex.value = null;
    outgoingTimer = null;
  }, WIPE_DURATION_MS);
};

const handleAutoplayAdvance = () => {
  if (isAutoplayPaused.value) {
    return;
  }
  stepSlide(1);
};

// Axis-locked horizontal swipe on main editorial print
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
    '.editorial-banner'
  );
  const img = root?.querySelector(
    'img.editorial-photo.is-active'
  ) as HTMLImageElement | null;
  void appStore.openAlbumModal(activeAlbum.value, {
    el: img,
    sourceKind: 'banner',
  });
};
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

@glide-ease: cubic-bezier(0.22, 1, 0.36, 1);
@serif-font: 'Iowan Old Style', 'Songti SC', 'Noto Serif SC',
  'Source Han Serif SC', Georgia, serif;

.editorial-banner {
  position: relative;
  width: 100%;
  box-sizing: border-box;
}

/* =========================================================
 * Shared Editorial Masthead & Slow-Curtain Print Layer
 * ========================================================= */
.paper-masthead {
  padding: calc(env(safe-area-inset-top, 0px) + 16px) 20px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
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

  &.is-light {
    filter: drop-shadow(0 1px 4px rgba(0, 0, 0, 0.32));
  }
}

.masthead-name {
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.24em;
  color: rgba(47, 42, 36, 0.74);
  white-space: nowrap;

  &.is-light {
    color: rgba(255, 255, 255, 0.9);
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.32);
  }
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
  color: rgba(47, 42, 36, 0.52);
  transition: opacity 160ms ease;

  &:active {
    opacity: 0.45;
  }

  &.is-light {
    color: rgba(255, 255, 255, 0.8);
    text-shadow: 0 1px 6px rgba(0, 0, 0, 0.32);
  }
}

.editorial-parallax-layer {
  position: absolute;
  inset: 0;
  will-change: transform;
}

.editorial-photo {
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
    animation: photo-outgoing-next 680ms @glide-ease both;
  }

  &.is-outgoing.dir-prev {
    animation: photo-outgoing-prev 680ms @glide-ease both;
  }

  &.is-wiping-next {
    animation: photo-wipe-next 680ms @glide-ease both;
  }

  &.is-wiping-prev {
    animation: photo-wipe-prev 680ms @glide-ease both;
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

.hairline-track,
.diptych-hairline,
.kinetic-hairline {
  position: relative;
  height: 1px;
  background: rgba(47, 42, 36, 0.14);
  overflow: hidden;
}

.hairline-fill {
  display: block;
  width: 100%;
  height: 100%;
  background: @ui-color-primary;
  transform-origin: left center;
  animation: editorial-hairline-progress 8s linear forwards;

  &.is-light {
    background: rgba(255, 255, 255, 0.9);
  }

  &.paused {
    animation-play-state: paused;
  }
}

@keyframes editorial-hairline-progress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@keyframes editorial-text-rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* =========================================================
 * Variant A: Cereal Asymmetric Bleed Cover
 * ========================================================= */
.editorial-banner--cereal {
  padding-bottom: 6px;
}

.cereal-stage {
  position: relative;
  padding-left: 38px;
  padding-right: 0;
}

.cereal-gutter-date {
  position: absolute;
  top: 6px;
  left: 13px;
  writing-mode: vertical-rl;
  text-orientation: mixed;
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.24em;
  color: rgba(47, 42, 36, 0.36);
  pointer-events: none;
}

.cereal-frame {
  position: relative;
  width: 100%;
  height: clamp(410px, 60svh, 540px);
  overflow: hidden;
  background: #1e1c18;
  cursor: pointer;
  touch-action: pan-y;
}

.cereal-notch {
  position: absolute;
  left: 0;
  bottom: 24px;
  z-index: 4;
  max-width: calc(100% - 44px);
  padding: 12px 24px 12px 20px;
  background: @ui-bg-color;
  cursor: pointer;

  &.is-switched {
    animation: editorial-text-rise 420ms @glide-ease both;
  }
}

.cereal-title {
  font-family: @serif-font;
  font-size: 27px;
  font-weight: 500;
  line-height: 1.18;
  letter-spacing: 0.02em;
  color: #1f1c18;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cereal-meta {
  margin-top: 5px;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.16em;
  color: rgba(43, 78, 32, 0.72);
}

.cereal-footer {
  padding: 14px 20px 6px 38px;
  display: flex;
  align-items: center;
  gap: 14px;

  .hairline-track {
    flex: 1 1 auto;
  }
}

.editorial-next-btn {
  flex-shrink: 0;
  padding: 4px 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  font-family: inherit;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.2em;
  color: rgba(47, 42, 36, 0.56);
  transition: opacity 150ms ease;

  &:active {
    opacity: 0.45;
  }
}

/* =========================================================
 * Variant B: Asymmetric Magazine Diptych Spread
 * ========================================================= */
.editorial-banner--diptych {
  padding-bottom: 6px;
}

.diptych-canvas {
  position: relative;
}

.diptych-main {
  position: relative;
  width: 82%;
  height: clamp(360px, 53svh, 470px);
  overflow: hidden;
  background: #1e1c18;
  cursor: pointer;
  touch-action: pan-y;
}

.diptych-inset {
  position: absolute;
  right: 16px;
  top: calc(clamp(360px, 53svh, 470px) - clamp(86px, 13svh, 118px));
  z-index: 4;
  width: 35%;
  height: clamp(142px, 21svh, 188px);
  padding: 0;
  border: 4px solid @ui-bg-color;
  background: #22201c;
  overflow: hidden;
  cursor: pointer;
  box-sizing: border-box;
  transition: transform 160ms var(--ease-out);

  &:active {
    transform: scale(0.97);
  }
}

.diptych-inset-photo {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  filter: brightness(0.92) saturate(0.88);
  animation: diptych-inset-expose 460ms @glide-ease both;
}

.diptych-inset-index {
  position: absolute;
  top: 6px;
  right: 7px;
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
  pointer-events: none;
}

.diptych-colophon {
  padding: 18px 42% 10px 20px;
  min-height: 92px;
  box-sizing: border-box;
  cursor: pointer;

  &.is-switched {
    animation: editorial-text-rise 420ms @glide-ease both;
  }
}

.diptych-title {
  font-family: @serif-font;
  font-size: 24px;
  font-weight: 500;
  line-height: 1.22;
  letter-spacing: 0.02em;
  color: #1f1c18;
}

.diptych-meta {
  margin-top: 6px;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.16em;
  color: rgba(43, 78, 32, 0.72);
}

.diptych-hairline {
  width: 56px;
  margin-top: 12px;
}

@keyframes diptych-inset-expose {
  from {
    opacity: 0.4;
    transform: scale(1.06);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* =========================================================
 * Variant C: Full-Bleed Kinetic Cover (Scroll-to-Paper)
 * ========================================================= */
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

.kinetic-bottom-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 200px;
  z-index: 3;
  pointer-events: none;
  background: linear-gradient(
    to top,
    rgba(15, 13, 11, 0.66) 0%,
    rgba(15, 13, 11, 0.22) 56%,
    rgba(15, 13, 11, 0) 100%
  );
}

.kinetic-caption {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 30px;
  z-index: 4;
  pointer-events: none;

  &.is-switched {
    animation: editorial-text-rise 440ms @glide-ease both;
  }
}

.kinetic-title {
  font-family: @serif-font;
  font-size: 31px;
  font-weight: 500;
  line-height: 1.16;
  letter-spacing: 0.02em;
  color: #ffffff;
  text-shadow: 0 2px 14px rgba(0, 0, 0, 0.28);
}

.kinetic-meta {
  margin-top: 7px;
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.18em;
  color: rgba(255, 255, 255, 0.8);
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.28);
}

.kinetic-hairline {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 14px;
  z-index: 4;
  background: rgba(255, 255, 255, 0.24);
}

/* =========================================================
 * Darkroom Aperture Entrance
 * ========================================================= */
.editorial-banner[data-intro-stage='loading'] {
  .paper-masthead,
  .cereal-gutter-date,
  .cereal-frame,
  .cereal-notch,
  .cereal-footer,
  .diptych-main,
  .diptych-inset,
  .diptych-colophon,
  .kinetic-frame .editorial-photo,
  .kinetic-masthead,
  .kinetic-caption,
  .kinetic-hairline {
    opacity: 0;
  }
}

.editorial-banner--cereal[data-intro-stage='entering'] {
  .paper-masthead {
    animation: editorial-fade-down 420ms var(--ease-out) 100ms both;
  }

  .cereal-frame {
    animation: editorial-aperture-reveal 780ms @glide-ease both;
  }

  .cereal-frame .editorial-photo.is-active {
    animation: editorial-darkroom-photo 860ms @glide-ease both;
  }

  .cereal-gutter-date {
    animation: editorial-fade 360ms var(--ease-out) 260ms both;
  }

  .cereal-notch {
    animation: editorial-notch-in 520ms @glide-ease 220ms both;
  }

  .cereal-footer {
    animation: editorial-fade 320ms var(--ease-out) 340ms both;
  }
}

.editorial-banner--diptych[data-intro-stage='entering'] {
  .paper-masthead {
    animation: editorial-fade-down 420ms var(--ease-out) 100ms both;
  }

  .diptych-main {
    animation: editorial-aperture-reveal 780ms @glide-ease both;
  }

  .diptych-main .editorial-photo.is-active {
    animation: editorial-darkroom-photo 860ms @glide-ease both;
  }

  .diptych-inset {
    animation: editorial-inset-enter 560ms @glide-ease 200ms both;
  }

  .diptych-colophon {
    animation: editorial-text-rise 480ms @glide-ease 260ms both;
  }
}

.editorial-banner--kinetic[data-intro-stage='entering'] {
  .kinetic-frame .editorial-photo.is-active {
    animation: editorial-darkroom-photo 860ms @glide-ease both;
  }

  .kinetic-masthead {
    animation: editorial-fade-down 420ms var(--ease-out) 140ms both;
  }

  .kinetic-caption {
    animation: editorial-text-rise 480ms @glide-ease 240ms both;
  }

  .kinetic-hairline {
    animation: editorial-fade 320ms var(--ease-out) 340ms both;
  }
}

@keyframes editorial-aperture-reveal {
  from {
    opacity: 0;
    clip-path: inset(8% 0 8% 0);
  }
  to {
    opacity: 1;
    clip-path: inset(0 0 0 0);
  }
}

@keyframes editorial-darkroom-photo {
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

@keyframes editorial-notch-in {
  from {
    opacity: 0;
    transform: translateX(-14px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes editorial-inset-enter {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes editorial-fade-down {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes editorial-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .editorial-banner {
    .paper-masthead,
    .cereal-gutter-date,
    .cereal-frame,
    .cereal-notch,
    .cereal-footer,
    .diptych-main,
    .diptych-inset,
    .diptych-colophon,
    .editorial-photo,
    .kinetic-masthead,
    .kinetic-caption,
    .kinetic-hairline {
      opacity: 1 !important;
      animation: none !important;
    }

    .hairline-fill {
      animation: none;
    }
  }
}
</style>
