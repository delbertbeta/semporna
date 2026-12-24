<template>
  <section
    v-if="featuredAlbums.length && activeAlbum"
    class="desktop-banner full-screen-banner fade-in"
    aria-label="精选相册"
  >
    <div
      class="desktop-banner-stage swiper-slide-active"
      @click="handleOpenAlbum(activeAlbum, $event)"
    >
      <transition name="banner-dissolve" mode="out-in">
        <img
          :key="activeAlbum.id"
          class="desktop-banner-photo sdr-limit"
          :class="{
            'is-hero-hidden': hiddenSourceKey === `banner:${activeAlbum.id}`,
          }"
          :data-album-banner-id="activeAlbum.id"
          :src="getBannerPosterSrc(activeAlbum)"
          :alt="formatLocation(activeAlbum)"
        />
      </transition>
    </div>

    <div class="desktop-banner-aside">
      <transition name="banner-caption" mode="out-in">
        <button
          :key="activeAlbum.id"
          type="button"
          class="desktop-banner-caption"
          @click="handleCaptionClick(activeAlbum)"
        >
          <div class="desktop-banner-title">
            {{ activeAlbum.subArea || activeAlbum.mainArea }}
          </div>
          <div class="desktop-banner-meta">
            <template v-if="activeAlbum.mainArea && activeAlbum.subArea">
              {{ activeAlbum.mainArea }} ·
            </template>
            {{ dayjs(activeAlbum.date).format('YYYY.MM') }}
          </div>
        </button>
      </transition>

      <div
        v-if="featuredAlbums.length > 1"
        class="desktop-banner-thumbs"
        role="tablist"
        aria-label="切换精选"
      >
        <button
          v-for="(album, idx) in featuredAlbums"
          :key="album.id"
          type="button"
          role="tab"
          class="desktop-banner-thumb-btn"
          :class="{ active: idx === activeIndex }"
          :aria-selected="idx === activeIndex"
          :aria-label="formatLocation(album)"
          @click="activeIndex = idx"
        >
          <img
            class="desktop-banner-thumb sdr-limit"
            :src="getThumbPosterSrc(album)"
            :alt="formatLocation(album)"
          />
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import dayjs from 'dayjs';
import { AlbumMeta } from '@/typings';
import { useAlbumStore } from '@/store/album';
import { useAppStore } from '@/store';
import { getSdrPosterUrl } from '@/utils/hdr';

const albumStore = useAlbumStore();
const appStore = useAppStore();
const { albums } = storeToRefs(albumStore);
const { hiddenSourceKey } = storeToRefs(appStore);

const featuredAlbums = computed(() => albums.value.slice(0, 3));
const activeIndex = ref(0);

const activeAlbum = computed(
  () => featuredAlbums.value[activeIndex.value] ?? featuredAlbums.value[0] ?? null
);

watch(
  () => featuredAlbums.value.length,
  (len) => {
    if (activeIndex.value >= len) {
      activeIndex.value = 0;
    }
  }
);

const getBannerPosterSrc = (album: AlbumMeta) =>
  getSdrPosterUrl(album.poster, { preferHighResWithCssLimit: true });

const getThumbPosterSrc = (album: AlbumMeta) => getSdrPosterUrl(album.poster);

const formatLocation = (album: AlbumMeta) =>
  [album.mainArea, album.subArea].filter(Boolean).join(' · ');

const handleOpenAlbum = (album: AlbumMeta, event: MouseEvent) => {
  const container = event.currentTarget as HTMLElement | null;
  const img = container?.querySelector('img') as HTMLImageElement | null;
  void appStore.openAlbumModal(album, {
    el: img,
    sourceKind: 'banner',
  });
};

const handleCaptionClick = (album: AlbumMeta) => {
  const img = document.querySelector(
    '.desktop-banner-stage img'
  ) as HTMLImageElement | null;
  void appStore.openAlbumModal(album, {
    el: img,
    sourceKind: 'banner',
  });
};
</script>

<style lang="less" scoped>
@ease-out: cubic-bezier(0.23, 1, 0.32, 1);

.desktop-banner {
  box-sizing: border-box;
  margin: 48px 88px 56px 368px;
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(220px, 1fr);
  gap: clamp(32px, 4vw, 56px);
  align-items: end;
}

.desktop-banner-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 2;
  max-height: clamp(380px, 56vh, 520px);
  background: #23201b;
  border-radius: 3px;
  overflow: hidden;
  cursor: pointer;
  box-shadow: 0 10px 30px rgba(42, 34, 24, 0.1);
}

.desktop-banner-photo {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  transform: scale(1);
  transition: transform 560ms @ease-out;

  &.is-hero-hidden {
    opacity: 0;
  }
}

@media (hover: hover) and (pointer: fine) {
  .desktop-banner-stage:hover .desktop-banner-photo {
    transform: scale(1.015);
  }
}

.desktop-banner-aside {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 24px;
  padding-bottom: 2px;
}

.desktop-banner-caption {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
  font-family: inherit;
}

.desktop-banner-title {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.4;
  color: #24201a;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.desktop-banner-meta {
  margin-top: 6px;
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: #888075;
}

.desktop-banner-thumbs {
  display: flex;
  align-items: center;
  gap: 10px;
}

.desktop-banner-thumb-btn {
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  border-radius: 2px;
  overflow: hidden;
  opacity: 0.4;
  transition:
    opacity 200ms ease,
    transform 220ms @ease-out;

  &.active {
    opacity: 1;
  }
}

@media (hover: hover) and (pointer: fine) {
  .desktop-banner-thumb-btn:hover {
    opacity: 0.85;
  }
}

.desktop-banner-thumb {
  width: 56px;
  aspect-ratio: 3 / 2;
  display: block;
  object-fit: cover;
  background: #23201b;
}

.banner-dissolve-enter-active,
.banner-dissolve-leave-active {
  transition: opacity 320ms @ease-out;
}

.banner-dissolve-enter-from,
.banner-dissolve-leave-to {
  opacity: 0;
}

.banner-caption-enter-active,
.banner-caption-leave-active {
  transition:
    opacity 240ms @ease-out,
    transform 260ms @ease-out;
}

.banner-caption-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

.banner-caption-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .desktop-banner-photo,
  .desktop-banner-thumb-btn {
    transition: opacity 180ms ease;
  }

  .desktop-banner-stage:hover .desktop-banner-photo {
    transform: none;
  }
}
</style>
