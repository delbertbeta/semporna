<template>
  <section
    v-if="featuredAlbums.length"
    class="desktop-banner-prototype full-screen-banner fade-in"
    :class="`variant-${activeVariant.toLowerCase()}`"
    aria-label="精选相册"
  >
    <!-- Variant A: Editorial Exhibition Card (Left pure photo + Right cotton-paper placard) -->
    <div
      v-if="activeVariant === 'A' && activeAlbum"
      class="variant-a-card"
      @mouseenter="isHoveredA = true"
      @mouseleave="isHoveredA = false"
    >
      <div
        class="variant-a-stage swiper-slide-active"
        @click="handleBannerClick(activeAlbum, $event)"
      >
        <transition name="exhibition-fade" mode="out-in">
          <img
            :key="activeAlbum.id"
            class="variant-a-img sdr-limit"
            :class="{
              'is-hero-hidden': hiddenSourceKey === `banner:${activeAlbum.id}`,
            }"
            :data-album-banner-id="activeAlbum.id"
            :src="getBannerPosterSrc(activeAlbum)"
            :alt="formatLocation(activeAlbum)"
          />
        </transition>
      </div>

      <div class="variant-a-placard">
        <div class="placard-top">
          <div class="placard-date">
            <span class="placard-year">{{
              dayjs(activeAlbum.date).format('YYYY')
            }}</span>
            <span class="placard-sep">/</span>
            <span class="placard-month">{{
              dayjs(activeAlbum.date).format('MM')
            }}</span>
          </div>
          <svg-icon name="stamp-full.min" class="placard-stamp" :width="86" />
        </div>

        <button
          type="button"
          class="placard-body"
          @click="handlePlacardOpen(activeAlbum)"
        >
          <div class="placard-rule" />
          <div class="placard-from">From</div>
          <div v-if="activeAlbum.mainArea" class="placard-main-area">
            {{ activeAlbum.mainArea }}
          </div>
          <div class="placard-sub-area">
            {{ activeAlbum.subArea || activeAlbum.mainArea }}
          </div>
        </button>

        <div class="placard-footer">
          <div class="placard-switcher" role="tablist" aria-label="切换精选">
            <button
              v-for="(album, idx) in featuredAlbums"
              :key="album.id"
              type="button"
              role="tab"
              class="placard-index-btn"
              :class="{ active: idx === activeIndex }"
              :aria-selected="idx === activeIndex"
              @click="selectSlide(idx)"
            >
              <span>{{ String(idx + 1).padStart(2, '0') }}</span>
              <span class="placard-index-track">
                <span
                  v-if="idx === activeIndex"
                  :key="progressKey"
                  class="placard-index-fill"
                  :class="{ paused: isHoveredA || isAnyModalOpen }"
                />
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Variant C: Curated Tabletop Triptych (3 gently tilted Polaroids) -->
    <div v-else-if="activeVariant === 'C'" class="variant-c-tabletop">
      <div
        v-for="(album, idx) in featuredAlbums"
        :key="album.id"
        class="triptych-card swiper-slide-active"
        :class="`triptych-card--${idx}`"
        tabindex="0"
        role="button"
        :aria-label="formatLocation(album)"
        @click="handleTriptychClick(album, $event)"
        @keydown.enter.prevent="handleTriptychClick(album, $event)"
        @keydown.space.prevent="handleTriptychClick(album, $event)"
      >
        <div class="triptych-photo-wrap">
          <img
            class="triptych-img sdr-limit"
            :class="{
              'is-hero-hidden': hiddenSourceKey === `banner:${album.id}`,
            }"
            :data-album-banner-id="album.id"
            :src="getBannerPosterSrc(album)"
            :alt="formatLocation(album)"
          />
        </div>
        <div class="triptych-meta">
          <span class="triptych-location">{{ formatLocation(album) }}</span>
          <span class="triptych-date">{{
            dayjs(album.date).format('YYYY.MM')
          }}</span>
        </div>
        <svg-icon
          v-if="idx === 1"
          name="stamp.min"
          class="triptych-stamp"
          :width="64"
          :height="64"
        />
      </div>
    </div>

    <!-- Floating Prototype Debug Switcher -->
    <teleport to="body">
      <div
        v-show="!isAnyModalOpen"
        class="banner-proto-bar"
        role="group"
        aria-label="Banner 原型切换"
      >
        <span class="proto-tag">DEBUG</span>
        <button
          type="button"
          class="proto-btn"
          :class="{ active: activeVariant === 'A' }"
          @click="setVariant('A')"
        >
          A · 展签头图
        </button>
        <button
          type="button"
          class="proto-btn"
          :class="{ active: activeVariant === 'C' }"
          @click="setVariant('C')"
        >
          C · 散落拍立得
        </button>
      </div>
    </teleport>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import dayjs from 'dayjs';
import { AlbumMeta } from '@/typings';
import { useAlbumStore } from '@/store/album';
import { useAppStore } from '@/store';
import { getSdrPosterUrl } from '@/utils/hdr';

type BannerVariant = 'A' | 'C';

const AUTOPLAY_MS = 8000;

const route = useRoute();
const router = useRouter();
const albumStore = useAlbumStore();
const appStore = useAppStore();
const { albums } = storeToRefs(albumStore);
const { isAnyModalOpen, hiddenSourceKey } = storeToRefs(appStore);

const featuredAlbums = computed(() => albums.value.slice(0, 3));

const parseVariant = (value: unknown): BannerVariant => {
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw || '').toUpperCase() === 'C' ? 'C' : 'A';
};

const activeVariant = ref<BannerVariant>(parseVariant(route.query.banner));
const activeIndex = ref(0);
const isHoveredA = ref(false);
const progressKey = ref(0);
let autoplayTimer: ReturnType<typeof setInterval> | null = null;

const activeAlbum = computed(
  () => featuredAlbums.value[activeIndex.value] ?? featuredAlbums.value[0] ?? null
);

watch(
  () => route.query.banner,
  (val) => {
    if (val !== undefined) {
      activeVariant.value = parseVariant(val);
    }
  }
);

const setVariant = (next: BannerVariant) => {
  activeVariant.value = next;
  void router.replace({
    query: {
      ...route.query,
      banner: next,
    },
  });
};

const stopAutoplay = () => {
  if (autoplayTimer) {
    clearInterval(autoplayTimer);
    autoplayTimer = null;
  }
};

const startAutoplay = () => {
  stopAutoplay();
  if (
    activeVariant.value !== 'A' ||
    featuredAlbums.value.length <= 1 ||
    isHoveredA.value ||
    isAnyModalOpen.value
  ) {
    return;
  }

  autoplayTimer = setInterval(() => {
    activeIndex.value = (activeIndex.value + 1) % featuredAlbums.value.length;
    progressKey.value += 1;
  }, AUTOPLAY_MS);
};

const selectSlide = (idx: number) => {
  activeIndex.value = idx;
  progressKey.value += 1;
  startAutoplay();
};

watch(
  [
    activeVariant,
    isHoveredA,
    isAnyModalOpen,
    () => featuredAlbums.value.length,
  ],
  () => {
    if (activeIndex.value >= featuredAlbums.value.length) {
      activeIndex.value = 0;
    }
    startAutoplay();
  },
  { immediate: true }
);

const getBannerPosterSrc = (album: AlbumMeta) =>
  getSdrPosterUrl(album.poster, { preferHighResWithCssLimit: true });

const formatLocation = (album: AlbumMeta) =>
  [album.mainArea, album.subArea].filter(Boolean).join(' · ');

const handleBannerClick = (album: AlbumMeta, event: MouseEvent) => {
  const container = event.currentTarget as HTMLElement | null;
  const img = container?.querySelector('img') as HTMLImageElement | null;
  void appStore.openAlbumModal(album, {
    el: img,
    sourceKind: 'banner',
  });
};

const handlePlacardOpen = (album: AlbumMeta) => {
  const escapedId =
    typeof CSS !== 'undefined' && CSS.escape && album.id
      ? CSS.escape(String(album.id))
      : album.id;
  const img = escapedId
    ? (document.querySelector(
        `.variant-a-stage img[data-album-banner-id="${escapedId}"]`
      ) as HTMLImageElement | null)
    : null;
  void appStore.openAlbumModal(album, {
    el: img,
    sourceKind: 'banner',
  });
};

const handleTriptychClick = (album: AlbumMeta, event: Event) => {
  const card = event.currentTarget as HTMLElement | null;
  const img = card?.querySelector('img') as HTMLImageElement | null;
  void appStore.openAlbumModal(album, {
    el: img,
    sourceKind: 'banner',
  });
};

const handleKeydown = (event: KeyboardEvent) => {
  if (isAnyModalOpen.value) {
    return;
  }
  const target = event.target as HTMLElement | null;
  if (
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable)
  ) {
    return;
  }
  if (event.altKey && (event.key === '1' || event.key === '2')) {
    setVariant(event.key === '1' ? 'A' : 'C');
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  stopAutoplay();
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

@ease-out: cubic-bezier(0.23, 1, 0.32, 1);

.desktop-banner-prototype {
  box-sizing: border-box;
  margin: 44px 88px 0 368px;
  position: relative;
}

/* =========================================================
   Variant A: Exhibition Placard Card
   ========================================================= */
.variant-a-card {
  display: flex;
  height: clamp(410px, 55vh, 500px);
  border-radius: 8px;
  overflow: hidden;
  background-color: #f8f5ee;
  border: 1px solid rgba(84, 72, 56, 0.12);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.84),
    0 2px 6px rgba(42, 34, 24, 0.08),
    0 18px 42px rgba(42, 34, 24, 0.1);
}

.variant-a-stage {
  position: relative;
  flex: 1 1 65%;
  min-width: 0;
  height: 100%;
  background: #1f1e1c;
  overflow: hidden;
  cursor: pointer;
}

.variant-a-img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  transform: scale(1);
  transition: transform 520ms @ease-out;

  &.is-hero-hidden {
    opacity: 0;
  }
}

@media (hover: hover) and (pointer: fine) {
  .variant-a-stage:hover .variant-a-img {
    transform: scale(1.018);
  }
}

.exhibition-fade-enter-active,
.exhibition-fade-leave-active {
  transition:
    opacity 320ms @ease-out,
    transform 360ms @ease-out;
}

.exhibition-fade-enter-from {
  opacity: 0;
  transform: scale(1.018);
}

.exhibition-fade-leave-to {
  opacity: 0;
}

.variant-a-placard {
  position: relative;
  flex: 0 0 clamp(270px, 34%, 350px);
  padding: 28px 30px 26px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  color: #23201b;
  background-color: #f8f5ee;
  background-image:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E"),
    linear-gradient(160deg, #fbf9f4 0%, #f7f3eb 55%, #f2ece0 100%);

  &::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 18px;
    pointer-events: none;
    background: linear-gradient(
      90deg,
      rgba(46, 38, 28, 0.1) 0%,
      rgba(46, 38, 28, 0.03) 40%,
      rgba(46, 38, 28, 0) 100%
    );
  }
}

.placard-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.placard-date {
  display: flex;
  align-items: baseline;
  gap: 4px;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  padding-top: 6px;
}

.placard-year {
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: #23201b;
}

.placard-sep {
  font-size: 16px;
  color: rgba(97, 138, 84, 0.65);
}

.placard-month {
  font-size: 20px;
  font-weight: 600;
  color: @ui-color-primary;
}

.placard-stamp {
  flex-shrink: 0;
  opacity: 0.88;
}

.placard-body {
  text-align: left;
  background: transparent;
  border: 0;
  padding: 0;
  margin: auto 0;
  cursor: pointer;
  color: inherit;
  font-family: inherit;
}

.placard-rule {
  width: 36px;
  height: 1.5px;
  background: rgba(97, 138, 84, 0.52);
  margin-bottom: 14px;
}

.placard-from {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: @ui-color-secondary;
}

.placard-main-area {
  margin-top: 6px;
  font-size: 14px;
  font-weight: 600;
  color: rgba(43, 78, 32, 0.85);
}

.placard-sub-area {
  margin-top: 4px;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.3;
  color: #23201b;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.placard-footer {
  padding-top: 18px;
  border-top: 1px solid rgba(84, 72, 56, 0.12);
}

.placard-switcher {
  display: flex;
  align-items: center;
  gap: 14px;
}

.placard-index-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 4px 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: rgba(84, 72, 56, 0.42);
  transition: color 180ms ease;

  &.active {
    color: @ui-color-primary;
  }
}

@media (hover: hover) and (pointer: fine) {
  .placard-index-btn:hover {
    color: #23201b;
  }
}

.placard-index-track {
  position: relative;
  width: 100%;
  height: 2px;
  border-radius: 1px;
  background: rgba(84, 72, 56, 0.14);
  overflow: hidden;
}

.placard-index-fill {
  position: absolute;
  inset: 0;
  background: @ui-color-secondary;
  transform-origin: left center;
  animation: placard-progress 8s linear forwards;

  &.paused {
    animation-play-state: paused;
  }
}

@keyframes placard-progress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

/* =========================================================
   Variant C: Curated Tabletop Triptych
   ========================================================= */
.variant-c-tabletop {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 26px;
  align-items: center;
  padding: 20px 6px 26px;
}

.triptych-card {
  position: relative;
  cursor: pointer;
  border-radius: 7px;
  padding: 14px 14px 46px;
  box-sizing: border-box;
  background-color: #f8f5ef;
  border: 1px solid rgba(68, 58, 46, 0.09);
  box-shadow:
    0 4px 12px rgba(46, 38, 28, 0.08),
    0 16px 36px rgba(46, 38, 28, 0.08);
  outline: none;
  z-index: 1;
  transition:
    transform 340ms @ease-out,
    opacity 240ms ease,
    box-shadow 320ms @ease-out;
}

.triptych-card--0 {
  transform: translateY(10px) rotate(-2.4deg);
}

.triptych-card--1 {
  z-index: 2;
  transform: translateY(-8px) rotate(0.6deg) scale(1.03);
  box-shadow:
    0 6px 16px rgba(46, 38, 28, 0.1),
    0 22px 46px rgba(46, 38, 28, 0.11);
}

.triptych-card--2 {
  transform: translateY(12px) rotate(2.2deg);
}

.triptych-photo-wrap {
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 2px;
  background: #23201b;
}

.triptych-img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;

  &.is-hero-hidden {
    opacity: 0;
  }
}

.triptych-meta {
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 0;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.triptych-location {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 600;
  color: rgba(43, 78, 32, 0.86);
}

.triptych-date {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.03em;
  color: rgba(97, 138, 84, 0.85);
}

.triptych-stamp {
  position: absolute;
  right: -4px;
  top: -6px;
  opacity: 0.62;
  pointer-events: none;
}

@media (hover: hover) and (pointer: fine) {
  .variant-c-tabletop:hover .triptych-card:not(:hover) {
    opacity: 0.86;
  }

  .triptych-card:hover {
    z-index: 5;
    opacity: 1;
    transform: translateY(-10px) rotate(0deg) scale(1.035);
    box-shadow:
      0 12px 26px rgba(46, 38, 28, 0.14),
      0 28px 58px rgba(46, 38, 28, 0.12);
  }
}

.triptych-card:focus-visible {
  z-index: 5;
  transform: translateY(-10px) rotate(0deg) scale(1.035);
  box-shadow:
    0 0 0 2px rgba(43, 78, 32, 0.48),
    0 16px 36px rgba(46, 38, 28, 0.14);
}

@media (prefers-reduced-motion: reduce) {
  .variant-a-img,
  .triptych-card {
    transition: opacity 180ms ease;
  }

  .triptych-card:hover {
    transform: none;
  }

  .placard-index-fill {
    animation: none;
  }
}
</style>

<style lang="less">
.banner-proto-bar {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 90;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 6px 5px 12px;
  border-radius: 9999px;
  background: rgba(28, 25, 22, 0.88);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.12),
    0 10px 30px rgba(0, 0, 0, 0.24);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.proto-tag {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.56);
  margin-right: 4px;
}

.proto-btn {
  border: 0;
  border-radius: 9999px;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  color: rgba(255, 255, 255, 0.72);
  background: transparent;
  transition:
    background-color 160ms ease,
    color 160ms ease;

  &.active {
    background: #f8f5ef;
    color: #23201b;
  }

  &:not(.active):hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.1);
  }
}
</style>
