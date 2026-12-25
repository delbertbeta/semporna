<!-- src/components/mobile-month-tabs.vue -->
<template>
  <div ref="sentinelRef" class="mobile-tabs-sentinel" aria-hidden="true" />
  <div
    class="mobile-month-tabs-slot"
    :class="{ 'has-months': Boolean(activeTimelineItem) }"
  >
    <div
      v-show="!isAnyModalOpen"
      class="mobile-month-tabs"
      :class="{ 'is-docked': isDocked }"
    >
    <div class="tabs-top-row">
      <button
        type="button"
        class="dock-brand"
        :class="{ visible: isDocked }"
        :tabindex="isDocked ? 0 : -1"
        aria-label="返回顶部"
        @click="scrollToTop"
      >
        <img
          class="dock-brand-logo"
          src="../assets/img/logo.png"
          alt="Delbert & Shyrii logo"
        />
      </button>

      <div class="year-tabs" ref="yearTabsRef">
        <div
          v-show="yearIndicator.visible"
          class="year-indicator"
          :style="{
            width: `${yearIndicator.width}px`,
            transform: `translate3d(${yearIndicator.left}px, 0, 0)`,
          }"
          aria-hidden="true"
        />
        <button
          v-for="item in timelineData"
          :key="item.year"
          type="button"
          class="year-tab"
          :class="{ active: activeYear === item.year }"
          @click="toggleYear(item.year)"
        >
          {{ item.year }}
        </button>
      </div>
    </div>

    <transition name="month-slide">
      <div
        v-if="activeTimelineItem"
        class="month-tabs"
        ref="monthTabsRef"
      >
        <div
          v-show="monthIndicator.visible"
          class="month-indicator"
          :style="{
            width: `${monthIndicator.width}px`,
            transform: `translate3d(${monthIndicator.left}px, 0, 0)`,
          }"
          aria-hidden="true"
        />
        <button
          v-for="month in activeTimelineItem.months"
          :key="month"
          type="button"
          class="month-tab"
          :class="{ active: activeMonth === month }"
          @click="toggleMonth(activeTimelineItem.year, month)"
        >
          {{ month }} 月
        </button>
      </div>
    </transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useAppStore } from '@/store';
import { useAlbumStore } from '@/store/album';
import { useScrollOffset } from '@/composables/useScrollOffset';

const appStore = useAppStore();
const { isAnyModalOpen } = storeToRefs(appStore);
const albumStore = useAlbumStore();
const { albums, activeYear, activeMonth } = storeToRefs(albumStore);
const { setActiveDate } = albumStore;
const { scrollOffset } = useScrollOffset();

const sentinelRef = ref<HTMLElement | null>(null);
const yearTabsRef = ref<HTMLElement | null>(null);
const monthTabsRef = ref<HTMLElement | null>(null);
const isDocked = ref(false);

const yearIndicator = reactive({ left: 0, width: 0, visible: false });
const monthIndicator = reactive({ left: 0, width: 0, visible: false });

let dockObserver: IntersectionObserver | null = null;

const timelineData = computed(() => {
  const yearMap: Record<number, Set<number>> = {};

  albums.value.forEach((album) => {
    const date = new Date(album.date);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    if (!yearMap[year]) {
      yearMap[year] = new Set();
    }

    yearMap[year].add(month);
  });

  return Object.keys(yearMap)
    .map((yearStr) => {
      const year = Number(yearStr);
      const months = Array.from(yearMap[year]).sort((a, b) => a - b);
      return { year, months };
    })
    .sort((a, b) => b.year - a.year);
});

const activeTimelineItem = computed(() =>
  timelineData.value.find((item) => item.year === activeYear.value) ?? null
);

const syncIndicators = () => {
  const activeYearEl = yearTabsRef.value?.querySelector(
    '.year-tab.active'
  ) as HTMLElement | null;
  if (activeYearEl) {
    yearIndicator.left = activeYearEl.offsetLeft;
    yearIndicator.width = activeYearEl.offsetWidth;
    yearIndicator.visible = true;
  } else {
    yearIndicator.visible = false;
  }

  const activeMonthEl = monthTabsRef.value?.querySelector(
    '.month-tab.active'
  ) as HTMLElement | null;
  if (activeMonthEl) {
    monthIndicator.left = activeMonthEl.offsetLeft;
    monthIndicator.width = activeMonthEl.offsetWidth;
    monthIndicator.visible = true;
  } else {
    monthIndicator.visible = false;
  }
};

watch(
  timelineData,
  (newTimelineData) => {
    if (newTimelineData.length > 0 && activeYear.value === null) {
      const latestYear = newTimelineData[0].year;
      const latestMonth = newTimelineData[0].months[0];
      setActiveDate(latestYear, latestMonth);
    }
    void nextTick(syncIndicators);
  },
  { immediate: true }
);

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const scrollToImage = (year: number, month: number) => {
  const target = document.querySelector(
    `.image-box[data-year='${year}'][data-month='${month}']`
  ) as HTMLElement | null;

  if (!target) return;

  window.scrollTo({
    top: target.getBoundingClientRect().top + window.scrollY - scrollOffset.value,
    behavior: 'smooth',
  });
};

const toggleYear = (year: number) => {
  if (activeYear.value === year) return;

  const yearData = timelineData.value.find((item) => item.year === year);
  if (!yearData || yearData.months.length === 0) return;

  const month = yearData.months[0];
  setActiveDate(year, month);
  scrollToImage(year, month);
};

const toggleMonth = (year: number, month: number) => {
  setActiveDate(year, month);
  scrollToImage(year, month);
};

watch([activeYear, activeMonth], async () => {
  await nextTick();
  syncIndicators();

  const activeYearTab = yearTabsRef.value?.querySelector(
    '.year-tab.active'
  ) as HTMLElement | null;
  const activeMonthTab = monthTabsRef.value?.querySelector(
    '.month-tab.active'
  ) as HTMLElement | null;

  activeYearTab?.scrollIntoView({
    behavior: 'smooth',
    inline: 'center',
    block: 'nearest',
  });

  activeMonthTab?.scrollIntoView({
    behavior: 'smooth',
    inline: 'center',
    block: 'nearest',
  });
});

const updateDockedState = () => {
  if (!sentinelRef.value) {
    return;
  }
  isDocked.value =
    window.scrollY > 0 &&
    sentinelRef.value.getBoundingClientRect().top <= 0;
};

watch(
  () => albums.value.length,
  () => {
    void nextTick(updateDockedState);
  }
);

onMounted(() => {
  void nextTick(syncIndicators);
  updateDockedState();
  window.addEventListener('resize', syncIndicators);
  window.addEventListener('scroll', updateDockedState, { passive: true });

  if (sentinelRef.value && typeof IntersectionObserver !== 'undefined') {
    dockObserver = new IntersectionObserver(updateDockedState, {
      threshold: 0,
    });
    dockObserver.observe(sentinelRef.value);
  }
});

onUnmounted(() => {
  window.removeEventListener('resize', syncIndicators);
  window.removeEventListener('scroll', updateDockedState);
  dockObserver?.disconnect();
  dockObserver = null;
});
</script>

<style lang="less" scoped>
.mobile-tabs-sentinel {
  height: 1px;
  width: 100%;
  pointer-events: none;
}

.mobile-month-tabs-slot {
  height: 39px;

  &.has-months {
    height: 71px;
  }
}

.mobile-month-tabs {
  position: static;
  margin: 0;
  border-radius: 0;
  background: transparent;
  border-bottom: 0.5px solid rgba(18, 19, 21, 0.08);
  transition:
    background-color 200ms var(--ease-out),
    border-color 200ms var(--ease-out);

  &.is-docked {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 20;
    background: rgba(245, 243, 240, 0.9);
    border-bottom-color: rgba(18, 19, 21, 0.1);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }
}

.tabs-top-row {
  display: flex;
  align-items: center;
  height: 38px;
  padding: 0 12px;
}

.dock-brand {
  position: relative;
  flex: 0 0 auto;
  max-width: 0;
  opacity: 0;
  margin-right: 0;
  padding: 0;
  overflow: hidden;
  border: none;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  pointer-events: none;
  touch-action: manipulation;
  transform: scale(0.75);
  transition:
    max-width 260ms var(--ease-out),
    margin-right 260ms var(--ease-out),
    padding-right 260ms var(--ease-out),
    opacity 200ms var(--ease-out),
    transform 240ms var(--ease-out);

  &::after {
    content: '';
    position: absolute;
    right: 0;
    top: 50%;
    width: 1px;
    height: 14px;
    transform: translateY(-50%);
    background: rgba(18, 19, 21, 0.12);
    opacity: 0;
    transition: opacity 200ms var(--ease-out);
  }

  &.visible {
    max-width: 34px;
    margin-right: 8px;
    padding-right: 8px;
    opacity: 1;
    pointer-events: auto;
    transform: scale(1);

    &::after {
      opacity: 1;
    }
  }

  &.visible:active {
    transform: scale(0.9);
  }
}

.dock-brand-logo {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  flex: 0 0 auto;
}

.year-tabs,
.month-tabs {
  position: relative;
  display: flex;
  align-items: center;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.year-tabs {
  flex: 1 1 auto;
  min-width: 0;
  gap: 4px;
  padding: 2px 0;
}

.month-tabs {
  height: 32px;
  gap: 6px;
  padding: 0 12px;
  border-top: 0.5px solid rgba(18, 19, 21, 0.06);
}

.year-indicator {
  position: absolute;
  top: 50%;
  left: 0;
  height: 24px;
  margin-top: -12px;
  border-radius: 9999px;
  background: rgba(18, 19, 21, 0.09);
  pointer-events: none;
  transition:
    transform 280ms var(--ease-out),
    width 280ms var(--ease-out);
}

.month-indicator {
  position: absolute;
  left: 0;
  bottom: 4px;
  height: 2px;
  border-radius: 9999px;
  background: #121315;
  pointer-events: none;
  transition:
    transform 280ms var(--ease-out),
    width 280ms var(--ease-out);
}

.year-tab,
.month-tab {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
  font-family: inherit;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  touch-action: manipulation;
  transition:
    color 180ms ease,
    transform 120ms var(--ease-out);

  &:active {
    transform: scale(0.94);
  }
}

.year-tab {
  padding: 4px 8px;
  font-size: 12.5px;
  line-height: 1;
  color: rgba(18, 19, 21, 0.42);

  &.active {
    color: #121315;
  }
}

.month-tab {
  padding: 4px 6px;
  font-size: 12px;
  line-height: 1;
  color: rgba(18, 19, 21, 0.42);

  &.active {
    color: #121315;
  }
}

.month-slide-enter-active,
.month-slide-leave-active {
  transition:
    opacity 220ms var(--ease-out),
    max-height 220ms var(--ease-out);
}

.month-slide-enter-from,
.month-slide-leave-to {
  opacity: 0;
  max-height: 0;
}

.month-slide-enter-to,
.month-slide-leave-from {
  opacity: 1;
  max-height: 32px;
}

@media (prefers-reduced-motion: reduce) {
  .year-indicator,
  .month-indicator {
    transition: none;
  }
}
</style>
