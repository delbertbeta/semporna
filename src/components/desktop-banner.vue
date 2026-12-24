<template>
  <section
    v-if="featuredAlbums.length && activeAlbum"
    class="desktop-banner full-screen-banner fade-in"
    aria-roledescription="carousel"
    aria-label="精选相册"
    @keydown.left.prevent="stepSlide(-1)"
    @keydown.right.prevent="stepSlide(1)"
  >
    <div class="accordion-track">
      <div
        v-for="(album, idx) in featuredAlbums"
        :key="album.id"
        class="accordion-panel"
        :class="{
          'is-open swiper-slide-active': idx === activeIndex,
          'is-slim': idx !== activeIndex,
        }"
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
          :data-album-banner-id="album.id"
          :src="getBannerPosterSrc(album)"
          :alt="formatLocation(album)"
        />
        <div class="panel-slim-scrim" aria-hidden="true" />
        <span class="panel-slim-label" aria-hidden="true">
          {{ album.subArea || album.mainArea }}
        </span>
      </div>
    </div>

    <div class="accordion-footer">
      <transition name="caption-fade" mode="out-in">
        <button
          :key="activeAlbum.id"
          type="button"
          class="accordion-caption"
          @click="handleOpenActive(activeAlbum)"
        >
          <span class="caption-title">{{
            activeAlbum.subArea || activeAlbum.mainArea
          }}</span>
          <span class="caption-meta">
            <template v-if="activeAlbum.mainArea && activeAlbum.subArea">
              {{ activeAlbum.mainArea }} ·
            </template>
            {{ dayjs(activeAlbum.date).format('YYYY.MM') }}
          </span>
        </button>
      </transition>

      <div v-if="featuredAlbums.length > 1" class="accordion-controls">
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
import { computed, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import dayjs from 'dayjs';
import { ChevronLeftIcon, ChevronRightIcon } from '@animateicons/vue/lucide';
import { AlbumMeta } from '@/typings';
import { useAlbumStore } from '@/store/album';
import { useAppStore } from '@/store';
import { getSdrPosterUrl } from '@/utils/hdr';

const albumStore = useAlbumStore();
const appStore = useAppStore();
const { albums } = storeToRefs(albumStore);
const { hiddenSourceKey } = storeToRefs(appStore);

const featuredAlbums = computed(() => albums.value.slice(0, 5));
const activeIndex = ref(0);
const hasInitializedIndex = ref(false);

watch(
  () => featuredAlbums.value.length,
  (len) => {
    if (len === 0) {
      return;
    }
    if (!hasInitializedIndex.value) {
      activeIndex.value = Math.floor(len / 2);
      hasInitializedIndex.value = true;
      return;
    }
    if (activeIndex.value >= len) {
      activeIndex.value = len - 1;
    }
  },
  { immediate: true }
);

const activeAlbum = computed(
  () => featuredAlbums.value[activeIndex.value] ?? featuredAlbums.value[0] ?? null
);

const getBannerPosterSrc = (album: AlbumMeta) =>
  getSdrPosterUrl(album.poster, { preferHighResWithCssLimit: true });

const formatLocation = (album: AlbumMeta) =>
  [album.mainArea, album.subArea].filter(Boolean).join(' · ');

const stepSlide = (delta: number) => {
  const total = featuredAlbums.value.length;
  if (total <= 1) {
    return;
  }
  activeIndex.value = (activeIndex.value + delta + total) % total;
};

const handlePanelClick = (album: AlbumMeta, idx: number, event: Event) => {
  if (idx !== activeIndex.value) {
    activeIndex.value = idx;
    return;
  }
  const panel = event.currentTarget as HTMLElement | null;
  const img = panel?.querySelector('img') as HTMLImageElement | null;
  void appStore.openAlbumModal(album, {
    el: img,
    sourceKind: 'banner',
  });
};

const handleOpenActive = (album: AlbumMeta) => {
  const img = document.querySelector(
    '.accordion-panel.is-open img'
  ) as HTMLImageElement | null;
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
  margin: 40px 88px 48px 368px;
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
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
  background: #23201b;
  outline: none;
  flex: 0 0 64px;
  min-width: 64px;
  transition:
    flex-grow 520ms @glide-ease,
    box-shadow 420ms @glide-ease;

  &.is-slim {
    flex-grow: 0;
    box-shadow: 0 2px 8px rgba(42, 34, 24, 0.06);
  }

  &.is-open {
    flex-grow: 1;
    box-shadow:
      0 4px 12px rgba(42, 34, 24, 0.08),
      0 18px 42px rgba(42, 34, 24, 0.11);
  }

  &:focus-visible {
    box-shadow: 0 0 0 2px rgba(43, 78, 32, 0.55);
  }
}

.panel-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  transform: scale(1.04);
  filter: brightness(0.76) saturate(0.82);
  transition:
    transform 560ms @glide-ease,
    filter 420ms @glide-ease,
    opacity 180ms ease;

  &.is-hero-hidden {
    opacity: 0;
  }
}

.accordion-panel.is-open .panel-photo {
  transform: scale(1);
  filter: brightness(1) saturate(1);
}

.panel-slim-scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    to top,
    rgba(24, 21, 18, 0.58) 0%,
    rgba(24, 21, 18, 0.14) 42%,
    rgba(24, 21, 18, 0.04) 100%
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
  transform: translateX(-50%) rotate(180deg);
  writing-mode: vertical-rl;
  max-height: 55%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
  pointer-events: none;
  opacity: 0.92;
  transition: opacity 200ms ease;
}

.accordion-panel.is-open .panel-slim-label {
  opacity: 0;
}

@media (hover: hover) and (pointer: fine) {
  .accordion-panel.is-slim:hover {
    .panel-photo {
      filter: brightness(0.9) saturate(0.96);
      transform: scale(1.07);
    }

    .panel-slim-label {
      opacity: 1;
    }
  }

  .accordion-panel.is-open:hover .panel-photo {
    transform: scale(1.014);
  }
}

.accordion-footer {
  margin-top: 14px;
  padding: 0 2px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.accordion-caption {
  min-width: 0;
  display: inline-flex;
  align-items: baseline;
  gap: 10px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: left;
  font-family: inherit;
}

.caption-title {
  font-size: 15px;
  font-weight: 700;
  color: #24201a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.caption-meta {
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: #857d72;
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

.caption-fade-enter-active,
.caption-fade-leave-active {
  transition:
    opacity 200ms @glide-ease,
    transform 220ms @glide-ease;
}

.caption-fade-enter-from {
  opacity: 0;
  transform: translateY(3px);
}

.caption-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .accordion-panel,
  .panel-photo,
  .panel-slim-scrim,
  .panel-slim-label {
    transition: opacity 160ms ease;
  }
}
</style>
