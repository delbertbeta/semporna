<template>
  <div
    class="scroll-wrapper"
    :class="{ 'scroll-locked': !isMobile && isAnyModalOpen }"
    @scroll="handleScroll"
  >
    <mobile-banner-brand v-if="isMobile" :variant="mobileBannerVariant" />
    <full-screen-banner v-if="isMobile" :variant="mobileBannerVariant" />
    <desktop-banner v-else />
    <mobile-month-tabs v-if="isMobile" />
    <image-list />
  </div>
</template>

<script lang="ts" setup>
import { computed, watch, onUnmounted } from 'vue';
import ImageList from './image-list.vue';
import FullScreenBanner from './full-screen-banner.vue';
import DesktopBanner from './desktop-banner.vue';
import MobileBannerBrand from './mobile-banner-brand.vue';
import { useAlbumStore } from '@/store/album';
import { useAppStore } from '@/store';
import { storeToRefs } from 'pinia';
import { throttle } from 'lodash-es';
import { useScrollOffset } from '@/composables/useScrollOffset';
import MobileMonthTabs from './mobile-month-tabs.vue';
import { useThemeColor } from '@/composables/useThemeColor';
import { HOME_THEME_COLOR } from '@/utils/browser-theme';
import {
  DEFAULT_MOBILE_BANNER_VARIANT,
  parseMobileBannerVariant,
  usesPaperMobileHeader,
} from '@/utils/mobile-banner';

const store = useAlbumStore();
const appStore = useAppStore();
const { isAnyModalOpen } = storeToRefs(appStore);
const { isMobile, scrollOffset } = useScrollOffset();

const mobileBannerVariant = computed(() =>
  typeof window !== 'undefined'
    ? parseMobileBannerVariant(window.location.search)
    : DEFAULT_MOBILE_BANNER_VARIANT
);

useThemeColor(
  computed(() =>
    isMobile.value && !usesPaperMobileHeader(mobileBannerVariant.value)
      ? ''
      : HOME_THEME_COLOR
  )
);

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

@media (max-width: 768px) {
  .scroll-wrapper {
    position: relative;
    height: auto;
    overflow-y: unset;
    padding-bottom: calc(@safe-area-bottom + 72px);
    box-sizing: border-box;
  }
}
</style>
