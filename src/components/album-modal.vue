<template>
  <!-- 移动端 -->
  <mobile-modal-wrapper
    v-if="isMobile"
    :visible="showAlbumModal"
    :loading="loading"
  >
    <div
      class="album-modal-mobile"
      :class="{
        'mobile-info-expanded': isExpanded,
        'mobile-photo-zoomed': isMobilePhotoZoomed,
      }"
      :style="{
        '--mobile-info-panel-height': isExpanded
          ? 'clamp(280px, 34vh, 360px)'
          : '0px',
      }"
    >
      <!-- 照片 Swiper（始终全屏，cover 模式） -->
      <div class="mobile-photo-area">
        <album-modal-slider
          v-if="albumDetail?.photos?.length"
          :key="albumSliderKey"
          :album="albumDetail"
          :cover="false"
          :live-photo-muted="livePhotoMuted"
          :live-photo-autoplay="livePhotoAutoplay"
          :live-photo-play-signal="livePhotoPlaySignal"
          @slideChange="handleSlideChange"
          @image-loading-state="handleImageLoadingState"
          @zoom-state-change="handleMobileZoomStateChange"
          @live-photo-playing-change="handleLivePhotoPlayingChange"
        />

        <!-- 顶部栏 -->
        <div class="mobile-top-bar">
          <span class="mobile-top-location">
            {{ displayAlbum?.mainArea }}
            <template v-if="displayAlbum?.subArea">
              · {{ displayAlbum.subArea }}
            </template>
            <template v-if="displayAlbum?.date">
              ·
              {{
                new Date(displayAlbum.date).toLocaleDateString('zh-CN', {
                  year: 'numeric',
                  month: '2-digit',
                })
              }}
            </template>
          </span>
          <div class="mobile-top-actions">
            <button
              v-if="isCurrentPhotoLivePhoto"
              class="mobile-live-photo-btn"
              :class="{
                active: showMobileLivePanel,
                playing: isLivePhotoPlaying,
              }"
              type="button"
              aria-label="实况照片设置"
              @click.stop="toggleMobileLivePanel"
            >
              <live-photo-icon :size="16" :playing="isLivePhotoPlaying" />
            </button>
            <button
              class="mobile-info-btn"
              :class="{ active: showMobileExif }"
              type="button"
              aria-label="照片 EXIF 信息"
              @click.stop="toggleMobileExif"
              @mouseenter="mobileInfoIconRef?.startAnimation()"
              @mouseleave="mobileInfoIconRef?.stopAnimation()"
            >
              <InfoIcon ref="mobileInfoIconRef" :size="16" />
            </button>
            <button
              class="mobile-close-btn"
              type="button"
              aria-label="关闭相册"
              @click="handleCloseModal"
              @mouseenter="mobileCloseIconRef?.startAnimation()"
              @mouseleave="mobileCloseIconRef?.stopAnimation()"
            >
              <XIcon ref="mobileCloseIconRef" :size="16" />
            </button>
          </div>
        </div>

        <transition name="mobile-popover-fade">
          <div
            v-if="showMobileLivePanel && isCurrentPhotoLivePhoto"
            class="mobile-exif-overlay"
            @click="closeMobileLivePanel"
          >
            <div class="mobile-exif-popover" @click.stop>
              <album-live-photo-panel
                mobile
                :muted="livePhotoMuted"
                :autoplay="livePhotoAutoplay"
                :playing="isLivePhotoPlaying"
                @replay="handleLivePhotoReplay"
                @update:muted="livePhotoMuted = $event"
                @update:autoplay="livePhotoAutoplay = $event"
                @close="closeMobileLivePanel"
              />
            </div>
          </div>
        </transition>

        <transition name="mobile-popover-fade">
          <div
            v-if="showMobileExif"
            class="mobile-exif-overlay"
            @click="closeMobileExif"
          >
            <div class="mobile-exif-popover" @click.stop>
              <album-exif-panel
                mobile
                :photo="currentPhoto"
                @close="closeMobileExif"
              />
            </div>
          </div>
        </transition>

        <!-- 进度条 -->
        <div class="mobile-progress-bar">
          <div
            v-for="(photo, idx) in albumDetail?.photos || []"
            :key="photo.id"
            class="mobile-progress-segment"
            :class="{
              viewed: idx < currentSlideIndexMobile,
              current: idx === currentSlideIndexMobile,
            }"
          />
        </div>

        <transition name="hdr-badge-fade">
          <span
            v-if="showHdrBadge"
            v-show="!isImageLoading"
            class="hdr-badge mobile-hdr-badge"
            aria-label="HDR 照片"
          >
            HDR
          </span>
        </transition>
      </div>

      <!-- Peek 栏（沉浸状态时显示，展开后隐藏） -->
      <div
        v-if="!isExpanded"
        ref="peekRef"
        class="mobile-peek-strip"
        @click.self="isExpanded = true"
      >
        <div class="peek-handle" />
        <div class="peek-content">
          <span class="peek-title">
            {{ currentPhoto?.title || displayAlbum?.mainArea }}
          </span>
        </div>
      </div>

      <!-- 展开状态：信息面板 -->
      <transition name="info-slide">
        <div v-if="isExpanded" ref="infoPanelRef" class="mobile-info-panel">
          <div class="peek-handle" @click="isExpanded = false" />
          <div class="mobile-info-scroll">
            <svg-icon
              name="stamp-full.min"
              class="mobile-stamp-full"
              :width="104"
            />
            <div class="mobile-info-title">{{ currentPhoto?.title }}</div>
          </div>
          <div class="mobile-info-desc-scroll">
            <div class="mobile-info-desc">{{ currentPhoto?.description }}</div>
          </div>
        </div>
      </transition>
    </div>
  </mobile-modal-wrapper>

  <!-- 桌面端 -->
  <modal
    v-else
    @close="handleCloseModal"
    :visible="showAlbumModal"
    :loading="loading"
    hero-mode
    :hero-active="isHeroTransitionActive"
    :hero-flipping="heroPhase === 'entering'"
    :hero-opening="isHeroOpening"
    :hero-leaving="isHeroLeaving"
    size="large"
  >
    <div class="album-modal">
      <div class="image-container">
        <transition name="hdr-badge-fade">
          <span
            v-if="showHdrBadge"
            v-show="!isImageLoading && !isHeroOpening"
            class="hdr-badge desktop-hdr-badge"
            aria-label="HDR 照片"
          >
            HDR
          </span>
        </transition>
        <album-modal-toolbar
          v-show="!isImageLoading && !isHeroOpening"
          :photo="currentPhoto"
          :live-photo-muted="livePhotoMuted"
          :live-photo-autoplay="livePhotoAutoplay"
          :live-photo-playing="isLivePhotoPlaying"
          @full-screen-click="handleFullScreenClick"
          @live-photo-replay="handleLivePhotoReplay"
          @update:live-photo-muted="livePhotoMuted = $event"
          @update:live-photo-autoplay="livePhotoAutoplay = $event"
        />
        <album-modal-slider
          v-if="albumDetail?.photos?.length"
          :key="albumSliderKey"
          :album="albumDetail"
          :live-photo-muted="livePhotoMuted"
          :live-photo-autoplay="livePhotoAutoplay"
          :live-photo-play-signal="livePhotoPlaySignal"
          :hide-image-for-hero="hideActiveImageForHero"
          :suppress-loading-overlay="isHeroOpening"
          @slideChange="handleSlideChange"
          @image-loading-state="handleImageLoadingState"
          @live-photo-playing-change="handleLivePhotoPlayingChange"
        />
      </div>
      <div class="info-container">
        <album-modal-info :photo="currentPhoto" :album="displayAlbum" />
      </div>
      <full-screen-viewer @close="handleCloseViewer" :image="fullscreenImage" />
    </div>
  </modal>
</template>

<script setup lang="ts">
import { useAppStore } from '@/store';
import { storeToRefs } from 'pinia';
import Modal from './modal.vue';
import AlbumModalToolbar from './album-modal-toolbar.vue';
import AlbumModalInfo from './album-modal-info.vue';
import AlbumModalSlider from './album-modal-slider.vue';
import AlbumExifPanel from './album-exif-panel.vue';
import AlbumLivePhotoPanel from './album-live-photo-panel.vue';
import LivePhotoIcon from './live-photo-icon.vue';
import fullScreenViewer from './full-screen-viewer.vue';
import { computed, ref, watch } from 'vue';
import { getAlbumById } from '@/request';
import { AlbumRes } from '@/typings';
import { useScrollOffset } from '@/composables/useScrollOffset';
import { useSwipe } from '@vueuse/core';
import { useRoute } from 'vue-router';
import type { IconControls } from '@animateicons/vue';
import { InfoIcon, XIcon } from '@animateicons/vue/lucide';
import MobileModalWrapper from './mobile-modal-wrapper.vue';
import { useThemeColor } from '@/composables/useThemeColor';
import {
  ALBUM_ROUTE_NAME,
} from '@/utils/album-route';
import { ALBUM_MODAL_THEME_COLOR } from '@/utils/browser-theme';
import { getAlbumSliderKey } from '@/utils/album-slider';
import { hasLivePhoto } from '@/utils/live-photo';
import { hasHdrPhoto } from '@/utils/hdr';
import { useHdrDisplay } from '@/composables/useHdrDisplay';

const store = useAppStore();
const {
  closeAlbumModal,
  syncHeroBackContent,
  notifyModalImageReady,
  startReturnFlight,
} = store;
const {
  heroPhase,
  activeHeroOrigin,
  isHeroOpening,
  isHeroLeaving,
} = storeToRefs(store);
const route = useRoute();

const { isMobile } = useScrollOffset();
const { isHdrDisplay } = useHdrDisplay();

const showAlbumModal = computed(() => route.name === ALBUM_ROUTE_NAME);
const isHeroTransitionActive = computed(
  () => Boolean(activeHeroOrigin.value) || isHeroOpening.value || isHeroLeaving.value
);
const hideActiveImageForHero = computed(
  () => heroPhase.value === 'entering' || heroPhase.value === 'leaving'
);
const albumRouteId = computed(() =>
  typeof route.params.albumId === 'string' ? route.params.albumId : undefined
);

const albumCache = new Map<string, AlbumRes>();
const loading = ref(false);
const albumDetail = ref<AlbumRes | null>(null);
const currentPhoto = ref<AlbumRes['photos'][0] | null>(null);
const isImageLoading = ref(true);
const activeAlbumRequestId = ref<string | null>(null);
const albumSliderKey = computed(() => getAlbumSliderKey(albumDetail.value));
const displayAlbum = computed<AlbumRes | null>(() => {
  if (albumDetail.value) {
    return albumDetail.value;
  }

  const originMeta = activeHeroOrigin.value?.meta;
  if (!originMeta || String(originMeta.id) !== albumRouteId.value) {
    return null;
  }

  return {
    id: originMeta.id,
    mainArea: originMeta.mainArea,
    subArea: originMeta.subArea,
    date: originMeta.date,
    photos: [],
  };
});
const livePhotoMuted = ref(true);
const livePhotoAutoplay = ref(true);
const livePhotoPlaySignal = ref(0);
const isLivePhotoPlaying = ref(false);
const isCurrentPhotoLivePhoto = computed(() => hasLivePhoto(currentPhoto.value));
const showHdrBadge = computed(
  () => isHdrDisplay.value && hasHdrPhoto(currentPhoto.value)
);

// 移动端展开状态
const isExpanded = ref(false);
const currentSlideIndexMobile = ref(0);
const showMobileExif = ref(false);
const showMobileLivePanel = ref(false);
const isMobilePhotoZoomed = ref(false);

// peek 栏 / info panel 的 swipe ref
const peekRef = ref<HTMLElement | null>(null);
const infoPanelRef = ref<HTMLElement | null>(null);
const mobileInfoIconRef = ref<IconControls | null>(null);
const mobileCloseIconRef = ref<IconControls | null>(null);

useThemeColor(
  ALBUM_MODAL_THEME_COLOR,
  computed(() => showAlbumModal.value)
);

// 向上滑动 peek 栏 → 展开
const { direction: peekSwipeDir } = useSwipe(peekRef, {
  threshold: 10,
  onSwipeEnd() {
    if (peekSwipeDir.value === 'up') {
      isExpanded.value = true;
    }
  },
});

// 向下滑动 info panel 把手 → 收起
const { direction: infoSwipeDir } = useSwipe(infoPanelRef, {
  threshold: 10,
  onSwipeEnd() {
    if (infoSwipeDir.value === 'down') {
      isExpanded.value = false;
    }
  },
});

const handleImageLoadingState = (loadingState: boolean) => {
  isImageLoading.value = loadingState;
  if (!loadingState && albumDetail.value) {
    notifyModalImageReady();
  }
};

const handleSlideChange = (photo: AlbumRes['photos'][0]) => {
  currentPhoto.value = photo;
  showMobileExif.value = false;
  showMobileLivePanel.value = false;
  isLivePhotoPlaying.value = false;
  isMobilePhotoZoomed.value = false;
  const idx = albumDetail.value?.photos?.findIndex((p) => p.id === photo.id);
  if (idx !== undefined && idx >= 0) {
    currentSlideIndexMobile.value = idx;
  }
};

const closeMobileExif = () => {
  showMobileExif.value = false;
};

const toggleMobileExif = () => {
  showMobileLivePanel.value = false;
  showMobileExif.value = !showMobileExif.value;
};

const closeMobileLivePanel = () => {
  showMobileLivePanel.value = false;
};

const toggleMobileLivePanel = () => {
  showMobileExif.value = false;
  showMobileLivePanel.value = !showMobileLivePanel.value;
};

const handleLivePhotoPlayingChange = (playing: boolean) => {
  isLivePhotoPlaying.value = playing;
};

const handleMobileZoomStateChange = (zoomed: boolean) => {
  isMobilePhotoZoomed.value = zoomed;
};

const fetchAlbumDetail = async (id: string) => {
  activeAlbumRequestId.value = id;

  if (albumCache.has(id)) {
    loading.value = false;
    albumDetail.value = albumCache.get(id) || null;
    return;
  }

  loading.value = true;
  try {
    const res = await getAlbumById(id);
    if (activeAlbumRequestId.value !== id) {
      return;
    }

    if (res.data.data.album) {
      albumCache.set(id, res.data.data.album);
      albumDetail.value = res.data.data.album;
      return;
    }

    albumDetail.value = null;
    await closeAlbumModal();
  } catch (error) {
    console.error('Failed to fetch album detail:', error);
    if (activeAlbumRequestId.value === id) {
      albumDetail.value = null;
      await closeAlbumModal();
    }
  } finally {
    if (activeAlbumRequestId.value === id) {
      loading.value = false;
    }
  }
};

const getActivePhotoImgEl = () => {
  if (!currentPhoto.value?.id || typeof document === 'undefined') {
    return null;
  }

  return document.getElementById(
    `image-id-${currentPhoto.value.id}`
  ) as HTMLImageElement | null;
};

const buildCloseSnapshot = (albumIdOverride?: string) => ({
  imgEl: getActivePhotoImgEl(),
  photoSrc: currentPhoto.value?.image.objectPath,
  title: currentPhoto.value?.title,
  description: currentPhoto.value?.description,
  mainArea: displayAlbum.value?.mainArea,
  subArea: displayAlbum.value?.subArea,
  albumId: albumIdOverride,
});

watch(
  albumRouteId,
  (albumId, prevAlbumId) => {
    if (prevAlbumId && !albumId && heroPhase.value !== 'leaving') {
      startReturnFlight(buildCloseSnapshot(prevAlbumId));
    }

    currentSlideIndexMobile.value = 0;
    isExpanded.value = false;
    showMobileExif.value = false;
    showMobileLivePanel.value = false;
    isLivePhotoPlaying.value = false;
    isMobilePhotoZoomed.value = false;
    currentPhoto.value = null;
    isImageLoading.value = true;

    if (!albumId) {
      activeAlbumRequestId.value = null;
      albumDetail.value = null;
      loading.value = false;
      return;
    }

    void fetchAlbumDetail(albumId);
  },
  {
    immediate: true,
  }
);

watch(
  [albumDetail, albumRouteId],
  ([detail, albumId]) => {
    if (!detail?.photos?.length || !albumId) {
      currentPhoto.value = null;
      return;
    }

    currentPhoto.value = detail.photos[0];
    currentSlideIndexMobile.value = 0;
    syncHeroBackContent({
      title: detail.photos[0].title,
      description: detail.photos[0].description,
      photoSrc: detail.photos[0].image.objectPath,
    });
  },
  {
    immediate: true,
  }
);

const handleCloseModal = () => {
  const snapshot = buildCloseSnapshot();
  isExpanded.value = false;
  showMobileExif.value = false;
  showMobileLivePanel.value = false;
  isLivePhotoPlaying.value = false;
  isMobilePhotoZoomed.value = false;
  void closeAlbumModal(snapshot);
};

const fullscreenImage = ref();

const handleCloseViewer = () => {
  fullscreenImage.value = null;
};

const handleFullScreenClick = () => {
  fullscreenImage.value = document.getElementById(
    `image-id-${currentPhoto.value?.id}`
  );
};

const handleLivePhotoReplay = () => {
  livePhotoPlaySignal.value += 1;
};
</script>

<style scoped lang="less">
.album-modal {
  height: 100%;
  width: 100%;
  display: flex;

  .image-container {
    flex-grow: 1;
    width: 100%;
    height: 100%;
    position: relative;
    background-color: #212121;
  }

  .info-container {
    flex-shrink: 0;
    width: 500px;
    height: 100%;
  }

  .album-modal-image {
    height: 100%;
    width: 100%;
    object-fit: contain;
  }
}

.hdr-badge {
  position: absolute;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 22px;
  padding: 0 7px;
  border-radius: 5px;
  background: rgba(0, 0, 0, 0.42);
  border: 1px solid rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: rgba(255, 255, 255, 0.92);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1;
  pointer-events: none;
  user-select: none;
}

.desktop-hdr-badge {
  left: 24px;
  top: 24px;
  z-index: 2;
}

.mobile-hdr-badge {
  left: 14px;
  top: 60px;
  z-index: 9;
}

.hdr-badge-fade-enter-active,
.hdr-badge-fade-leave-active {
  transition: opacity 180ms var(--ease-out);
}

.hdr-badge-fade-enter-from,
.hdr-badge-fade-leave-to {
  opacity: 0;
}

@safe-area-bottom: env(safe-area-inset-bottom, 0px);

.album-modal-mobile {
  --mobile-info-panel-height: 0px;
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #212121;
}

.mobile-photo-area {
  width: 100%;
  height: calc(100% - var(--mobile-info-panel-height));
  position: relative;
  transition: height 0.35s cubic-bezier(0.32, 0.72, 0, 1);
  background: #212121;
  overflow: hidden;
}

.mobile-top-bar {
  position: absolute;
  top: 14px;
  left: 14px;
  right: 14px;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition:
    opacity 220ms var(--ease-out),
    transform 240ms var(--ease-out);
}

.mobile-hero-entering {
  .mobile-top-bar,
  .mobile-progress-bar {
    opacity: 0;
    transform: translateY(-6px);
    transition: none;
  }

  .mobile-peek-strip {
    opacity: 0;
    transform: translateY(16px);
    transition: none;
  }
}

.mobile-top-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mobile-top-location {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.85);
  letter-spacing: 0.5px;
}

.mobile-live-photo-btn,
.mobile-info-btn,
.mobile-close-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.15);
  border: none;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    background-color 160ms ease,
    color 160ms ease,
    transform 140ms var(--ease-out);

  &:active {
    transform: scale(0.92);
  }

  &.active {
    background: rgba(255, 255, 255, 0.92);
    color: #2b4e20;
  }
}

.mobile-live-photo-btn.playing {
  background: rgba(255, 255, 255, 0.28);
}

@media (hover: hover) and (pointer: fine) {
  .mobile-live-photo-btn:hover,
  .mobile-info-btn:hover,
  .mobile-close-btn:hover {
    background: rgba(255, 255, 255, 0.26);
  }

  .mobile-live-photo-btn.active:hover,
  .mobile-info-btn.active:hover {
    background: rgba(255, 255, 255, 0.96);
  }
}

.mobile-exif-overlay {
  position: absolute;
  inset: 0;
  z-index: 11;
}

.mobile-exif-popover {
  position: absolute;
  top: 58px;
  left: 14px;
  right: 14px;
  transform-origin: top right;
}

.mobile-progress-bar {
  position: absolute;
  top: 48px;
  left: 14px;
  right: 14px;
  z-index: 10;
  display: flex;
  gap: 4px;
  transition:
    opacity 220ms var(--ease-out),
    transform 240ms var(--ease-out);
}

.mobile-progress-segment {
  flex: 1;
  height: 2px;
  border-radius: 1px;
  background: rgba(255, 255, 255, 0.24);
  min-width: 6px;

  &.viewed {
    background: rgba(255, 255, 255, 0.72);
  }

  &.current {
    background: rgba(255, 255, 255, 0.72);
  }
}

.mobile-peek-strip {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 12;
  height: calc(60px + @safe-area-bottom);
  padding-bottom: @safe-area-bottom;
  background: rgba(245, 243, 240, 0.85);
  backdrop-filter: blur(24px) saturate(135%);
  -webkit-backdrop-filter: blur(24px) saturate(135%);
  border-top: 1px solid rgba(255, 255, 255, 0.28);
  box-shadow: 0 -8px 32px rgba(28, 28, 28, 0.12);
  border-radius: 14px 14px 0 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 8px;
  box-sizing: border-box;
  transition:
    opacity 220ms var(--ease-out),
    transform 240ms var(--ease-out);
}

.peek-handle {
  width: 28px;
  height: 3px;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.12);
  margin-bottom: 8px;
  flex-shrink: 0;
  cursor: pointer;
}

.peek-content {
  width: 100%;
  padding: 0 16px;
  display: flex;
  align-items: center;
  box-sizing: border-box;
}

.peek-title {
  font-size: 14px;
  font-weight: bold;
  color: #121315;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  margin-right: 12px;
}

.mobile-info-panel {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 12;
  height: calc(var(--mobile-info-panel-height) + @safe-area-bottom);
  padding-bottom: @safe-area-bottom;
  background: rgba(245, 243, 240, 0.85);
  backdrop-filter: blur(24px) saturate(135%);
  -webkit-backdrop-filter: blur(24px) saturate(135%);
  border-top: 1px solid rgba(255, 255, 255, 0.28);
  box-shadow: 0 -8px 32px rgba(28, 28, 28, 0.12);
  border-radius: 14px 14px 0 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding-top: 16px;
  align-items: center;
  box-sizing: border-box;
}

.album-modal-mobile.mobile-info-expanded.mobile-photo-zoomed {
  .mobile-photo-area {
    overflow: visible;
  }
}

.mobile-info-scroll {
  width: 100%;
  flex-shrink: 0;
  position: relative;
  padding: 16px 24px 0;
  box-sizing: border-box;
}

.mobile-info-desc-scroll {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  overflow-y: auto;
  padding: 0 24px 24px;
  box-sizing: border-box;
}

.mobile-stamp-full {
  position: absolute;
  top: 10px;
  right: 16px;
  opacity: 0.85;
  z-index: 0;
  pointer-events: none;
}

.mobile-info-title {
  position: relative;
  z-index: 1;
  padding-right: 72px;
  font-size: 16px;
  font-weight: bold;
  text-decoration: underline;
  text-underline-offset: 6px;
  text-decoration-thickness: 1px;
  margin-bottom: 16px;
  color: #121315;
}

.mobile-info-desc {
  font-size: 13px;
  line-height: 2.2;
  text-decoration: underline #999;
  text-underline-offset: 6px;
  color: #333;
}

.mobile-popover-fade-enter-active {
  transition: opacity 180ms var(--ease-out);

  .mobile-exif-popover {
    transition:
      opacity 180ms var(--ease-out),
      transform 180ms var(--ease-out);
  }
}

.mobile-popover-fade-leave-active {
  transition: opacity 140ms var(--ease-out);

  .mobile-exif-popover {
    transition:
      opacity 140ms var(--ease-out),
      transform 140ms var(--ease-out);
  }
}

.mobile-popover-fade-enter-from,
.mobile-popover-fade-leave-to {
  opacity: 0;

  .mobile-exif-popover {
    opacity: 0;
    transform: translateY(-6px) scale(0.96);
  }
}

.info-slide-enter-active,
.info-slide-leave-active {
  transition:
    opacity 200ms var(--ease-out),
    transform 320ms var(--ease-drawer);
}

.info-slide-enter-from,
.info-slide-leave-to {
  opacity: 0;
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .mobile-popover-fade-enter-from .mobile-exif-popover,
  .mobile-popover-fade-leave-to .mobile-exif-popover,
  .info-slide-enter-from,
  .info-slide-leave-to,
  .mobile-close-btn:hover .close-svg {
    transform: none;
  }
}
</style>
