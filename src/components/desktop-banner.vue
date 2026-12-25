<template>
  <section
    v-if="featuredAlbums.length && activeAlbum"
    class="desktop-banner full-screen-banner"
    :data-intro-variant="introVariant"
    :data-intro-stage="introStage"
    aria-roledescription="carousel"
    aria-label="精选相册"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
    @keydown.left.prevent="stepSlide(-1)"
    @keydown.right.prevent="stepSlide(1)"
  >
    <div ref="trackRef" class="accordion-track">
      <div
        v-for="(album, idx) in featuredAlbums"
        :key="album.id"
        class="accordion-panel"
        :class="{
          'is-open swiper-slide-active': idx === activeIndex,
          'is-slim': idx !== activeIndex,
        }"
        :style="getPanelIntroStyle(idx)"
        role="button"
        tabindex="0"
        :aria-label="
          idx === activeIndex
            ? `打开 ${formatLocation(album)}`
            : `切换至 ${formatLocation(album)}`
        "
        :aria-expanded="idx === activeIndex"
        @click="handlePanelClick(album, idx, $event)"
        @keydown.enter.prevent="handlePanelClick(album, idx, $event)"
        @keydown.space.prevent="handlePanelClick(album, idx, $event)"
      >
        <img
          class="panel-photo sdr-limit"
          :class="{
            'is-hero-hidden':
              idx === activeIndex && hiddenSourceKey === `banner:${album.id}`,
          }"
          :style="photoStyle"
          :data-album-banner-id="album.id"
          :src="getBannerPosterSrc(album)"
          :alt="formatLocation(album)"
        />

        <!-- Inactive slim overlay -->
        <div class="panel-slim-scrim" aria-hidden="true" />
        <span class="panel-slim-label" aria-hidden="true">
          {{ formatLocation(album) }}
        </span>

        <!-- Active open bottom editorial caption -->
        <div class="panel-open-scrim" aria-hidden="true" />
        <div class="panel-open-caption" aria-hidden="true">
          <div class="panel-open-title">
            {{ formatLocation(album) }}
          </div>
          <div class="panel-open-meta">
            {{ dayjs(album.date).format('YYYY.MM') }}
          </div>
        </div>
      </div>
    </div>

    <div v-if="featuredAlbums.length > 1" class="accordion-footer">
      <div class="accordion-dots" role="tablist" aria-label="切换精选">
        <button
          v-for="(album, idx) in featuredAlbums"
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

      <div class="accordion-controls">
        <button
          type="button"
          class="control-btn"
          aria-label="上一期"
          @click="stepSlide(-1)"
        >
          <ChevronLeftIcon :size="15" />
        </button>
        <button
          type="button"
          class="control-btn"
          aria-label="下一期"
          @click="stepSlide(1)"
        >
          <ChevronRightIcon :size="15" />
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import dayjs from 'dayjs';
import { ChevronLeftIcon, ChevronRightIcon } from '@animateicons/vue/lucide';
import { AlbumMeta } from '@/typings';
import { useAlbumStore } from '@/store/album';
import { useAppStore } from '@/store';
import { getSdrPosterUrl } from '@/utils/hdr';
import { getBannerPanelIntroDelayMs } from '@/utils/intro-animation';

const SLIM_WIDTH = 64;
const TRACK_GAP = 10;

const albumStore = useAlbumStore();
const appStore = useAppStore();
const { albums } = storeToRefs(albumStore);
const { isAnyModalOpen, hiddenSourceKey, introVariant, introStage } =
  storeToRefs(appStore);

const featuredAlbums = computed(() => albums.value.slice(0, 5));
const activeIndex = ref(0);
const isHovered = ref(false);
const progressKey = ref(0);
const trackRef = ref<HTMLDivElement | null>(null);
const trackWidth = ref(0);
const trackHeight = ref(0);
let resizeObserver: ResizeObserver | null = null;

const isAutoplayPaused = computed(
  () =>
    isHovered.value ||
    isAnyModalOpen.value ||
    introStage.value !== 'done' ||
    featuredAlbums.value.length <= 1
);

const getPanelIntroStyle = (idx: number) =>
  introStage.value !== 'done'
    ? { '--panel-intro-delay': `${getBannerPanelIntroDelayMs(idx)}ms` }
    : undefined;

const openPanelWidth = computed(() => {
  const count = featuredAlbums.value.length;
  if (!trackWidth.value || count === 0) {
    return 0;
  }
  const collapsedTotal = Math.max(0, count - 1) * (SLIM_WIDTH + TRACK_GAP);
  return Math.max(320, Math.round(trackWidth.value - collapsedTotal));
});

const photoStyle = computed(() => {
  if (!openPanelWidth.value || !trackHeight.value) {
    return undefined;
  }
  return {
    width: `${openPanelWidth.value}px`,
    height: `${trackHeight.value}px`,
  };
});

const syncTrackSize = () => {
  if (trackRef.value) {
    trackWidth.value = trackRef.value.clientWidth;
    trackHeight.value = trackRef.value.clientHeight;
  }
};

watch(trackRef, (el) => {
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
  () => featuredAlbums.value.length,
  (len) => {
    if (len > 0 && activeIndex.value >= len) {
      activeIndex.value = 0;
    }
  }
);

const activeAlbum = computed(
  () => featuredAlbums.value[activeIndex.value] ?? featuredAlbums.value[0] ?? null
);

const getBannerPosterSrc = (album: AlbumMeta) =>
  getSdrPosterUrl(album.poster, { preferHighResWithCssLimit: true });

const formatLocation = (album: AlbumMeta) =>
  [album.mainArea, album.subArea].filter(Boolean).join(' · ');

const selectSlide = (idx: number) => {
  if (introStage.value !== 'done') {
    appStore.completeIntroEntrance();
  }
  activeIndex.value = idx;
  progressKey.value += 1;
};

const stepSlide = (delta: number) => {
  const total = featuredAlbums.value.length;
  if (total <= 1) {
    return;
  }
  if (introStage.value !== 'done') {
    appStore.completeIntroEntrance();
  }
  activeIndex.value = (activeIndex.value + delta + total) % total;
  progressKey.value += 1;
};

const handleAutoplayAdvance = () => {
  if (isAutoplayPaused.value) {
    return;
  }
  stepSlide(1);
};

const handlePanelClick = (album: AlbumMeta, idx: number, event: Event) => {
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
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

@glide-ease: cubic-bezier(0.22, 1, 0.36, 1);

.desktop-banner {
  box-sizing: border-box;
  margin: 40px 88px 44px 368px;
}

.accordion-track {
  display: flex;
  align-items: stretch;
  gap: 10px;
  height: clamp(380px, 53vh, 470px);
  width: 100%;
}

.accordion-panel {
  position: relative;
  height: 100%;
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  background: #23201b;
  outline: none;
  flex: 0 0 64px;
  min-width: 64px;
  transition: flex-grow 500ms @glide-ease;

  &.is-slim {
    flex-grow: 0;
  }

  &.is-open {
    flex-grow: 1;
  }

  &:focus-visible {
    outline: 2px solid rgba(43, 78, 32, 0.6);
    outline-offset: 2px;
  }
}

/* Fixed open-panel dimensions so expanding reveals like a curtain with zero image zoom */
.panel-photo {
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

.accordion-panel.is-open .panel-photo {
  filter: brightness(1) saturate(1);
}

.panel-slim-scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    to top,
    rgba(20, 18, 15, 0.72) 0%,
    rgba(20, 18, 15, 0.28) 45%,
    rgba(20, 18, 15, 0.18) 100%
  );
  opacity: 1;
  transition: opacity 320ms @glide-ease;
}

.accordion-panel.is-open .panel-slim-scrim {
  opacity: 0;
}

.panel-slim-label {
  position: absolute;
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  writing-mode: vertical-rl;
  text-orientation: mixed;
  max-height: 58%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.88);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  pointer-events: none;
  opacity: 0.92;
  transition: opacity 200ms ease;
}

.accordion-panel.is-open .panel-slim-label {
  opacity: 0;
}

.panel-open-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 128px;
  pointer-events: none;
  background: linear-gradient(
    to top,
    rgba(18, 16, 14, 0.62) 0%,
    rgba(18, 16, 14, 0.22) 56%,
    rgba(18, 16, 14, 0) 100%
  );
  opacity: 0;
  transition: opacity 320ms @glide-ease;
}

.panel-open-caption {
  position: absolute;
  left: 24px;
  right: 24px;
  bottom: 20px;
  pointer-events: none;
  opacity: 0;
  transform: translateY(6px);
  transition:
    opacity 260ms @glide-ease,
    transform 300ms @glide-ease;
}

.accordion-panel.is-open {
  .panel-open-scrim {
    opacity: 1;
    transition-delay: 80ms;
  }

  .panel-open-caption {
    opacity: 1;
    transform: translateY(0);
    transition-delay: 140ms;
  }
}

.panel-open-title {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.3;
  color: #ffffff;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.28);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.panel-open-meta {
  margin-top: 4px;
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.82);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
}

@media (hover: hover) and (pointer: fine) {
  .accordion-panel.is-slim:hover {
    .panel-photo {
      filter: brightness(0.82) saturate(0.78);
    }

    .panel-slim-scrim {
      opacity: 0.72;
    }

    .panel-slim-label {
      opacity: 1;
    }
  }
}

.accordion-footer {
  margin-top: 14px;
  padding: 0 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.accordion-dots {
  display: inline-flex;
  align-items: center;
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
  width: 30px;
  background: rgba(68, 58, 46, 0.14);
}

.dot-fill {
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  background: @ui-color-secondary;
  transform-origin: left center;
  animation: banner-dot-progress 8s linear forwards;

  &.paused {
    animation-play-state: paused;
  }
}

@keyframes banner-dot-progress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@media (hover: hover) and (pointer: fine) {
  .dot-btn:not(.active):hover .dot-track {
    background: rgba(68, 58, 46, 0.42);
  }
}

.accordion-controls {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.control-btn {
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid rgba(68, 58, 46, 0.14);
  background: rgba(255, 255, 255, 0.72);
  color: #5b5349;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    background-color 160ms ease,
    border-color 160ms ease,
    color 160ms ease,
    transform 140ms @glide-ease;

  &:active {
    transform: scale(0.92);
  }
}

@media (hover: hover) and (pointer: fine) {
  .control-btn:hover {
    background: #ffffff;
    border-color: rgba(43, 78, 32, 0.32);
    color: @ui-color-primary;
  }
}

@media (prefers-reduced-motion: reduce) {
  .desktop-banner .accordion-panel,
  .desktop-banner .accordion-track,
  .desktop-banner .accordion-footer,
  .desktop-banner .panel-photo,
  .desktop-banner .panel-open-caption {
    opacity: 1 !important;
    animation: none !important;
  }

  .accordion-panel,
  .panel-photo,
  .panel-slim-scrim,
  .panel-slim-label,
  .panel-open-scrim,
  .panel-open-caption,
  .dot-track {
    transition: opacity 160ms ease;
  }

  .dot-fill {
    animation: none;
  }
}

.desktop-banner[data-intro-stage='loading']:not([data-intro-variant='off']) {
  .accordion-panel,
  .accordion-footer {
    opacity: 0;
  }
}

/* Variant A: Editorial Curtain Fan-Out */
.desktop-banner[data-intro-stage='entering'][data-intro-variant='curtain'] {
  .accordion-panel {
    animation: banner-panel-curtain 640ms var(--ease-out)
      var(--panel-intro-delay, 0ms) both;
  }

  .accordion-panel.is-open .panel-photo {
    animation: banner-photo-settle 780ms @glide-ease 0ms both;
  }

  .accordion-panel.is-open .panel-open-caption {
    animation: banner-caption-rise 420ms var(--ease-out) 220ms both;
  }

  .accordion-footer {
    animation: banner-footer-fade 320ms var(--ease-out) 320ms both;
  }
}

/* Variant B: Darkroom Aperture Exposure */
.desktop-banner[data-intro-stage='entering'][data-intro-variant='darkroom'] {
  .accordion-panel {
    animation: banner-panel-darkroom 760ms @glide-ease
      var(--panel-intro-delay, 0ms) both;
  }

  .accordion-panel.is-open .panel-photo {
    animation: banner-photo-expose 840ms @glide-ease 0ms both;
  }

  .accordion-panel.is-open .panel-open-caption {
    animation: banner-caption-rise 440ms var(--ease-out) 260ms both;
  }

  .accordion-footer {
    animation: banner-footer-fade 300ms var(--ease-out) 400ms both;
  }
}

/* Variant C: Crisp Accordion Unfold */
.desktop-banner[data-intro-stage='entering'][data-intro-variant='choreo'] {
  .accordion-track {
    animation: banner-track-unfold 560ms var(--ease-out) 0ms both;
  }

  .accordion-panel.is-open .panel-open-caption {
    animation: banner-caption-rise 360ms var(--ease-out) 180ms both;
  }

  .accordion-footer {
    animation: banner-footer-fade 260ms var(--ease-out) 240ms both;
  }
}

@keyframes banner-panel-curtain {
  from {
    opacity: 0;
    clip-path: inset(100% 0 0 0 round 16px);
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    clip-path: inset(0 0 0 0 round 16px);
    transform: translateY(0);
  }
}

@keyframes banner-panel-darkroom {
  from {
    opacity: 0;
    clip-path: inset(10% 0 10% 0 round 16px);
  }
  to {
    opacity: 1;
    clip-path: inset(0 0 0 0 round 16px);
  }
}

@keyframes banner-track-unfold {
  from {
    opacity: 0;
    clip-path: inset(0 100% 0 0 round 16px);
    transform: translateY(10px) scale(0.985);
  }
  to {
    opacity: 1;
    clip-path: inset(0 0 0 0 round 16px);
    transform: translateY(0) scale(1);
  }
}

@keyframes banner-photo-settle {
  from {
    transform: translate(-50%, -50%) scale(1.07);
  }
  to {
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes banner-photo-expose {
  from {
    transform: translate(-50%, -50%) scale(1.09);
    filter: blur(8px) brightness(0.72) saturate(0.45);
  }
  to {
    transform: translate(-50%, -50%) scale(1);
    filter: blur(0) brightness(1) saturate(1);
  }
}

@keyframes banner-caption-rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes banner-footer-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>
