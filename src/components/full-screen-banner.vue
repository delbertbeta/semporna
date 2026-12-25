<template>
  <div
    class="full-screen-banner"
    :class="{
      'is-mobile-banner-transitioning': isBannerTransitioning,
      'is-mobile-banner-swiping': isBannerSwiping,
      'no-blur': isAnyModalOpen,
    }"
    :data-intro-variant="introVariant"
    :data-intro-stage="introStage"
  >
    <swiper
      v-if="targetAlbums.length"
      class="full-screen-banner-slider"
      :space-between="isMobile ? 0 : -36"
      :autoplay="{ delay: 10000 }"
      :modules="modules"
      loop
      @autoplayTimeLeft="onAutoplayTimeLeft"
      @swiper="handleSwiper"
      @slideChangeTransitionStart="beginMobileBannerTransition"
      @slideChangeTransitionEnd="endMobileBannerTransition"
      @sliderFirstMove="beginMobileBannerSwipe"
      @touchMoveOpposite="cancelMobileBannerTransition"
      @touchEnd="settleMobileBannerTransition"
      :speed="720"
      :simulate-touch="isMobile"
    >
      <swiper-slide v-for="album in targetAlbums" :key="album.id">
        <div class="full-screen-banner-slider-item">
          <div class="info-tag-backdrop" />
          <div class="info-tag">
            <div class="info-tag-text">
              <div class="into-year">
                {{ dayjs(album.date).format('YYYY/MM') }}
              </div>
              <div v-if="album.subArea || album.mainArea" class="into-location">
                {{ formatAlbumLocation(album) }}
              </div>
            </div>
          </div>
          <img
            class="full-screen-banner-img sdr-limit"
            :class="{
              'is-hero-hidden': hiddenSourceKey === `banner:${album.id}`,
            }"
            :data-album-banner-id="album.id"
            :src="getBannerPosterSrc(album)"
            @click="handleBannerClick(album, $event)"
          />
        </div>
      </swiper-slide>

      <template #container-end>
        <div class="autoplay-progress">
          <div class="autoplay-progress-bar" ref="progressBar" />
        </div>
      </template>
    </swiper>
    <div
      class="left-arrow"
      @click="slidePrev"
      @mouseenter="prevIconRef?.startAnimation()"
      @mouseleave="prevIconRef?.stopAnimation()"
    >
      <ChevronLeftIcon ref="prevIconRef" :size="18" color="#ffffff" />
    </div>
    <div
      class="right-arrow"
      @click="slideNext"
      @mouseenter="nextIconRef?.startAnimation()"
      @mouseleave="nextIconRef?.stopAnimation()"
    >
      <ChevronRightIcon ref="nextIconRef" :size="18" color="#ffffff" />
    </div>
    <div class="scroll-down">
      <div class="scroll-down-icon" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Swiper, SwiperSlide } from 'swiper/vue';
import { Swiper as SwiperInner } from 'swiper';
import { throttle } from 'lodash';
import { Autoplay } from 'swiper/modules';
import { storeToRefs } from 'pinia';
import { useAppStore } from '@/store';
import dayjs from 'dayjs';
import 'swiper/css';

import { computed, onUnmounted, ref, watch } from 'vue';
import type { IconControls } from '@animateicons/vue';
import { ChevronLeftIcon, ChevronRightIcon } from '@animateicons/vue/lucide';
import { AlbumMeta } from '@/typings';
import { useAlbumStore } from '@/store/album';
import { useScrollOffset } from '@/composables/useScrollOffset';
import { getSdrPosterUrl } from '@/utils/hdr';

const albumStore = useAlbumStore();
const appStore = useAppStore();
const { isAnyModalOpen, hiddenSourceKey, introVariant, introStage } =
  storeToRefs(appStore);
const { isMobile } = useScrollOffset();
const { albums } = storeToRefs(albumStore);
const modules = [Autoplay];
const swiperRef = ref<SwiperInner>();
const progressBar = ref<HTMLDivElement>();
const prevIconRef = ref<IconControls | null>(null);
const nextIconRef = ref<IconControls | null>(null);
const isBannerTransitioning = ref(false);
const isBannerSwiping = ref(false);
let bannerTransitionTimer: ReturnType<typeof setTimeout> | undefined;

const targetAlbums = computed(() => albums.value.slice(0, 3));

const getBannerPosterSrc = (album: AlbumMeta) =>
  getSdrPosterUrl(album.poster, { preferHighResWithCssLimit: true });

const formatAlbumLocation = (album: AlbumMeta) => {
  if (album.subArea && album.mainArea) {
    return `${album.subArea}, ${album.mainArea}`;
  }

  return album.subArea || album.mainArea || '';
};

const clearBannerTransitionTimer = () => {
  if (bannerTransitionTimer) {
    clearTimeout(bannerTransitionTimer);
    bannerTransitionTimer = undefined;
  }
};

const beginMobileBannerTransition = () => {
  if (!isMobile.value) {
    return;
  }

  clearBannerTransitionTimer();
  isBannerTransitioning.value = true;
};

const beginMobileBannerSwipe = () => {
  if (introStage.value !== 'done') {
    appStore.completeIntroEntrance();
  }
  if (!isMobile.value) {
    return;
  }

  clearBannerTransitionTimer();
  isBannerSwiping.value = true;
  isBannerTransitioning.value = true;
};

const settleMobileBannerTransition = () => {
  if (!isMobile.value) {
    return;
  }

  clearBannerTransitionTimer();
  bannerTransitionTimer = setTimeout(() => {
    isBannerTransitioning.value = false;
    isBannerSwiping.value = false;
    bannerTransitionTimer = undefined;
  }, 140);
};

const endMobileBannerTransition = () => {
  settleMobileBannerTransition();
};

const cancelMobileBannerTransition = () => {
  if (!isMobile.value) {
    return;
  }

  clearBannerTransitionTimer();
  isBannerTransitioning.value = false;
  isBannerSwiping.value = false;
};

const handleSwiper = (swiper: SwiperInner) => {
  swiperRef.value = swiper;
};

const onAutoplayTimeLeft = throttle(
  (_swiper: SwiperInner, _timeLeft: number, percentage: number) => {
    if (!progressBar.value) {
      return;
    }
    progressBar.value.style.width = `${(1 - percentage) * 100}%`;
  },
  100,
  { trailing: true, leading: true }
);

const slideNext = () => {
  beginMobileBannerTransition();
  swiperRef.value?.slideNext();
};

const slidePrev = () => {
  beginMobileBannerTransition();
  swiperRef.value?.slidePrev();
};

const handleBannerClick = (album: AlbumMeta, event: MouseEvent) => {
  void appStore.openAlbumModal(album, {
    el: event.currentTarget as HTMLImageElement | null,
    sourceKind: 'banner',
  });
};

watch(isAnyModalOpen, (newValue) => {
  if (newValue) {
    swiperRef.value?.autoplay.stop();
  } else {
    swiperRef.value?.autoplay.start();
  }
});

onUnmounted(() => {
  clearBannerTransitionTimer();
});
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

@safe-area-bottom: env(safe-area-inset-bottom, 0px);

.full-screen-banner {
  height: 100%;
  width: 100%;
  overflow: hidden;

  position: relative;
}

.full-screen-banner-slider {
  z-index: 0;
  overflow: visible;
  position: absolute;
  top: 140px;
  left: 340px;
  right: 0;
  bottom: 80px;
}

.full-screen-banner-slider-item {
  position: relative;
  height: 100%;
  width: calc(100% - 64px);

  & > .full-screen-banner-img {
    cursor: pointer;
    height: 100%;
    width: 100%;
    object-fit: cover;
    border-radius: 4px;

    &.is-hero-hidden {
      opacity: 0;
    }
  }
}

.swiper-slide-active {
  .info-tag {
    opacity: 1;
    transform: translateY(0px);
  }
}

.info-tag {
  position: absolute;
  top: -74px;
  left: 32px;
  z-index: 2;
  opacity: 0;
  transform: translateY(20px);
  pointer-events: none;

  transition:
    opacity 0.42s ease-in-out 0.3s,
    transform 0.42s ease-in-out 0.3s;

  .into-year {
    font-size: 96px;
    font-weight: lighter;
  }

  .into-location {
    display: block;
    font-size: 18px;
    font-weight: 500;
    margin-inline-start: 8px;
    margin-top: -16px;
  }
}

.info-tag-backdrop {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 138px;
  z-index: 1;
  opacity: 1;
  border-radius: 4px 4px 0 0;
  background: rgba(255, 255, 255, 0.5);
  mix-blend-mode: hard-light;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
  mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 1) 0%,
    rgba(0, 0, 0, 0.72) 20%,
    rgba(0, 0, 0, 0) 100%
  );
  pointer-events: none;
}

.swiper-slide-active .info-tag-backdrop {
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.full-screen-banner.no-blur .info-tag-backdrop {
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

.scroll-down {
  position: absolute;
  left: 280px;
  right: 0;
  bottom: 36px;
  font-size: 12px;
  display: flex;
  justify-content: center;
  opacity: 0.3;

  .scroll-down-icon {
    height: 3px;
    width: 60px;
    border-radius: 2px;
    background-color: black;
    animation: both swipeout 3s infinite ease-in-out;
  }
}

@keyframes swipeout {
  0% {
    transform: translateY(10px);
    opacity: 0;
  }

  30%,
  70% {
    transform: translateY(0);
    opacity: 1;
  }

  100% {
    transform: translateY(-10px);
    opacity: 0;
  }
}

.left-arrow,
.right-arrow {
  left: 298px;
  top: 50%;
  border-radius: 50%;
  position: absolute;
  height: 32px;
  width: 32px;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: rgba(0, 0, 0, 0.8);
  cursor: pointer;
  transition:
    background-color 160ms ease,
    transform 140ms var(--ease-out);

  &:active {
    transform: scale(0.92);
  }
}

.right-arrow {
  left: unset;
  right: 18px;
}

@media (hover: hover) and (pointer: fine) {
  .left-arrow:hover,
  .right-arrow:hover {
    background-color: rgba(0, 0, 0, 0.92);
  }
}

.swiper-wrapper {
  transition-timing-function: cubic-bezier(0.76, 0.09, 0.215, 1);
}

.autoplay-progress {
  background-color: rgba(0, 0, 0, 0.1);
  position: absolute;
  z-index: 3;
  top: -20px;
  right: 64px;
  height: 4px;
  width: 80px;
  border-radius: 2px;
  overflow: hidden;
}

.autoplay-progress-bar {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  width: 0%;
  background-color: rgba(0, 0, 0, 0.3);
  transition: width 0.1s ease;
}

@media (max-width: 768px) {
  .left-arrow,
  .right-arrow {
    display: none;
  }

  .full-screen-banner-slider-item {
    width: 100%;
  }

  .scroll-down {
    display: none;
  }

  .full-screen-banner {
    height: 100vh;
    height: 100svh;
    display: block;
    box-sizing: border-box;
    padding-top: 0;

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: calc(env(safe-area-inset-top, 0px) + 88px);
      z-index: 2;
      pointer-events: none;
      background: linear-gradient(
        to bottom,
        rgba(0, 0, 0, 0.36) 0%,
        rgba(0, 0, 0, 0.12) 55%,
        rgba(0, 0, 0, 0) 100%
      );
    }
  }

  .full-screen-banner-slider {
    position: relative;
    top: auto;
    left: auto;
    right: auto;
    bottom: auto;
    width: 100%;
    min-height: 0;
    height: 100%;
    overflow: hidden;
  }

  .full-screen-banner-slider-item > .full-screen-banner-img {
    border-radius: 0;
    transform: scale(1);
    transform-origin: center center;
    transition:
      border-radius 420ms cubic-bezier(0.32, 0.72, 0, 1),
      transform 420ms cubic-bezier(0.32, 0.72, 0, 1);
  }

  .is-mobile-banner-transitioning
    .full-screen-banner-slider-item
    > .full-screen-banner-img {
    border-radius: 64px;
    transform: scale(0.8);
  }

  .autoplay-progress {
    top: unset;
    bottom: 10px;
    right: 50%;
    transform: translateX(50%);
    background-color: rgba(255, 255, 255, 0.22);
  }

  .autoplay-progress-bar {
    background-color: rgba(255, 255, 255, 0.82);
  }

  // 将日期标签移到 Banner 底部左侧
  .swiper-slide-active .info-tag {
    top: unset;
    bottom: 0;
    left: 0;
    right: 0;
    opacity: 1;
    transform: translateY(0);
    transition-delay: 0.2s, 0.2s;
  }

  .info-tag {
    top: unset;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 24px 16px 26px;
    z-index: 2;
  }

  .is-mobile-banner-swiping .info-tag {
    opacity: 0;
    transform: translateY(14px);
    transition-delay: 0s, 0s;
    transition-duration: 0.1s, 0.1s;
  }

  .info-tag-backdrop {
    display: block;
    position: absolute;
    top: unset;
    left: 0;
    right: 0;
    bottom: 0;
    height: 120px;
    z-index: 1;
    opacity: 0;
    border-radius: 0;
    transform: scaleY(0.5);
    transform-origin: bottom center;
    background: rgba(18, 19, 21, 0.32);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    mix-blend-mode: initial;
    mask-image: linear-gradient(
      to top,
      rgba(0, 0, 0, 1) 55%,
      rgba(0, 0, 0, 0) 100%
    );
    -webkit-mask-image: linear-gradient(
      to top,
      rgba(0, 0, 0, 1) 55%,
      rgba(0, 0, 0, 0) 100%
    );
    pointer-events: none;
    transition:
      opacity 0.35s ease-in-out,
      transform 0.35s ease-in-out;
  }

  .swiper-slide-active .info-tag-backdrop {
    opacity: 1;
    transform: scaleY(1);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    transition-delay: 0.2s, 0.2s;
  }

  .is-mobile-banner-swiping .info-tag-backdrop {
    opacity: 0;
    transform: scaleY(0.5);
    transition-delay: 0s, 0s;
    transition-duration: 0.1s, 0.1s;
  }

  .info-tag-text {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .info-tag .into-year {
    display: block;
    width: 100%;
    font-size: 20vw;
    letter-spacing: 0.08em;
    line-height: 1.1;
    color: white;
    text-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
    white-space: nowrap;
  }

  .info-tag .into-location {
    display: block;
    font-size: 12px;
    font-weight: 500;
    line-height: 1.25;
    margin-inline-start: 4px;
    margin-top: 0;
    color: rgba(255, 255, 255, 0.86);
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  }
}

.full-screen-banner[data-intro-stage='loading']:not([data-intro-variant='off']) {
  .full-screen-banner-img,
  .info-tag,
  .info-tag-backdrop,
  .autoplay-progress {
    opacity: 0;
  }
}

.full-screen-banner[data-intro-stage='entering'][data-intro-variant='curtain'] {
  .swiper-slide-active .full-screen-banner-img {
    animation: mobile-hero-curtain 760ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .swiper-slide-active .info-tag {
    animation: mobile-hero-caption 460ms var(--ease-out) 160ms both;
  }

  .autoplay-progress {
    animation: mobile-hero-fade 300ms var(--ease-out) 280ms both;
  }
}

.full-screen-banner[data-intro-stage='entering'][data-intro-variant='darkroom'] {
  .swiper-slide-active .full-screen-banner-img {
    animation: mobile-hero-darkroom 820ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .swiper-slide-active .info-tag {
    animation: mobile-hero-caption 480ms var(--ease-out) 220ms both;
  }

  .autoplay-progress {
    animation: mobile-hero-fade 300ms var(--ease-out) 320ms both;
  }
}

.full-screen-banner[data-intro-stage='entering'][data-intro-variant='choreo'] {
  .swiper-slide-active .full-screen-banner-img {
    animation: mobile-hero-choreo 500ms var(--ease-out) both;
  }

  .swiper-slide-active .info-tag {
    animation: mobile-hero-caption 380ms var(--ease-out) 120ms both;
  }

  .autoplay-progress {
    animation: mobile-hero-fade 240ms var(--ease-out) 200ms both;
  }
}

@keyframes mobile-hero-curtain {
  from {
    opacity: 0;
    transform: scale(1.07);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes mobile-hero-darkroom {
  from {
    opacity: 0;
    transform: scale(1.09);
    filter: blur(9px) brightness(0.68) saturate(0.5);
  }
  to {
    opacity: 1;
    transform: scale(1);
    filter: blur(0) brightness(1) saturate(1);
  }
}

@keyframes mobile-hero-choreo {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.965);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes mobile-hero-caption {
  from {
    opacity: 0;
    transform: translateY(14px);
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
  .full-screen-banner {
    .full-screen-banner-img,
    .info-tag,
    .info-tag-backdrop,
    .autoplay-progress {
      opacity: 1 !important;
      animation: none !important;
    }
  }
}
</style>
