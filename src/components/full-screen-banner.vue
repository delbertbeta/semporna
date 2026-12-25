<template>
  <section
    v-if="targetAlbums.length"
    class="full-screen-banner mobile-banner"
    :class="`mobile-banner--${variant}`"
    :data-intro-stage="introStage"
    aria-roledescription="carousel"
    aria-label="精选相册"
  >
    <swiper
      :key="variant"
      class="mobile-banner-swiper"
      :slides-per-view="variant === 'peek' ? 'auto' : 1"
      :space-between="variant === 'peek' ? 12 : variant === 'print' ? 0 : 0"
      :slides-offset-before="variant === 'peek' ? 16 : 0"
      :slides-offset-after="variant === 'peek' ? 16 : 0"
      :speed="variant === 'cinema' ? 500 : 440"
      :resistance-ratio="0.6"
      :simulate-touch="true"
      @swiper="handleSwiper"
      @slideChange="handleSlideChange"
      @touchStart="handleTouchStart"
      @touchEnd="handleTouchEnd"
    >
      <swiper-slide
        v-for="(album, idx) in targetAlbums"
        :key="album.id"
        class="mobile-banner-slide"
      >
        <!-- Variant A: Peek Editorial Carousel -->
        <div
          v-if="variant === 'peek'"
          class="peek-card"
          :class="{ 'is-active': idx === activeIndex }"
          role="button"
          tabindex="0"
          :aria-label="formatLocation(album)"
          @click="handleSlideClick(album, idx, $event)"
        >
          <img
            class="banner-photo sdr-limit"
            :class="{
              'is-hero-hidden': hiddenSourceKey === `banner:${album.id}`,
            }"
            :data-album-banner-id="album.id"
            :src="getBannerPosterSrc(album)"
            :alt="formatLocation(album)"
          />
          <div class="banner-scrim" aria-hidden="true" />
          <div class="banner-caption" aria-hidden="true">
            <div class="banner-title">{{ formatLocation(album) }}</div>
            <div class="banner-meta">{{ formatDate(album) }}</div>
          </div>
        </div>

        <!-- Variant B: Framed Editorial Print -->
        <div v-else-if="variant === 'print'" class="print-slide-inner">
          <div
            class="print-card"
            role="button"
            tabindex="0"
            :aria-label="formatLocation(album)"
            @click="handleSlideClick(album, idx, $event)"
          >
            <div class="print-photo-frame">
              <img
                class="banner-photo sdr-limit"
                :class="{
                  'is-hero-hidden': hiddenSourceKey === `banner:${album.id}`,
                }"
                :data-album-banner-id="album.id"
                :src="getBannerPosterSrc(album)"
                :alt="formatLocation(album)"
              />
            </div>
            <div class="print-caption-bar">
              <span class="print-title">{{ formatLocation(album) }}</span>
              <span class="print-meta">{{ formatDate(album) }}</span>
            </div>
          </div>
        </div>

        <!-- Variant C: Refined Cinema Hero -->
        <div
          v-else
          class="cinema-slide"
          role="button"
          tabindex="0"
          :aria-label="formatLocation(album)"
          @click="handleSlideClick(album, idx, $event)"
        >
          <img
            class="banner-photo sdr-limit"
            :class="{
              'is-hero-hidden': hiddenSourceKey === `banner:${album.id}`,
            }"
            :data-album-banner-id="album.id"
            :src="getBannerPosterSrc(album)"
            :alt="formatLocation(album)"
          />
          <div class="cinema-scrim" aria-hidden="true" />
          <div class="cinema-caption" aria-hidden="true">
            <div class="cinema-title">{{ formatLocation(album) }}</div>
            <div class="cinema-meta">{{ formatDate(album) }}</div>
          </div>
        </div>
      </swiper-slide>
    </swiper>

    <div
      v-if="targetAlbums.length > 1"
      class="banner-dots"
      :class="{ 'is-overlay': variant === 'cinema' }"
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
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Swiper, SwiperSlide } from 'swiper/vue';
import { Swiper as SwiperInner } from 'swiper';
import { storeToRefs } from 'pinia';
import dayjs from 'dayjs';
import 'swiper/css';

import { AlbumMeta } from '@/typings';
import { useAlbumStore } from '@/store/album';
import { useAppStore } from '@/store';
import { getSdrPosterUrl } from '@/utils/hdr';
import {
  DEFAULT_MOBILE_BANNER_VARIANT,
  MobileBannerVariant,
} from '@/utils/mobile-banner';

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
const swiperRef = ref<SwiperInner | null>(null);
const activeIndex = ref(0);
const progressKey = ref(0);
const isTouching = ref(false);

const isAutoplayPaused = computed(
  () =>
    isTouching.value ||
    isAnyModalOpen.value ||
    introStage.value !== 'done' ||
    targetAlbums.value.length <= 1
);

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
  }
);

const getBannerPosterSrc = (album: AlbumMeta) =>
  getSdrPosterUrl(album.poster, { preferHighResWithCssLimit: true });

const formatLocation = (album: AlbumMeta) =>
  [album.mainArea, album.subArea].filter(Boolean).join(' · ');

const formatDate = (album: AlbumMeta) => dayjs(album.date).format('YYYY.MM');

const handleSwiper = (swiper: SwiperInner) => {
  swiperRef.value = swiper;
};

const handleSlideChange = (swiper: SwiperInner) => {
  const nextIdx =
    props.variant === 'peek' && swiper.isEnd
      ? targetAlbums.value.length - 1
      : swiper.activeIndex;
  if (nextIdx !== activeIndex.value) {
    activeIndex.value = nextIdx;
    progressKey.value += 1;
  }
};

const handleTouchStart = () => {
  isTouching.value = true;
  if (introStage.value !== 'done') {
    appStore.completeIntroEntrance();
  }
};

const handleTouchEnd = () => {
  isTouching.value = false;
};

const selectSlide = (idx: number) => {
  if (introStage.value !== 'done') {
    appStore.completeIntroEntrance();
  }
  activeIndex.value = idx;
  progressKey.value += 1;
  swiperRef.value?.slideTo(idx);
};

const handleAutoplayAdvance = () => {
  const total = targetAlbums.value.length;
  if (isAutoplayPaused.value || total <= 1) {
    return;
  }
  selectSlide((activeIndex.value + 1) % total);
};

const handleSlideClick = (album: AlbumMeta, idx: number, event: Event) => {
  if (props.variant === 'peek' && idx !== activeIndex.value) {
    selectSlide(idx);
    return;
  }

  const container = event.currentTarget as HTMLElement | null;
  const img = container?.querySelector('img') as HTMLImageElement | null;
  void appStore.openAlbumModal(album, {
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
}

.mobile-banner-swiper {
  width: 100%;
  overflow: hidden;
}

.banner-photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;

  &.is-hero-hidden {
    opacity: 0;
  }
}

/* =========================================================
 * Variant A: Peek Editorial Carousel (M3-inspired)
 * ========================================================= */
.mobile-banner--peek {
  padding-top: 2px;
  padding-bottom: 4px;

  .mobile-banner-slide {
    width: calc(100vw - 56px);
    max-width: 390px;
  }
}

.peek-card {
  position: relative;
  width: 100%;
  height: clamp(330px, 50svh, 440px);
  border-radius: 16px;
  overflow: hidden;
  background: #23201b;
  cursor: pointer;
  transition: transform 160ms var(--ease-out);

  &:active {
    transform: scale(0.985);
  }

  .banner-photo {
    filter: brightness(0.74) saturate(0.68);
    transition:
      filter 420ms @glide-ease,
      opacity 180ms ease;
  }

  &.is-active .banner-photo {
    filter: brightness(1) saturate(1);
  }
}

.banner-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 120px;
  pointer-events: none;
  background: linear-gradient(
    to top,
    rgba(18, 16, 14, 0.64) 0%,
    rgba(18, 16, 14, 0.22) 56%,
    rgba(18, 16, 14, 0) 100%
  );
  opacity: 0.45;
  transition: opacity 320ms @glide-ease;
}

.peek-card.is-active .banner-scrim {
  opacity: 1;
}

.banner-caption {
  position: absolute;
  left: 18px;
  right: 18px;
  bottom: 16px;
  pointer-events: none;
  opacity: 0.55;
  transform: translateY(4px);
  transition:
    opacity 260ms @glide-ease,
    transform 300ms @glide-ease;
}

.peek-card.is-active .banner-caption {
  opacity: 1;
  transform: translateY(0);
}

.banner-title {
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
  color: #ffffff;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.28);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.banner-meta {
  margin-top: 3px;
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.82);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.24);
}

/* =========================================================
 * Variant B: Framed Editorial Print
 * ========================================================= */
.mobile-banner--print {
  padding-bottom: 4px;
}

.print-slide-inner {
  padding: 2px 16px 8px;
  box-sizing: border-box;
}

.print-card {
  background: #ffffff;
  border: 1px solid rgba(68, 58, 46, 0.08);
  border-radius: 12px;
  padding: 10px 10px 0;
  box-sizing: border-box;
  box-shadow:
    0 4px 16px rgba(46, 38, 28, 0.06),
    0 1px 3px rgba(46, 38, 28, 0.04);
  cursor: pointer;
  transition: transform 160ms var(--ease-out);

  &:active {
    transform: scale(0.985);
  }
}

.print-photo-frame {
  width: 100%;
  height: clamp(300px, 47svh, 420px);
  border-radius: 6px;
  overflow: hidden;
  background: #23201b;
}

.print-caption-bar {
  height: 46px;
  padding: 0 4px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.print-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: @ui-color-primary;
}

.print-meta {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.03em;
  color: rgba(97, 138, 84, 0.88);
}

/* =========================================================
 * Variant C: Refined Cinema Hero (75svh)
 * ========================================================= */
.mobile-banner--cinema {
  height: 75svh;
  min-height: 460px;
  max-height: 680px;
  border-radius: 0 0 22px 22px;
  overflow: hidden;
  background: #1c1a17;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: calc(env(safe-area-inset-top, 0px) + 76px);
    z-index: 2;
    pointer-events: none;
    background: linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0.34) 0%,
      rgba(0, 0, 0, 0.1) 56%,
      rgba(0, 0, 0, 0) 100%
    );
  }

  .mobile-banner-swiper,
  .mobile-banner-slide,
  .cinema-slide {
    height: 100%;
  }
}

.cinema-slide {
  position: relative;
  width: 100%;
  cursor: pointer;
}

.cinema-scrim {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 156px;
  pointer-events: none;
  background: linear-gradient(
    to top,
    rgba(16, 14, 12, 0.68) 0%,
    rgba(16, 14, 12, 0.24) 54%,
    rgba(16, 14, 12, 0) 100%
  );
}

.cinema-caption {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 38px;
  pointer-events: none;
}

.cinema-title {
  font-size: 21px;
  font-weight: 600;
  line-height: 1.28;
  color: #ffffff;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cinema-meta {
  margin-top: 4px;
  font-size: 12.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.82);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.26);
}

/* =========================================================
 * Shared Pill Progress Dots (aligned with desktop-banner)
 * ========================================================= */
.banner-dots {
  margin: 10px 16px 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;

  &.is-overlay {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 10px;
    margin: 0;
    z-index: 3;

    .dot-track {
      background: rgba(255, 255, 255, 0.32);
    }

    .dot-btn.active .dot-track {
      background: rgba(255, 255, 255, 0.24);
    }

    .dot-fill {
      background: rgba(255, 255, 255, 0.92);
    }
  }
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
  animation: mobile-dot-progress 8s linear forwards;

  &.paused {
    animation-play-state: paused;
  }
}

@keyframes mobile-dot-progress {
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
  .peek-card,
  .print-card,
  .cinema-slide .banner-photo,
  .cinema-caption,
  .banner-dots {
    opacity: 0;
  }
}

.mobile-banner--peek[data-intro-stage='entering'] {
  .peek-card {
    animation: mobile-peek-aperture 720ms @glide-ease both;
  }

  .peek-card.is-active .banner-photo {
    animation: mobile-hero-darkroom 820ms @glide-ease both;
  }

  .peek-card.is-active .banner-caption {
    animation: mobile-hero-caption 440ms var(--ease-out) 220ms both;
  }

  .banner-dots {
    animation: mobile-hero-fade 300ms var(--ease-out) 340ms both;
  }
}

.mobile-banner--print[data-intro-stage='entering'] {
  .print-card {
    animation: mobile-print-rise 560ms @glide-ease both;
  }

  .print-photo-frame {
    animation: mobile-print-aperture 700ms @glide-ease both;
  }

  .print-photo-frame .banner-photo {
    animation: mobile-hero-darkroom 820ms @glide-ease both;
  }

  .banner-dots {
    animation: mobile-hero-fade 300ms var(--ease-out) 340ms both;
  }
}

.mobile-banner--cinema[data-intro-stage='entering'] {
  .swiper-slide-active .banner-photo {
    animation: mobile-hero-darkroom 820ms @glide-ease both;
  }

  .swiper-slide-active .cinema-caption {
    animation: mobile-hero-caption 460ms var(--ease-out) 220ms both;
  }

  .banner-dots {
    animation: mobile-hero-fade 300ms var(--ease-out) 320ms both;
  }
}

@keyframes mobile-peek-aperture {
  from {
    opacity: 0;
    clip-path: inset(8% 0 8% 0 round 16px);
  }
  to {
    opacity: 1;
    clip-path: inset(0 0 0 0 round 16px);
  }
}

@keyframes mobile-print-rise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes mobile-print-aperture {
  from {
    clip-path: inset(0 0 18% 0 round 6px);
  }
  to {
    clip-path: inset(0 0 0 0 round 6px);
  }
}

@keyframes mobile-hero-darkroom {
  from {
    opacity: 0;
    transform: scale(1.08);
    filter: blur(8px) brightness(0.68) saturate(0.48);
  }
  to {
    opacity: 1;
    transform: scale(1);
    filter: blur(0) brightness(1) saturate(1);
  }
}

@keyframes mobile-hero-caption {
  from {
    opacity: 0;
    transform: translateY(12px);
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
    .peek-card,
    .print-card,
    .print-photo-frame,
    .banner-photo,
    .banner-caption,
    .cinema-caption,
    .banner-dots {
      opacity: 1 !important;
      animation: none !important;
    }

    .dot-fill {
      animation: none;
    }
  }
}
</style>
