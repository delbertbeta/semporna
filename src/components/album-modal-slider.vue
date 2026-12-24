<template>
  <div
    class="album-modal-slider-container absolute w-full h-full"
    :class="{ 'mobile-zoom-active': isMobile && currentZoomScale > 1.01 }"
  >
    <swiper
      v-if="hasPhotos"
      class="album-modal-slider w-full h-full"
      :modules="modules"
      :zoom="zoomOptions"
      :space-between="0"
      :initial-slide="props.initialSlide"
      @swiper="handleSwiper"
      @zoomChange="handleZoomChange"
      :speed="720"
      :simulate-touch="isMobile"
      :loop="hasMultiplePhotos"
    >
      <swiper-slide
        v-for="(photo, idx) in album?.photos || []"
        :key="photo.id"
      >
        <div
          class="album-modal-slider-item flex items-center justify-center w-full h-full"
        >
          <loading-placeholder
            :loading="!imageLoadedState[photo.id!] && !suppressLoadingOverlay"
            theme="black"
          />
          <div class="swiper-zoom-container">
            <div class="swiper-zoom-target album-modal-media-stage">
              <img
                v-show="imageLoadedState[photo.id!]"
                @load="imageLoadedState[photo.id!] = true"
                :id="`image-id-${photo.id}`"
                class="album-modal-img max-h-full max-w-full h-full w-full"
                :class="[
                  props.cover ? 'object-cover' : 'object-contain',
                  { 'is-hero-hidden': hideImageForHero && idx === currentSlideIndex },
                ]"
                :src="photo.image.objectPath"
              />
              <live-photo-preview
                v-if="photo.image.livePhoto"
                :photo="photo"
                :active="idx === currentSlideIndex"
                :muted="livePhotoMuted"
                :autoplay="livePhotoAutoplay"
                :play-signal="livePhotoPlaySignal"
                :cover="props.cover"
                @playing-change="handleLivePhotoPlayingChange(idx, $event)"
              />
            </div>
          </div>
        </div>
      </swiper-slide>
    </swiper>
    <button
      v-if="(album?.photos?.length || 0) > 1"
      class="left-arrow"
      type="button"
      aria-label="上一张"
      @click="slidePrev"
      @mouseenter="prevIconRef?.startAnimation()"
      @mouseleave="prevIconRef?.stopAnimation()"
    >
      <ChevronLeftIcon ref="prevIconRef" :size="18" color="#ffffff" />
    </button>
    <button
      v-if="(album?.photos?.length || 0) > 1"
      class="right-arrow"
      type="button"
      aria-label="下一张"
      @click="slideNext"
      @mouseenter="nextIconRef?.startAnimation()"
      @mouseleave="nextIconRef?.stopAnimation()"
    >
      <ChevronRightIcon ref="nextIconRef" :size="18" color="#ffffff" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { Swiper, SwiperSlide } from 'swiper/vue';
import { Swiper as SwiperInner } from 'swiper';
import { Zoom } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/zoom';
import LoadingPlaceholder from './loading-placeholder.vue';
import LivePhotoPreview from './live-photo-preview.vue';

import { ref, watchEffect, computed, watch, onUnmounted } from 'vue';
import type { IconControls } from '@animateicons/vue';
import { ChevronLeftIcon, ChevronRightIcon } from '@animateicons/vue/lucide';
import { AlbumRes } from '@/typings';
import { useScrollOffset } from '@/composables/useScrollOffset';

const { isMobile } = useScrollOffset();
const prevIconRef = ref<IconControls | null>(null);
const nextIconRef = ref<IconControls | null>(null);

const emit = defineEmits<{
  (e: 'slideChange', photo: AlbumRes['photos'][0]): void;
  (e: 'image-loading-state', loading: boolean): void;
  (e: 'zoom-state-change', zoomed: boolean): void;
  (e: 'live-photo-playing-change', playing: boolean): void;
  (e: 'photo-tap'): void;
}>();

const props = withDefaults(defineProps<{
  album: AlbumRes | null;
  initialSlide?: number;
  cover?: boolean;
  livePhotoMuted?: boolean;
  livePhotoAutoplay?: boolean;
  livePhotoPlaySignal?: number;
  hideImageForHero?: boolean;
  suppressLoadingOverlay?: boolean;
}>(), {
  initialSlide: 0,
  livePhotoMuted: true,
  livePhotoAutoplay: true,
  livePhotoPlaySignal: 0,
  hideImageForHero: false,
  suppressLoadingOverlay: false,
});

const modules = [Zoom];
const swiperRef = ref<SwiperInner>();
const currentSlideIndex = ref(props.initialSlide);
const currentZoomScale = ref(1);
let mobileTapTimer: ReturnType<typeof setTimeout> | undefined;

const clearMobileTapTimer = () => {
  if (mobileTapTimer) {
    clearTimeout(mobileTapTimer);
    mobileTapTimer = undefined;
  }
};

const imageLoadedState = ref<Record<number, boolean>>({});

const hasPhotos = computed(() => Boolean(props.album?.photos?.length));
const hasMultiplePhotos = computed(() => (props.album?.photos?.length || 0) > 1);

const zoomOptions = computed(() => (
  isMobile.value
    ? {
      maxRatio: 4,
      minRatio: 1,
      toggle: true,
    }
    : false
));

const canResetZoom = (swiper: SwiperInner) => {
  const activeSlide = swiper.slides?.[swiper.activeIndex] as HTMLElement | undefined;
  if (!activeSlide) {
    return false;
  }

  const zoomContainerClass = swiper.params.zoom?.containerClass || 'swiper-zoom-container';
  return Boolean(activeSlide.querySelector(`.${zoomContainerClass}`));
};

const resetZoomState = (swiper: SwiperInner) => {
  swiper.allowTouchMove = true;
  currentZoomScale.value = 1;
  emit('zoom-state-change', false);

  if (!isMobile.value || swiper.zoom.scale <= 1.01) {
    return;
  }

  if (canResetZoom(swiper)) {
    swiper.zoom.out();
  }
};

const isCurrentImageLoading = computed(() => {
  const photos = props.album?.photos || [];
  const currentPhoto = photos[currentSlideIndex.value];
  const loadedState = imageLoadedState.value[currentPhoto?.id || ''];

  if (!currentPhoto) {
    return false;
  }
  return !loadedState;
});

watch(
  isCurrentImageLoading,
  (loading) => {
    emit('image-loading-state', loading);
  },
  {
    immediate: true,
  }
);

watchEffect(() => {
  if (!props.album?.photos) return;
  for (const photo of props.album.photos) {
    if (imageLoadedState.value[photo.id!] === undefined) {
      imageLoadedState.value[photo.id!] = false;
    }
  }
});

const handleLivePhotoPlayingChange = (idx: number, playing: boolean) => {
  if (idx === currentSlideIndex.value) {
    emit('live-photo-playing-change', playing);
  }
};

const handleSwiper = (swiper: SwiperInner) => {
  swiperRef.value = swiper;
  swiper.on('slideChange', () => {
    clearMobileTapTimer();
    resetZoomState(swiper);
    const currentIndex = swiper.realIndex;
    currentSlideIndex.value = Number.isNaN(currentIndex) ? 0 : currentIndex;
    emit('live-photo-playing-change', false);
    const photos = props.album?.photos || [];
    if (photos[currentIndex]) {
      emit('slideChange', photos[currentIndex]);
    }
  });
  swiper.on('sliderFirstMove', () => {
    clearMobileTapTimer();
  });
  swiper.on('doubleTap', () => {
    clearMobileTapTimer();
  });
  swiper.on('tap', () => {
    if (!isMobile.value || currentZoomScale.value > 1.01) {
      return;
    }
    clearMobileTapTimer();
    mobileTapTimer = setTimeout(() => {
      mobileTapTimer = undefined;
      if (currentZoomScale.value <= 1.01) {
        emit('photo-tap');
      }
    }, 220);
  });
};

const handleZoomChange = (_swiper: SwiperInner, scale: number) => {
  clearMobileTapTimer();
  currentZoomScale.value = scale;
  emit('zoom-state-change', scale > 1.01);
  if (swiperRef.value) {
    swiperRef.value.allowTouchMove = scale <= 1.01;
  }
};

const slideNext = () => {
  swiperRef.value?.slideNext();
};

const slidePrev = () => {
  swiperRef.value?.slidePrev();
};

const slideTo = (index: number, speed?: number) => {
  const swiper = swiperRef.value;
  if (!swiper || !hasMultiplePhotos.value) {
    return;
  }

  const maxIndex = (props.album?.photos?.length || 1) - 1;
  const clampedIndex = Math.max(0, Math.min(maxIndex, index));
  if (clampedIndex === currentSlideIndex.value) {
    return;
  }

  swiper.slideToLoop(clampedIndex, speed);
};

defineExpose({
  slideTo,
});

watch(
  () => props.album?.id,
  () => {
    clearMobileTapTimer();
    if (swiperRef.value) {
      resetZoomState(swiperRef.value);
    }

    swiperRef.value = undefined;
    currentSlideIndex.value = props.initialSlide;
  }
);

onUnmounted(() => {
  clearMobileTapTimer();
});
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

.album-modal-slider-item {
  overflow: hidden;
}

.swiper-zoom-container {
  position: relative;
  width: 100%;
  height: 100%;
}

.album-modal-media-stage {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.album-modal-img.is-hero-hidden {
  opacity: 0;
}

.left-arrow,
.right-arrow {
  left: 18px;
  top: 50%;
  transform: translateY(-50%);
  border: 0;
  padding: 0;
  border-radius: 50%;
  position: absolute;
  height: 32px;
  width: 32px;
  z-index: 2;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: rgba(0, 0, 0, 0.72);
  cursor: pointer;
  opacity: 0;
  transition:
    opacity 180ms var(--ease-out),
    background-color 160ms ease,
    transform 150ms var(--ease-out);

  &:active {
    transform: translateY(-50%) scale(0.92);
  }
}

.right-arrow {
  left: unset;
  right: 18px;
}

@media (hover: hover) and (pointer: fine) {
  .album-modal-slider-container:hover {
    .left-arrow,
    .right-arrow {
      opacity: 0.82;
    }
  }

  .left-arrow:hover,
  .right-arrow:hover {
    opacity: 1 !important;
    background-color: rgba(0, 0, 0, 0.88);
  }
}

.swiper-wrapper {
  transition-timing-function: cubic-bezier(0.76, 0.09, 0.215, 1);
}

@media (max-width: 768px) {
  .album-modal-slider-item {
    box-sizing: border-box;
    padding-top: calc(env(safe-area-inset-top, 0px) + 12px);
    padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 84px);
  }

  .mobile-zoom-active {
    overflow: visible;

    .album-modal-slider,
    :deep(.swiper),
    :deep(.swiper-wrapper),
    :deep(.swiper-slide),
    .album-modal-slider-item {
      overflow: visible;
    }
  }

  .left-arrow,
  .right-arrow {
    display: none;
  }

  .album-modal-slider-container :deep(.swiper-slide-zoomed) {
    cursor: grab;
  }
}
</style>
