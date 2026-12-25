<template>
  <div
    ref="scrollWrapperRef"
    class="scroll-wrapper"
    :class="{ 'scroll-locked': !isMobile && isAnyModalOpen }"
    @scroll="handleScroll"
  >
    <mobile-banner-brand v-if="isMobile" />
    <full-screen-banner v-if="isMobile" />
    <desktop-banner v-else />
    <div class="gallery-content-sheet">
      <mobile-month-tabs v-if="isMobile" />
      <image-list />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, watch, onUnmounted } from 'vue';
import ImageList from './image-list.vue';
import FullScreenBanner from './full-screen-banner.vue';
import DesktopBanner from './desktop-banner.vue';
import MobileBannerBrand from './mobile-banner-brand.vue';
import { useAlbumStore } from '@/store/album';
import { useAppStore } from '@/store';
import { storeToRefs } from 'pinia';
import { throttle } from 'lodash-es';
import { useScrollOffset } from '@/composables/useScrollOffset';
import { useScrollParallax } from '@/composables/useScrollParallax';
import MobileMonthTabs from './mobile-month-tabs.vue';
import { useThemeColor } from '@/composables/useThemeColor';
import { HOME_THEME_COLOR } from '@/utils/browser-theme';

const store = useAlbumStore();
const appStore = useAppStore();
const { isAnyModalOpen } = storeToRefs(appStore);
const { isMobile, scrollOffset } = useScrollOffset();
const scrollWrapperRef = ref<HTMLElement | null>(null);

useThemeColor(computed(() => (isMobile.value ? '' : HOME_THEME_COLOR)));
useScrollParallax({
  scrollContainerRef: scrollWrapperRef,
  isMobile,
  isPaused: isAnyModalOpen,
  contentTrigger: computed(() => store.albums.length),
});

const handleScroll = throttle(() => {
  const imageItems = document.querySelectorAll(
    '.masonry-column:first-of-type .image-box'
  );
  let activeImage: Element | null = null;

  let low = 0;
  let high = imageItems.length - 1;
  let candidateIndex = -1;

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    const rect = imageItems[mid].getBoundingClientRect();

    if (rect.top > scrollOffset.value) {
      high = mid - 1;
    } else if (rect.top < 0) {
      low = mid + 1;
    } else {
      candidateIndex = mid;
      high = mid - 1;
    }
  }

  if (candidateIndex !== -1) {
    activeImage = imageItems[candidateIndex];
  }

  if (activeImage) {
    const year = activeImage.getAttribute('data-year');
    const month = activeImage.getAttribute('data-month');
    if (year && month) {
      store.setActiveDate(parseInt(year), parseInt(month));
    }
  }
}, 200);

// 响应式管理 window scroll 监听（支持窗口 resize 切换断点）
watch(
  isMobile,
  (mobile) => {
    if (mobile) {
      window.addEventListener('scroll', handleScroll);
    } else {
      window.removeEventListener('scroll', handleScroll);
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
});
</script>

<style lang="less">
@safe-area-bottom: env(safe-area-inset-bottom, 0px);

.scroll-wrapper {
  width: 100%;
  height: 100%;
  overflow-y: auto;

  &.scroll-locked {
    overflow-y: hidden;
  }
}

.fade-in {
  animation: fade-in 1s ease-in 0s backwards;
}

@keyframes fade-in {
  0% {
    opacity: 0;
    visibility: hidden;
  }

  100% {
    opacity: 1;
    visibility: visible;
  }
}

.gallery-content-sheet {
  display: contents;
}

@media (max-width: 768px) {
  .scroll-wrapper {
    position: relative;
    height: auto;
    overflow-y: unset;
    box-sizing: border-box;
  }

  .gallery-content-sheet {
    display: block;
    position: relative;
    z-index: 2;
    min-height: 100dvh;
    background-color: #f7f5f0;
    padding-bottom: calc(@safe-area-bottom + 72px);
    box-sizing: border-box;
    box-shadow: 0 -10px 28px rgba(24, 20, 15, 0.16);
  }
}
</style>
