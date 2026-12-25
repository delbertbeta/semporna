<template>
  <section
    v-if="targetAlbums.length && activeAlbum"
    class="full-screen-banner mobile-banner"
    :class="`mobile-banner--${variant}`"
    :data-intro-stage="introStage"
    aria-roledescription="carousel"
    aria-label="精选相册"
  >
    <!-- Variant A: Vertical Accordion Curtain -->
    <template v-if="variant === 'accordion'">
      <div ref="accordionTrackRef" class="m-accordion-track">
        <div
          v-for="(album, idx) in targetAlbums"
          :key="album.id"
          class="m-accordion-panel"
          :class="{
            'is-open': idx === activeIndex,
            'is-slim': idx !== activeIndex,
          }"
          :style="getPanelIntroStyle(idx)"
          role="button"
          tabindex="0"
          :aria-expanded="idx === activeIndex"
          :aria-label="
            idx === activeIndex
              ? `打开 ${formatLocation(album)}`
              : `展开 ${formatLocation(album)}`
          "
          @click="handleAccordionClick(album, idx, $event)"
        >
          <img
            class="m-accordion-photo sdr-limit"
            :class="{
              'is-hero-hidden':
                idx === activeIndex && hiddenSourceKey === `banner:${album.id}`,
            }"
            :style="accordionPhotoStyle"
            :data-album-banner-id="album.id"
            :src="getBannerPosterSrc(album)"
            :alt="formatLocation(album)"
          />

          <!-- Collapsed slim strip overlay -->
          <div class="m-slim-scrim" aria-hidden="true" />
          <div class="m-slim-row" aria-hidden="true">
            <span class="m-slim-index">{{ formatIndex(idx) }}</span>
            <span class="m-slim-title">{{ formatLocation(album) }}</span>
            <span class="m-slim-date">{{ formatDate(album) }}</span>
          </div>

          <!-- Open panel bottom caption -->
          <div class="m-open-scrim" aria-hidden="true" />
          <div class="m-open-caption" aria-hidden="true">
            <div class="m-open-title">{{ formatLocation(album) }}</div>
            <div class="m-open-meta">{{ formatDate(album) }}</div>
          </div>
        </div>
      </div>

      <div
        v-if="targetAlbums.length > 1"
        class="accordion-dots"
        role="tablist"
        aria-label="切换精选"
      >
        <button
          v-for="(album, idx) in targetAlbums"
          :key="album.id"
          type="button"
          role="tab"
          class="dot-btn"
          :class="{ active: idx === activeIndex }"
          :aria-selected="idx === activeIndex"
          :aria-label="formatLocation(album)"
          @click="selectSlide(idx)"
        >
          <span class="dot-track">
            <span
              v-if="idx === activeIndex"
              :key="progressKey"
              class="dot-fill"
              :class="{ paused: isAutoplayPaused }"
              @animationend="handleAutoplayAdvance"
            />
          </span>
        </button>
      </div>
    </template>

    <!-- Variant B: Cotton-Paper Loupe Stage + 35mm Contact Strip -->
    <template v-else>
      <div
        class="loupe-stage"
        :class="{ 'is-scrubbing': isScrubbing }"
        role="button"
        tabindex="0"
        :aria-label="`打开 ${formatLocation(activeAlbum)}`"
        @pointerdown="handleStagePointerDown"
        @pointerup="handleStagePointerUp"
        @pointercancel="resetStagePointer"
        @click="handleLoupeStageClick"
      >
        <img
          v-for="(album, idx) in targetAlbums"
          :key="album.id"
          class="loupe-photo sdr-limit"
          :class="{
            'is-active': idx === activeIndex,
            'is-hero-hidden':
              idx === activeIndex && hiddenSourceKey === `banner:${album.id}`,
          }"
          :data-album-banner-id="album.id"
          :src="getBannerPosterSrc(album)"
          :alt="formatLocation(album)"
        />

        <!-- Minimal darkroom viewfinder hairlines -->
        <div class="loupe-reticle" aria-hidden="true">
          <span class="reticle-corner reticle-corner--tl" />
          <span class="reticle-corner reticle-corner--tr" />
          <span class="reticle-corner reticle-corner--bl" />
          <span class="reticle-corner reticle-corner--br" />
        </div>

        <div class="loupe-scrim" aria-hidden="true" />

        <div class="loupe-caption" aria-hidden="true">
          <div class="loupe-caption-left">
            <div class="loupe-title">{{ formatLocation(activeAlbum) }}</div>
            <div class="loupe-meta">{{ formatDate(activeAlbum) }}</div>
          </div>
          <div class="loupe-counter">
            {{ formatIndex(activeIndex) }} / {{ formatIndex(targetAlbums.length - 1) }}
          </div>
        </div>
      </div>

      <div v-if="targetAlbums.length > 1" class="loupe-strip-tray">
        <div
          ref="stripGridRef"
          class="loupe-strip-grid"
          :style="{
            '--frame-count': targetAlbums.length,
            '--active-idx': activeIndex,
          }"
          role="tablist"
          aria-label="擦滑切换胶片帧"
          @pointerdown="handleStripPointerDown"
          @pointermove="handleStripPointerMove"
          @pointerup="handleStripPointerEnd"
          @pointercancel="handleStripPointerEnd"
        >
          <button
            v-for="(album, idx) in targetAlbums"
            :key="album.id"
            type="button"
            role="tab"
            class="strip-frame"
            :class="{ 'is-active': idx === activeIndex }"
            :aria-selected="idx === activeIndex"
            :aria-label="formatLocation(album)"
            @click="selectSlide(idx)"
          >
            <img
              class="strip-thumb sdr-limit"
              :src="getThumbPosterSrc(album)"
              alt=""
              draggable="false"
            />
            <span class="strip-frame-num" aria-hidden="true">
              {{ formatIndex(idx) }}
            </span>
          </button>

          <div class="loupe-ring" aria-hidden="true">
            <span class="loupe-ring-progress">
              <span
                :key="progressKey"
                class="loupe-ring-fill"
                :class="{ paused: isAutoplayPaused }"
                @animationend="handleAutoplayAdvance"
              />
            </span>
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
import { getBannerPanelIntroDelayMs } from '@/utils/intro-animation';
import {
  DEFAULT_MOBILE_BANNER_VARIANT,
  MobileBannerVariant,
  resolveScrubFrameIndex,
} from '@/utils/mobile-banner';

const SLIM_HEIGHT = 38;
const TRACK_GAP = 8;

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
const progressKey = ref(0);
const isScrubbing = ref(false);

const activeAlbum = computed(
  () => targetAlbums.value[activeIndex.value] ?? targetAlbums.value[0] ?? null
);

const isAutoplayPaused = computed(
  () =>
    isScrubbing.value ||
    isAnyModalOpen.value ||
    introStage.value !== 'done' ||
    targetAlbums.value.length <= 1
);

// Vertical accordion measurement for curtain reveal (zero image zoom)
const accordionTrackRef = ref<HTMLDivElement | null>(null);
const trackWidth = ref(0);
const trackHeight = ref(0);
let resizeObserver: ResizeObserver | null = null;

const openPanelHeight = computed(() => {
  const count = targetAlbums.value.length;
  if (!trackHeight.value || count === 0) {
    return 0;
  }
  const collapsedTotal = Math.max(0, count - 1) * (SLIM_HEIGHT + TRACK_GAP);
  return Math.max(220, Math.round(trackHeight.value - collapsedTotal));
});

const accordionPhotoStyle = computed(() => {
  if (!trackWidth.value || !openPanelHeight.value) {
    return undefined;
  }
  return {
    width: `${trackWidth.value}px`,
    height: `${openPanelHeight.value}px`,
  };
});

const syncTrackSize = () => {
  if (accordionTrackRef.value) {
    trackWidth.value = accordionTrackRef.value.clientWidth;
    trackHeight.value = accordionTrackRef.value.clientHeight;
  }
};

watch(accordionTrackRef, (el) => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (!el) {
    return;
  }
  syncTrackSize();
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(syncTrackSize);
    resizeObserver.observe(el);
  }
});

onMounted(() => {
  syncTrackSize();
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
});

watch(
  () => targetAlbums.value.length,
  (len) => {
    if (len > 0 && activeIndex.value >= len) {
      activeIndex.value = 0;
    }
  }
);

watch(
  () => props.variant,
  () => {
    activeIndex.value = 0;
    progressKey.value += 1;
    isScrubbing.value = false;
  }
);

const getBannerPosterSrc = (album: AlbumMeta) =>
  getSdrPosterUrl(album.poster, { preferHighResWithCssLimit: true });

const getThumbPosterSrc = (album: AlbumMeta) => getSdrPosterUrl(album.poster);

const formatLocation = (album: AlbumMeta) =>
  [album.mainArea, album.subArea].filter(Boolean).join(' · ');

const formatDate = (album: AlbumMeta) => dayjs(album.date).format('YYYY.MM');

const formatIndex = (idx: number) => String(idx + 1).padStart(2, '0');

const getPanelIntroStyle = (idx: number) =>
  introStage.value !== 'done'
    ? { '--panel-intro-delay': `${getBannerPanelIntroDelayMs(idx)}ms` }
    : undefined;

const selectSlide = (idx: number) => {
  if (introStage.value !== 'done') {
    appStore.completeIntroEntrance();
  }
  if (idx === activeIndex.value) {
    return;
  }
  activeIndex.value = idx;
  progressKey.value += 1;
};

const stepSlide = (delta: number) => {
  const total = targetAlbums.value.length;
  if (total <= 1) {
    return;
  }
  selectSlide((activeIndex.value + delta + total) % total);
};

const handleAutoplayAdvance = () => {
  if (isAutoplayPaused.value) {
    return;
  }
  stepSlide(1);
};

const handleAccordionClick = (album: AlbumMeta, idx: number, event: Event) => {
  if (idx !== activeIndex.value) {
    selectSlide(idx);
    return;
  }
  const panel = event.currentTarget as HTMLElement | null;
  const img = panel?.querySelector('img') as HTMLImageElement | null;
  void appStore.openAlbumModal(album, {
    el: img,
    sourceKind: 'banner',
  });
};

// Loupe contact-strip thumb scrubbing
const stripGridRef = ref<HTMLDivElement | null>(null);
let activeScrubPointerId: number | null = null;

const updateIndexFromClientX = (clientX: number) => {
  if (!stripGridRef.value) {
    return;
  }
  const rect = stripGridRef.value.getBoundingClientRect();
  const nextIdx = resolveScrubFrameIndex(
    clientX,
    rect.left,
    rect.width,
    targetAlbums.value.length
  );
  selectSlide(nextIdx);
};

const handleStripPointerDown = (event: PointerEvent) => {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return;
  }
  activeScrubPointerId = event.pointerId;
  isScrubbing.value = true;
  if (introStage.value !== 'done') {
    appStore.completeIntroEntrance();
  }
  updateIndexFromClientX(event.clientX);
  try {
    stripGridRef.value?.setPointerCapture(event.pointerId);
  } catch {
    // Ignore pointer capture errors on synthetic events
  }
};

const handleStripPointerMove = (event: PointerEvent) => {
  if (!isScrubbing.value || event.pointerId !== activeScrubPointerId) {
    return;
  }
  updateIndexFromClientX(event.clientX);
};

const handleStripPointerEnd = (event: PointerEvent) => {
  if (event.pointerId !== activeScrubPointerId) {
    return;
  }
  activeScrubPointerId = null;
  isScrubbing.value = false;
};

// Loupe main stage swipe-to-step + tap-to-open
let stagePointerId: number | null = null;
let stageStartX = 0;
let stageStartY = 0;
let suppressNextStageClick = false;

const resetStagePointer = () => {
  stagePointerId = null;
};

const handleStagePointerDown = (event: PointerEvent) => {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return;
  }
  stagePointerId = event.pointerId;
  stageStartX = event.clientX;
  stageStartY = event.clientY;
  suppressNextStageClick = false;
};

const handleStagePointerUp = (event: PointerEvent) => {
  if (stagePointerId !== event.pointerId) {
    return;
  }
  const dx = event.clientX - stageStartX;
  const dy = event.clientY - stageStartY;
  stagePointerId = null;

  if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy) * 1.25) {
    suppressNextStageClick = true;
    stepSlide(dx < 0 ? 1 : -1);
  }
};

const handleLoupeStageClick = (event: Event) => {
  if (suppressNextStageClick) {
    suppressNextStageClick = false;
    return;
  }
  if (!activeAlbum.value) {
    return;
  }
  const stage = event.currentTarget as HTMLElement | null;
  const img = stage?.querySelector('img.is-active') as HTMLImageElement | null;
  void appStore.openAlbumModal(activeAlbum.value, {
    el: img,
    sourceKind: 'banner',
  });
};
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

@glide-ease: cubic-bezier(0.22, 1, 0.36, 1);

.mobile-banner {
  position: relative;
  width: 100%;
  box-sizing: border-box;
  padding: 2px 16px 6px;
}

/* =========================================================
 * Variant A: Vertical Accordion Curtain
 * ========================================================= */
.m-accordion-track {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: clamp(410px, 60svh, 520px);
  width: 100%;
}

.m-accordion-panel {
  position: relative;
  width: 100%;
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
  background: #23201b;
  flex: 0 0 38px;
  min-height: 38px;
  transition: flex-grow 480ms @glide-ease;

  &.is-slim {
    flex-grow: 0;
  }

  &.is-open {
    flex-grow: 1;
  }
}

.m-accordion-photo {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 100%;
  max-width: none;
  display: block;
  object-fit: cover;
  filter: brightness(0.56) saturate(0.42);
  transition:
    filter 420ms @glide-ease,
    opacity 180ms ease;

  &.is-hero-hidden {
    opacity: 0;
  }
}

.m-accordion-panel.is-open .m-accordion-photo {
  filter: brightness(1) saturate(1);
}

.m-slim-scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    90deg,
    rgba(20, 18, 15, 0.62) 0%,
    rgba(20, 18, 15, 0.36) 60%,
    rgba(20, 18, 15, 0.56) 100%
  );
  opacity: 1;
  transition: opacity 280ms @glide-ease;
}

.m-accordion-panel.is-open .m-slim-scrim {
  opacity: 0;
}

.m-slim-row {
  position: absolute;
  inset: 0;
  padding: 0 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  pointer-events: none;
  opacity: 1;
  transition: opacity 180ms ease;
}

.m-accordion-panel.is-open .m-slim-row {
  opacity: 0;
}

.m-slim-index {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.06em;
  color: rgba(255, 255, 255, 0.54);
}

.m-slim-title {
  min-width: 0;
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: rgba(255, 255, 255, 0.92);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
}

.m-slim-date {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.68);
}

.m-open-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 116px;
  pointer-events: none;
  background: linear-gradient(
    to top,
    rgba(18, 16, 14, 0.64) 0%,
    rgba(18, 16, 14, 0.22) 56%,
    rgba(18, 16, 14, 0) 100%
  );
  opacity: 0;
  transition: opacity 300ms @glide-ease;
}

.m-open-caption {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 14px;
  pointer-events: none;
  opacity: 0;
  transform: translateY(6px);
  transition:
    opacity 240ms @glide-ease,
    transform 280ms @glide-ease;
}

.m-accordion-panel.is-open {
  .m-open-scrim {
    opacity: 1;
    transition-delay: 80ms;
  }

  .m-open-caption {
    opacity: 1;
    transform: translateY(0);
    transition-delay: 130ms;
  }
}

.m-open-title {
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
  color: #ffffff;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.m-open-meta {
  margin-top: 3px;
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.84);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.24);
}

.accordion-dots {
  margin-top: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.dot-btn {
  padding: 6px 3px;
  border: 0;
  background: transparent;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
}

.dot-track {
  position: relative;
  display: block;
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: rgba(68, 58, 46, 0.2);
  overflow: hidden;
  transition:
    width 320ms @glide-ease,
    background-color 220ms ease;
}

.dot-btn.active .dot-track {
  width: 28px;
  background: rgba(68, 58, 46, 0.14);
}

.dot-fill {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  background: @ui-color-secondary;
  transform-origin: left center;
  animation: mobile-banner-progress 8s linear forwards;

  &.paused {
    animation-play-state: paused;
  }
}

/* =========================================================
 * Variant B: Cotton-Paper Loupe Stage + 35mm Contact Strip
 * ========================================================= */
.loupe-stage {
  position: relative;
  width: 100%;
  height: clamp(320px, 49svh, 430px);
  border-radius: 16px;
  overflow: hidden;
  background: #201e1a;
  cursor: pointer;
  touch-action: pan-y;
}

.loupe-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  opacity: 0;
  transform: scale(1.035);
  filter: blur(4px) brightness(0.84);
  pointer-events: none;
  transition:
    opacity 360ms @glide-ease,
    transform 420ms @glide-ease,
    filter 380ms @glide-ease;

  &.is-active {
    opacity: 1;
    transform: scale(1);
    filter: blur(0) brightness(1);
    z-index: 1;
  }

  &.is-hero-hidden {
    opacity: 0;
  }
}

.loupe-stage.is-scrubbing .loupe-photo {
  transform: scale(1.015);
  filter: blur(1.5px) brightness(0.92);
  transition:
    opacity 130ms var(--ease-out),
    transform 150ms var(--ease-out),
    filter 140ms var(--ease-out);

  &.is-active {
    transform: scale(1);
    filter: blur(0) brightness(1);
  }
}

.loupe-reticle {
  position: absolute;
  inset: 12px;
  z-index: 2;
  pointer-events: none;
}

.reticle-corner {
  position: absolute;
  width: 10px;
  height: 10px;
  border-color: rgba(255, 255, 255, 0.28);
  border-style: solid;
  border-width: 0;
}

.reticle-corner--tl {
  top: 0;
  left: 0;
  border-top-width: 1px;
  border-left-width: 1px;
}

.reticle-corner--tr {
  top: 0;
  right: 0;
  border-top-width: 1px;
  border-right-width: 1px;
}

.reticle-corner--bl {
  bottom: 0;
  left: 0;
  border-bottom-width: 1px;
  border-left-width: 1px;
}

.reticle-corner--br {
  bottom: 0;
  right: 0;
  border-bottom-width: 1px;
  border-right-width: 1px;
}

.loupe-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 124px;
  z-index: 2;
  pointer-events: none;
  background: linear-gradient(
    to top,
    rgba(16, 15, 13, 0.66) 0%,
    rgba(16, 15, 13, 0.22) 56%,
    rgba(16, 15, 13, 0) 100%
  );
}

.loupe-caption {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 14px;
  z-index: 3;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  pointer-events: none;
}

.loupe-caption-left {
  min-width: 0;
}

.loupe-title {
  font-size: 18px;
  font-weight: 600;
  line-height: 1.28;
  color: #ffffff;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.loupe-meta {
  margin-top: 3px;
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.82);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
}

.loupe-counter {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.72);
  padding-bottom: 2px;
}

.loupe-strip-tray {
  margin-top: 10px;
  padding: 6px;
  border-radius: 12px;
  background: rgba(68, 58, 46, 0.055);
  border: 1px solid rgba(68, 58, 46, 0.075);
}

.loupe-strip-grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--frame-count, 5), minmax(0, 1fr));
  gap: 6px;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
}

.strip-frame {
  position: relative;
  height: 52px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  overflow: hidden;
  background: #23201b;
  cursor: pointer;
}

.strip-thumb {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  filter: brightness(0.72) saturate(0.5);
  transition:
    filter 240ms var(--ease-out),
    transform 240ms var(--ease-out);
}

.strip-frame.is-active .strip-thumb {
  filter: brightness(1) saturate(1);
}

.strip-frame-num {
  position: absolute;
  top: 4px;
  left: 5px;
  font-size: 9.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
  color: rgba(255, 255, 255, 0.72);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.55);
  pointer-events: none;
}

.strip-frame.is-active .strip-frame-num {
  color: #ffffff;
}

.loupe-ring {
  position: absolute;
  top: 0;
  left: 0;
  height: 52px;
  width: calc(
    (100% - (var(--frame-count, 5) - 1) * 6px) / var(--frame-count, 5)
  );
  border-radius: 7px;
  box-sizing: border-box;
  border: 2px solid @ui-color-primary;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.72) inset;
  pointer-events: none;
  z-index: 2;
  transform: translateX(
    calc(var(--active-idx, 0) * 100% + var(--active-idx, 0) * 6px)
  );
  transition: transform 240ms var(--ease-out);
}

.loupe-ring-progress {
  position: absolute;
  left: 4px;
  right: 4px;
  bottom: 3px;
  height: 2px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.3);
  overflow: hidden;
}

.loupe-ring-fill {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.94);
  transform-origin: left center;
  animation: mobile-banner-progress 8s linear forwards;

  &.paused {
    animation-play-state: paused;
  }
}

@keyframes mobile-banner-progress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

/* =========================================================
 * Darkroom Aperture Entrance
 * ========================================================= */
.mobile-banner[data-intro-stage='loading'] {
  .m-accordion-panel,
  .accordion-dots,
  .loupe-stage,
  .loupe-strip-tray {
    opacity: 0;
  }
}

.mobile-banner--accordion[data-intro-stage='entering'] {
  .m-accordion-panel {
    animation: m-accordion-panel-expose 720ms @glide-ease
      var(--panel-intro-delay, 0ms) both;
  }

  .m-accordion-panel.is-open .m-accordion-photo {
    animation: m-accordion-photo-expose 820ms @glide-ease 0ms both;
  }

  .accordion-dots {
    animation: mobile-hero-fade 300ms var(--ease-out) 340ms both;
  }
}

.mobile-banner--loupe[data-intro-stage='entering'] {
  .loupe-stage {
    animation: m-loupe-stage-expose 760ms @glide-ease both;
  }

  .loupe-photo.is-active {
    animation: m-loupe-photo-expose 840ms @glide-ease both;
  }

  .loupe-strip-tray {
    animation: m-loupe-strip-rise 460ms var(--ease-out) 200ms both;
  }
}

@keyframes m-accordion-panel-expose {
  from {
    opacity: 0;
    clip-path: inset(0 6% 0 6% round 14px);
  }
  to {
    opacity: 1;
    clip-path: inset(0 0 0 0 round 14px);
  }
}

@keyframes m-accordion-photo-expose {
  from {
    transform: translate(-50%, -50%) scale(1.08);
    filter: blur(8px) brightness(0.7) saturate(0.45);
  }
  to {
    transform: translate(-50%, -50%) scale(1);
    filter: blur(0) brightness(1) saturate(1);
  }
}

@keyframes m-loupe-stage-expose {
  from {
    opacity: 0;
    clip-path: inset(8% 0 8% 0 round 16px);
  }
  to {
    opacity: 1;
    clip-path: inset(0 0 0 0 round 16px);
  }
}

@keyframes m-loupe-photo-expose {
  from {
    opacity: 0;
    transform: scale(1.08);
    filter: blur(8px) brightness(0.68) saturate(0.45);
  }
  to {
    opacity: 1;
    transform: scale(1);
    filter: blur(0) brightness(1) saturate(1);
  }
}

@keyframes m-loupe-strip-rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes mobile-hero-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mobile-banner {
    .m-accordion-panel,
    .m-accordion-photo,
    .accordion-dots,
    .loupe-stage,
    .loupe-photo,
    .loupe-strip-tray {
      opacity: 1 !important;
      animation: none !important;
    }

    .loupe-photo {
      filter: none;
      transform: none;
      transition: opacity 160ms ease;
    }

    .dot-fill,
    .loupe-ring-fill {
      animation: none;
    }
  }
}
</style>
