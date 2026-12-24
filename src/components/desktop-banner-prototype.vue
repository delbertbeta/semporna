<template>
  <section
    v-if="featuredAlbums.length && activeAlbum"
    class="desktop-banner-prototype full-screen-banner fade-in"
    :class="`variant-${activeVariant}`"
    aria-label="精选相册"
  >
    <!-- Variant 1: Editorial Photobook Spread (directly on the warm gallery wall, no box) -->
    <div v-if="activeVariant === '1'" class="spread-layout">
      <div
        class="spread-photo-stage swiper-slide-active"
        @click="handleOpenAlbum(activeAlbum, $event)"
      >
        <transition name="print-dissolve" mode="out-in">
          <img
            :key="activeAlbum.id"
            class="spread-photo sdr-limit"
            :class="{
              'is-hero-hidden': hiddenSourceKey === `banner:${activeAlbum.id}`,
            }"
            :data-album-banner-id="activeAlbum.id"
            :src="getBannerPosterSrc(activeAlbum)"
            :alt="formatLocation(activeAlbum)"
          />
        </transition>
      </div>

      <div class="spread-aside">
        <div class="spread-editorial">
          <transition name="caption-dissolve" mode="out-in">
            <button
              :key="activeAlbum.id"
              type="button"
              class="spread-text-trigger"
              @click="handleOpenBySelector('.spread-photo-stage', activeAlbum)"
            >
              <div class="spread-date">{{ formatEditorialDate(activeAlbum.date) }}</div>
              <h2 class="spread-title">
                {{ activeAlbum.subArea || activeAlbum.mainArea }}
              </h2>
              <div
                v-if="activeAlbum.mainArea && activeAlbum.subArea"
                class="spread-region"
              >
                {{ activeAlbum.mainArea }}
              </div>
              <span class="spread-open-hint">查看这一期</span>
            </button>
          </transition>
        </div>

        <div
          v-if="featuredAlbums.length > 1"
          class="contact-sheet"
          role="tablist"
          aria-label="精选胶片印样"
        >
          <button
            v-for="(album, idx) in featuredAlbums"
            :key="album.id"
            type="button"
            role="tab"
            class="contact-frame"
            :class="{ active: idx === activeIndex }"
            :aria-selected="idx === activeIndex"
            :aria-label="formatLocation(album)"
            @click="selectSlide(idx)"
          >
            <img
              class="contact-thumb sdr-limit"
              :src="getThumbPosterSrc(album)"
              :alt="formatLocation(album)"
            />
            <span class="contact-index">{{ String(idx + 1).padStart(2, '0') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Variant 2: Museum Wall Print (single matted print + quiet wall plaque below) -->
    <div v-else class="museum-layout">
      <div class="museum-piece">
        <div
          class="museum-mat swiper-slide-active"
          @click="handleOpenAlbum(activeAlbum, $event)"
        >
          <div class="museum-window">
            <transition name="print-dissolve" mode="out-in">
              <img
                :key="activeAlbum.id"
                class="museum-photo sdr-limit"
                :class="{
                  'is-hero-hidden': hiddenSourceKey === `banner:${activeAlbum.id}`,
                }"
                :data-album-banner-id="activeAlbum.id"
                :src="getBannerPosterSrc(activeAlbum)"
                :alt="formatLocation(activeAlbum)"
              />
            </transition>
          </div>
        </div>

        <div class="museum-plaque">
          <transition name="caption-dissolve" mode="out-in">
            <button
              :key="activeAlbum.id"
              type="button"
              class="plaque-caption"
              @click="handleOpenBySelector('.museum-mat', activeAlbum)"
            >
              <span class="plaque-title">{{
                activeAlbum.subArea || activeAlbum.mainArea
              }}</span>
              <span class="plaque-meta">
                <template v-if="activeAlbum.mainArea && activeAlbum.subArea">
                  {{ activeAlbum.mainArea }} ·
                </template>
                {{ dayjs(activeAlbum.date).format('YYYY.MM') }}
              </span>
            </button>
          </transition>

          <div
            v-if="featuredAlbums.length > 1"
            class="plaque-pager"
            aria-label="切换展品"
          >
            <button
              type="button"
              class="plaque-nav-btn"
              aria-label="上一期"
              @click="stepSlide(-1)"
            >
              ‹
            </button>
            <span class="plaque-count">
              {{ activeIndex + 1 }} / {{ featuredAlbums.length }}
            </span>
            <button
              type="button"
              class="plaque-nav-btn"
              aria-label="下一期"
              @click="stepSlide(1)"
            >
              ›
            </button>
          </div>
        </div>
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
          :class="{ active: activeVariant === '1' }"
          @click="setVariant('1')"
        >
          1 · 画册扉页
        </button>
        <button
          type="button"
          class="proto-btn"
          :class="{ active: activeVariant === '2' }"
          @click="setVariant('2')"
        >
          2 · 展厅挂画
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

type BannerVariant = '1' | '2';

const MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const route = useRoute();
const router = useRouter();
const albumStore = useAlbumStore();
const appStore = useAppStore();
const { albums } = storeToRefs(albumStore);
const { isAnyModalOpen, hiddenSourceKey } = storeToRefs(appStore);

const featuredAlbums = computed(() => albums.value.slice(0, 3));

const parseVariant = (value: unknown): BannerVariant => {
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw || '') === '2' ? '2' : '1';
};

const activeVariant = ref<BannerVariant>(parseVariant(route.query.banner));
const activeIndex = ref(0);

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

watch(
  () => featuredAlbums.value.length,
  (len) => {
    if (activeIndex.value >= len) {
      activeIndex.value = 0;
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

const selectSlide = (idx: number) => {
  activeIndex.value = idx;
};

const stepSlide = (delta: number) => {
  const total = featuredAlbums.value.length;
  if (total <= 1) {
    return;
  }
  activeIndex.value = (activeIndex.value + delta + total) % total;
};

const getBannerPosterSrc = (album: AlbumMeta) =>
  getSdrPosterUrl(album.poster, { preferHighResWithCssLimit: true });

const getThumbPosterSrc = (album: AlbumMeta) => getSdrPosterUrl(album.poster);

const formatLocation = (album: AlbumMeta) =>
  [album.mainArea, album.subArea].filter(Boolean).join(' · ');

const formatEditorialDate = (date: string) => {
  const d = dayjs(date);
  return `${MONTHS_EN[d.month()] ?? ''} ${d.format('YYYY')}`.trim();
};

const handleOpenAlbum = (album: AlbumMeta, event: MouseEvent) => {
  const container = event.currentTarget as HTMLElement | null;
  const img = container?.querySelector('img') as HTMLImageElement | null;
  void appStore.openAlbumModal(album, {
    el: img,
    sourceKind: 'banner',
  });
};

const handleOpenBySelector = (selector: string, album: AlbumMeta) => {
  const img = document.querySelector(`${selector} img`) as HTMLImageElement | null;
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
    setVariant(event.key as BannerVariant);
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style lang="less" scoped>
@ease-out: cubic-bezier(0.23, 1, 0.32, 1);
@serif-font: 'Songti SC', 'Noto Serif SC', 'Source Han Serif SC', 'STSong',
  Georgia, 'Times New Roman', serif;

.desktop-banner-prototype {
  box-sizing: border-box;
  margin: 48px 88px 18px 368px;
  position: relative;
}

/* Shared dissolves */
.print-dissolve-enter-active,
.print-dissolve-leave-active {
  transition: opacity 380ms @ease-out;
}

.print-dissolve-enter-from,
.print-dissolve-leave-to {
  opacity: 0;
}

.caption-dissolve-enter-active,
.caption-dissolve-leave-active {
  transition:
    opacity 280ms @ease-out,
    transform 300ms @ease-out;
}

.caption-dissolve-enter-from {
  opacity: 0;
  transform: translateY(5px);
}

.caption-dissolve-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* =========================================================
   Variant 1: Editorial Photobook Spread (Unboxed on the wall)
   ========================================================= */
.spread-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(240px, 1fr);
  gap: clamp(36px, 4.5vw, 68px);
  align-items: end;
  padding: 6px 0 22px;
  border-bottom: 1px solid rgba(74, 64, 52, 0.1);
}

.spread-photo-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 2;
  max-height: clamp(380px, 56vh, 520px);
  background: #23201b;
  border-radius: 2px;
  overflow: hidden;
  cursor: pointer;
  box-shadow:
    0 2px 6px rgba(42, 34, 24, 0.08),
    0 20px 48px rgba(42, 34, 24, 0.13);
}

.spread-photo {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  transform: scale(1);
  transition: transform 640ms @ease-out;

  &.is-hero-hidden {
    opacity: 0;
  }
}

@media (hover: hover) and (pointer: fine) {
  .spread-photo-stage:hover .spread-photo {
    transform: scale(1.016);
  }
}

.spread-aside {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 100%;
  padding: 18px 0 2px;
  box-sizing: border-box;
  gap: 36px;
}

.spread-editorial {
  margin-top: auto;
  margin-bottom: auto;
}

.spread-text-trigger {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
  color: inherit;
  font-family: inherit;
}

.spread-date {
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
  color: #8c8376;
}

.spread-title {
  margin: 14px 0 0;
  font-family: @serif-font;
  font-size: clamp(26px, 2.2vw, 34px);
  font-weight: 500;
  line-height: 1.4;
  letter-spacing: 0.03em;
  color: #24201a;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.spread-region {
  margin-top: 10px;
  font-family: @serif-font;
  font-size: 15px;
  letter-spacing: 0.06em;
  color: #776e62;
}

.spread-open-hint {
  display: inline-block;
  margin-top: 24px;
  padding-bottom: 3px;
  font-family: @serif-font;
  font-size: 13px;
  letter-spacing: 0.1em;
  color: #6f665a;
  border-bottom: 1px solid rgba(74, 64, 52, 0.25);
  transition:
    color 180ms ease,
    border-color 180ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .spread-text-trigger:hover .spread-open-hint {
    color: #24201a;
    border-color: rgba(36, 32, 26, 0.72);
  }
}

.contact-sheet {
  display: flex;
  align-items: flex-end;
  gap: 14px;
}

.contact-frame {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 0 0 6px;
  border: 0;
  background: transparent;
  cursor: pointer;
  opacity: 0.48;
  transition:
    opacity 220ms ease,
    transform 240ms @ease-out;

  &::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 1.5px;
    background: #24201a;
    transform: scaleX(0);
    transform-origin: left center;
    transition: transform 280ms @ease-out;
  }

  &.active {
    opacity: 1;

    &::after {
      transform: scaleX(1);
    }
  }
}

@media (hover: hover) and (pointer: fine) {
  .contact-frame:hover {
    opacity: 0.92;
  }
}

.contact-thumb {
  width: 68px;
  aspect-ratio: 3 / 2;
  display: block;
  object-fit: cover;
  border-radius: 1px;
  background: #23201b;
}

.contact-index {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.12em;
  font-variant-numeric: tabular-nums;
  color: #7c7367;
}

/* =========================================================
   Variant 2: Museum Wall Print (Single Matted Print + Plaque)
   ========================================================= */
.museum-layout {
  padding: 6px 0 22px;
  display: flex;
  justify-content: center;
  border-bottom: 1px solid rgba(74, 64, 52, 0.1);
}

.museum-piece {
  width: 100%;
  max-width: 780px;
}

.museum-mat {
  padding: 18px;
  box-sizing: border-box;
  border-radius: 3px;
  background-color: #faf7f1;
  border: 1px solid rgba(74, 64, 52, 0.12);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 4px 12px rgba(42, 34, 24, 0.06),
    0 22px 54px rgba(42, 34, 24, 0.11);
  cursor: pointer;
}

.museum-window {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  max-height: clamp(340px, 50vh, 450px);
  overflow: hidden;
  background: #23201b;
  box-shadow: inset 0 0 0 1px rgba(42, 34, 24, 0.12);
}

.museum-photo {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  transform: scale(1);
  transition: transform 640ms @ease-out;

  &.is-hero-hidden {
    opacity: 0;
  }
}

@media (hover: hover) and (pointer: fine) {
  .museum-mat:hover .museum-photo {
    transform: scale(1.014);
  }
}

.museum-plaque {
  margin-top: 18px;
  padding: 0 2px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 24px;
}

.plaque-caption {
  min-width: 0;
  display: inline-flex;
  align-items: baseline;
  gap: 12px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: left;
  font-family: inherit;
}

.plaque-title {
  font-family: @serif-font;
  font-size: 16px;
  font-weight: 500;
  letter-spacing: 0.04em;
  color: #24201a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plaque-meta {
  flex-shrink: 0;
  font-size: 12.5px;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  color: #887f73;
}

.plaque-pager {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #7c7367;
}

.plaque-nav-btn {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  font-size: 18px;
  line-height: 1;
  color: #7c7367;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition:
    color 160ms ease,
    transform 160ms @ease-out;

  &:active {
    transform: scale(0.9);
  }
}

@media (hover: hover) and (pointer: fine) {
  .plaque-nav-btn:hover {
    color: #24201a;
  }
}

.plaque-count {
  min-width: 34px;
  text-align: center;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.1em;
  font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: reduce) {
  .spread-photo,
  .museum-photo,
  .contact-frame {
    transition: opacity 180ms ease;
  }

  .spread-photo-stage:hover .spread-photo,
  .museum-mat:hover .museum-photo {
    transform: none;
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
