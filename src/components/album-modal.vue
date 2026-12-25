<template>
  <!-- 移动端 -->
  <mobile-modal-wrapper
    v-if="isMobile"
    :visible="showAlbumModal"
    :loading="loading && modalIntroStage === 'done'"
    :intro-stage="modalIntroStage"
  >
    <div
      class="album-modal-mobile"
      :class="{
        'mobile-chrome-hidden': isMobileChromeHidden,
        'mobile-photo-zoomed': isMobilePhotoZoomed,
      }"
      :data-modal-intro-stage="modalIntroStage"
    >
      <!-- 照片 Swiper（始终 100% 全屏暗房，绝不挤压） -->
      <div class="mobile-photo-area">
        <album-modal-slider
          v-if="albumDetail?.photos?.length"
          ref="mobileSliderRef"
          :key="albumSliderKey"
          :album="albumDetail"
          :initial-slide="initialPhotoIndex"
          :cover="false"
          :live-photo-muted="livePhotoMuted"
          :live-photo-autoplay="livePhotoAutoplay"
          :live-photo-play-signal="livePhotoPlaySignal"
          @slideChange="handleSlideChange"
          @image-loading-state="handleImageLoadingState"
          @zoom-state-change="handleMobileZoomStateChange"
          @live-photo-playing-change="handleLivePhotoPlayingChange"
          @photo-tap="handleMobilePhotoTap"
        />

        <!-- 顶部渐变护底 -->
        <div class="mobile-top-scrim" aria-hidden="true" />

        <!-- 顶部栏 -->
        <div class="mobile-top-bar">
          <div class="mobile-top-meta">
            <div class="mobile-top-location">
              {{ displayAlbum?.mainArea }}
              <template v-if="displayAlbum?.subArea">
                · {{ displayAlbum.subArea }}
              </template>
            </div>
            <div v-if="displayAlbum?.date" class="mobile-top-date">
              {{
                new Date(displayAlbum.date).toLocaleDateString('zh-CN', {
                  year: 'numeric',
                  month: '2-digit',
                })
              }}
            </div>
          </div>
          <div class="mobile-top-actions">
            <button
              class="mobile-info-btn"
              :class="{ active: showMobileExif }"
              type="button"
              aria-label="照片 EXIF 信息"
              @click.stop="toggleMobileExif"
              @mouseenter="mobileInfoIconRef?.startAnimation()"
              @mouseleave="mobileInfoIconRef?.stopAnimation()"
            >
              <InfoIcon ref="mobileInfoIconRef" :size="17" />
            </button>
            <button
              class="mobile-close-btn"
              type="button"
              aria-label="关闭相册"
              @click="handleCloseModal"
              @mouseenter="mobileCloseIconRef?.startAnimation()"
              @mouseleave="mobileCloseIconRef?.stopAnimation()"
            >
              <XIcon ref="mobileCloseIconRef" :size="17" />
            </button>
          </div>
        </div>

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

        <!-- 照片左上角：实况胶囊 + HDR 角标 -->
        <album-media-badges
          v-show="!isImageLoading"
          ref="mobileBadgesRef"
          mobile
          hdr-badge-class="mobile-hdr-badge"
          :photo-key="currentPhoto?.id"
          :is-live-photo="isCurrentPhotoLivePhoto"
          :live-photo-muted="livePhotoMuted"
          :live-photo-autoplay="livePhotoAutoplay"
          :live-photo-playing="isLivePhotoPlaying"
          :show-hdr="showHdrBadge"
          @live-photo-replay="handleLivePhotoReplay"
          @update:live-photo-muted="livePhotoMuted = $event"
          @update:live-photo-autoplay="livePhotoAutoplay = $event"
          @menu-open-change="handleMobileLiveMenuChange"
        />

        <!-- 展开长文案时的外围点击收起层 -->
        <transition name="mobile-caption-backdrop-fade">
          <div
            v-if="isCaptionExpanded"
            class="mobile-caption-backdrop"
            @click="isCaptionExpanded = false"
          />
        </transition>

        <!-- 底部沉浸区：轻浮文案 + 单手进度条（无实体底条，无文案且单图时完全清空） -->
        <div v-if="showMobileBottomDock" class="mobile-bottom-dock">
          <div
            v-if="hasMobileCaption"
            class="mobile-caption-box"
            :class="{
              expanded: isCaptionExpanded,
              expandable: canExpandMobileCaption,
            }"
            @click.stop="toggleMobileCaption"
          >
            <div v-if="activeCaptionTitle" class="mobile-caption-title">
              {{ activeCaptionTitle }}
            </div>
            <div
              v-if="activeCaptionDescription"
              class="mobile-caption-desc"
            >
              {{ activeCaptionDescription }}
            </div>
          </div>

          <div
            v-if="hasMultipleMobilePhotos"
            ref="mobileProgressRef"
            class="mobile-progress-bar"
            :class="{ scrubbing: isScrubbingProgress }"
            @pointerdown.stop="handleProgressPointerDown"
            @pointermove.stop="handleProgressPointerMove"
            @pointerup.stop="handleProgressPointerEnd"
            @pointercancel.stop="handleProgressPointerEnd"
            @click.stop
          >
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
        </div>
      </div>
    </div>
  </mobile-modal-wrapper>

  <!-- 桌面端 -->
  <modal
    v-else
    @close="handleCloseModal"
    :visible="showAlbumModal"
    :loading="loading && modalIntroStage === 'done'"
    :intro-stage="modalIntroStage"
    hero-mode
    :hero-active="isHeroTransitionActive"
    :hero-flipping="heroPhase === 'entering'"
    :hero-opening="isHeroOpening"
    :hero-leaving="isHeroLeaving"
    size="large"
  >
    <div class="album-modal" :data-modal-intro-stage="modalIntroStage">
      <div class="image-container">
        <album-media-badges
          v-show="!isImageLoading && !isHeroOpening"
          ref="desktopBadgesRef"
          hdr-badge-class="desktop-hdr-badge"
          :photo-key="currentPhoto?.id"
          :is-live-photo="isCurrentPhotoLivePhoto"
          :live-photo-muted="livePhotoMuted"
          :live-photo-autoplay="livePhotoAutoplay"
          :live-photo-playing="isLivePhotoPlaying"
          :show-hdr="showHdrBadge"
          @live-photo-replay="handleLivePhotoReplay"
          @update:live-photo-muted="livePhotoMuted = $event"
          @update:live-photo-autoplay="livePhotoAutoplay = $event"
        />
        <album-modal-toolbar
          v-show="!isImageLoading && !isHeroOpening"
          :photo="currentPhoto"
          @full-screen-click="handleFullScreenClick"
        />
        <album-modal-slider
          v-if="albumDetail?.photos?.length"
          ref="desktopSliderRef"
          :key="albumSliderKey"
          :album="albumDetail"
          :initial-slide="initialPhotoIndex"
          :live-photo-muted="livePhotoMuted"
          :live-photo-autoplay="livePhotoAutoplay"
          :live-photo-play-signal="livePhotoPlaySignal"
          :hide-image-for-hero="hideActiveImageForHero"
          :suppress-loading-overlay="isHeroOpening || modalIntroStage !== 'done'"
          @slideChange="handleSlideChange"
          @image-loading-state="handleImageLoadingState"
          @live-photo-playing-change="handleLivePhotoPlayingChange"
        />
        <div
          v-if="(albumDetail?.photos?.length || 0) > 1"
          v-show="!isHeroOpening"
          class="desktop-dots-indicator"
          role="tablist"
          aria-label="照片切换指示器"
          @click.stop
        >
          <button
            v-for="(photo, idx) in albumDetail?.photos || []"
            :key="photo.id"
            class="desktop-dot-btn"
            :class="{ active: idx === currentSlideIndexMobile }"
            type="button"
            role="tab"
            :aria-selected="idx === currentSlideIndexMobile"
            :aria-label="`第 ${idx + 1} 张照片`"
            @click="handleDesktopDotClick(idx)"
          >
            <span
              class="desktop-dot"
              :style="{
                transform: `scale(${getIndicatorDotScale(idx - currentSlideIndexMobile)})`,
                opacity: getIndicatorDotOpacity(idx - currentSlideIndexMobile),
              }"
            />
          </button>
        </div>
      </div>
      <div class="info-container">
        <album-modal-info
          :photo="currentPhoto"
          :album="displayAlbum"
          :animate-caption="!isHeroOpening"
        />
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
import AlbumMediaBadges from './album-media-badges.vue';
import fullScreenViewer from './full-screen-viewer.vue';
import { computed, ref, watch } from 'vue';
import { getAlbumById } from '@/request';
import { AlbumRes } from '@/typings';
import { useScrollOffset } from '@/composables/useScrollOffset';
import { useRoute } from 'vue-router';
import type { IconControls } from '@animateicons/vue';
import { InfoIcon, XIcon } from '@animateicons/vue/lucide';
import MobileModalWrapper from './mobile-modal-wrapper.vue';
import { useThemeColor } from '@/composables/useThemeColor';
import {
  ALBUM_ROUTE_NAME,
} from '@/utils/album-route';
import {
  ALBUM_MODAL_THEME_COLOR,
  MOBILE_ALBUM_MODAL_THEME_COLOR,
} from '@/utils/browser-theme';
import {
  getAlbumSliderKey,
  getIndicatorDotOpacity,
  getIndicatorDotScale,
  getInitialAlbumPhotoIndex,
  resolveScrubSlideIndex,
} from '@/utils/album-slider';
import { hasLivePhoto } from '@/utils/live-photo';
import { hasHdrPhoto } from '@/utils/hdr';
import { useHdrDisplay } from '@/composables/useHdrDisplay';

const store = useAppStore();
const {
  closeAlbumModal,
  syncHeroBackContent,
  notifyModalImageReady,
  startReturnFlight,
  markDeepLinkAlbumReady,
  completeIntroEntrance,
} = store;
const {
  heroPhase,
  activeHeroOrigin,
  isHeroOpening,
  isHeroLeaving,
  modalIntroStage,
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
const initialPhotoIndex = computed(() =>
  getInitialAlbumPhotoIndex(albumDetail.value)
);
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
const activeCaptionTitle = computed(() =>
  displayAlbum.value?.unifiedCaption
    ? (displayAlbum.value.captionTitle ?? '')
    : (currentPhoto.value?.title ?? '')
);
const activeCaptionDescription = computed(() =>
  displayAlbum.value?.unifiedCaption
    ? (displayAlbum.value.captionDescription ?? '')
    : (currentPhoto.value?.description ?? '')
);
const livePhotoMuted = ref(true);
const livePhotoAutoplay = ref(true);
const livePhotoPlaySignal = ref(0);
const isLivePhotoPlaying = ref(false);
const isCurrentPhotoLivePhoto = computed(() => hasLivePhoto(currentPhoto.value));
const showHdrBadge = computed(
  () => isHdrDisplay.value && hasHdrPhoto(currentPhoto.value)
);

// 移动端沉浸与文案状态
const isCaptionExpanded = ref(false);
const isChromeHidden = ref(false);
const currentSlideIndexMobile = ref(0);
const showMobileExif = ref(false);
const isMobilePhotoZoomed = ref(false);
const isScrubbingProgress = ref(false);

const isMobileChromeHidden = computed(
  () => isChromeHidden.value || isMobilePhotoZoomed.value
);
const hasMobileCaption = computed(() =>
  Boolean(activeCaptionTitle.value.trim() || activeCaptionDescription.value.trim())
);
const canExpandMobileCaption = computed(() =>
  Boolean(activeCaptionDescription.value.trim())
);
const hasMultipleMobilePhotos = computed(
  () => (albumDetail.value?.photos?.length || 0) > 1
);
const showMobileBottomDock = computed(
  () => hasMobileCaption.value || hasMultipleMobilePhotos.value
);

const mobileProgressRef = ref<HTMLElement | null>(null);
const mobileSliderRef = ref<{ slideTo: (index: number, speed?: number) => void } | null>(null);
const desktopSliderRef = ref<{ slideTo: (index: number, speed?: number) => void } | null>(null);
const mobileInfoIconRef = ref<IconControls | null>(null);
const mobileCloseIconRef = ref<IconControls | null>(null);
const mobileBadgesRef = ref<{ closeMenu: () => void } | null>(null);
const desktopBadgesRef = ref<{ closeMenu: () => void } | null>(null);

useThemeColor(
  computed(() =>
    isMobile.value
      ? MOBILE_ALBUM_MODAL_THEME_COLOR
      : ALBUM_MODAL_THEME_COLOR
  ),
  computed(() => showAlbumModal.value)
);

const toggleMobileCaption = () => {
  if (!canExpandMobileCaption.value) {
    return;
  }
  showMobileExif.value = false;
  mobileBadgesRef.value?.closeMenu();
  isCaptionExpanded.value = !isCaptionExpanded.value;
};

const handleMobilePhotoTap = () => {
  if (isCaptionExpanded.value) {
    isCaptionExpanded.value = false;
    return;
  }
  if (showMobileExif.value) {
    showMobileExif.value = false;
    return;
  }
  isChromeHidden.value = !isChromeHidden.value;
  if (isChromeHidden.value) {
    mobileBadgesRef.value?.closeMenu();
  }
};

const handleImageLoadingState = (loadingState: boolean) => {
  isImageLoading.value = loadingState;
  if (!loadingState && albumDetail.value) {
    notifyModalImageReady();
  }
};

const handleSlideChange = (photo: AlbumRes['photos'][0]) => {
  if (modalIntroStage.value !== 'done') {
    completeIntroEntrance();
  }
  currentPhoto.value = photo;
  isCaptionExpanded.value = false;
  showMobileExif.value = false;
  mobileBadgesRef.value?.closeMenu();
  desktopBadgesRef.value?.closeMenu();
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
  isCaptionExpanded.value = false;
  mobileBadgesRef.value?.closeMenu();
  showMobileExif.value = !showMobileExif.value;
};

const handleMobileLiveMenuChange = (open: boolean) => {
  if (open) {
    isCaptionExpanded.value = false;
    showMobileExif.value = false;
  }
};

const handleLivePhotoPlayingChange = (playing: boolean) => {
  isLivePhotoPlaying.value = playing;
};

const handleMobileZoomStateChange = (zoomed: boolean) => {
  isMobilePhotoZoomed.value = zoomed;
  if (zoomed) {
    isCaptionExpanded.value = false;
    showMobileExif.value = false;
    mobileBadgesRef.value?.closeMenu();
  }
};

const scrubProgressToClientX = (clientX: number) => {
  const bar = mobileProgressRef.value;
  const total = albumDetail.value?.photos?.length || 0;
  if (!bar || total <= 1) {
    return;
  }

  const rect = bar.getBoundingClientRect();
  const nextIndex = resolveScrubSlideIndex(
    clientX,
    rect.left,
    rect.width,
    total
  );
  if (nextIndex !== currentSlideIndexMobile.value) {
    mobileSliderRef.value?.slideTo(nextIndex, 160);
  }
};

const handleProgressPointerDown = (event: PointerEvent) => {
  const total = albumDetail.value?.photos?.length || 0;
  if (total <= 1) {
    return;
  }

  isScrubbingProgress.value = true;
  const target = event.currentTarget as HTMLElement | null;
  try {
    target?.setPointerCapture(event.pointerId);
  } catch {
    // ignore if synthetic pointer
  }
  scrubProgressToClientX(event.clientX);
};

const handleProgressPointerMove = (event: PointerEvent) => {
  if (!isScrubbingProgress.value) {
    return;
  }
  scrubProgressToClientX(event.clientX);
};

const handleProgressPointerEnd = () => {
  isScrubbingProgress.value = false;
};

const handleDesktopDotClick = (index: number) => {
  desktopSliderRef.value?.slideTo(index);
};

const fetchAlbumDetail = async (id: string) => {
  activeAlbumRequestId.value = id;

  if (albumCache.has(id)) {
    loading.value = false;
    albumDetail.value = albumCache.get(id) || null;
    markDeepLinkAlbumReady();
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
      markDeepLinkAlbumReady();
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
  title: activeCaptionTitle.value,
  description: activeCaptionDescription.value,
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
    isCaptionExpanded.value = false;
    isChromeHidden.value = false;
    showMobileExif.value = false;
    mobileBadgesRef.value?.closeMenu();
    desktopBadgesRef.value?.closeMenu();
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

    const startIdx = getInitialAlbumPhotoIndex(detail);
    const startPhoto = detail.photos[startIdx] ?? detail.photos[0];
    currentPhoto.value = startPhoto;
    currentSlideIndexMobile.value = startIdx;
    syncHeroBackContent({
      title: detail.unifiedCaption
        ? (detail.captionTitle ?? '')
        : startPhoto.title,
      description: detail.unifiedCaption
        ? (detail.captionDescription ?? '')
        : startPhoto.description,
      photoSrc: startPhoto.image.objectPath,
    });
  },
  {
    immediate: true,
  }
);

const handleCloseModal = () => {
  const snapshot = buildCloseSnapshot();
  isCaptionExpanded.value = false;
  isChromeHidden.value = false;
  showMobileExif.value = false;
  mobileBadgesRef.value?.closeMenu();
  desktopBadgesRef.value?.closeMenu();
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
    overflow: hidden;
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

.desktop-dots-indicator {
  position: absolute;
  left: 50%;
  bottom: 20px;
  transform: translateX(-50%);
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 5px 8px;
  border-radius: 9999px;
  background: rgba(0, 0, 0, 0.24);
  box-shadow:
    inset 0 0 0 0.5px rgba(255, 255, 255, 0.14),
    0 4px 16px rgba(0, 0, 0, 0.16);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.desktop-dot-btn {
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.desktop-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #fff;
  transition:
    transform 220ms var(--ease-out),
    opacity 180ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .desktop-dot-btn:hover:not(.active) .desktop-dot {
    opacity: 0.85 !important;
  }
}

@safe-area-top: env(safe-area-inset-top, 0px);
@safe-area-bottom: env(safe-area-inset-bottom, 0px);

.album-modal-mobile {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #000000;
}

.mobile-photo-area {
  width: 100%;
  height: 100%;
  position: relative;
  background: #000000;
  overflow: hidden;
}

.mobile-top-scrim {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: calc(@safe-area-top + 112px);
  z-index: 8;
  pointer-events: none;
  background: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.64) 0%,
    rgba(0, 0, 0, 0.28) 58%,
    rgba(0, 0, 0, 0) 100%
  );
  transition: opacity 220ms var(--ease-out);
}

.mobile-top-bar {
  position: absolute;
  top: calc(@safe-area-top + 8px);
  left: 16px;
  right: 16px;
  height: 40px;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition:
    opacity 200ms var(--ease-out),
    transform 220ms var(--ease-out);
}

.mobile-top-meta {
  min-width: 0;
  flex: 1;
  margin-right: 16px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
}

.mobile-top-location {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  color: rgba(255, 255, 255, 0.96);
  letter-spacing: -0.01em;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.45);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mobile-top-date {
  font-size: 11px;
  font-weight: 500;
  line-height: 1.15;
  color: rgba(255, 255, 255, 0.7);
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
}

.mobile-top-actions {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.mobile-info-btn,
.mobile-close-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(18, 18, 22, 0.62);
  box-shadow:
    inset 0 0 0 0.5px rgba(255, 255, 255, 0.22),
    0 4px 14px rgba(0, 0, 0, 0.24);
  border: none;
  color: rgba(255, 255, 255, 0.94);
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
    color: #121315;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.28);
  }
}

@media (hover: hover) and (pointer: fine) {
  .mobile-info-btn:hover,
  .mobile-close-btn:hover {
    background: rgba(18, 18, 20, 0.62);
  }

  .mobile-info-btn.active:hover {
    background: rgba(255, 255, 255, 0.96);
  }
}

.mobile-exif-overlay {
  position: absolute;
  inset: 0;
  z-index: 14;
}

.mobile-exif-popover {
  position: absolute;
  top: calc(@safe-area-top + 56px);
  left: 16px;
  right: 16px;
  transform-origin: top right;
}

.mobile-caption-backdrop {
  position: absolute;
  inset: 0;
  z-index: 9;
  background: rgba(0, 0, 0, 0.32);
}

.mobile-bottom-dock {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 11;
  padding: 56px 16px calc(@safe-area-bottom + 12px);
  background: linear-gradient(
    to top,
    rgba(0, 0, 0, 0.72) 0%,
    rgba(0, 0, 0, 0.36) 56%,
    rgba(0, 0, 0, 0) 100%
  );
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
  transition:
    opacity 200ms var(--ease-out),
    transform 220ms var(--ease-out);
}

.mobile-caption-box {
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0;
  border-radius: 16px;
  transition:
    background-color 220ms var(--ease-out),
    padding 220ms var(--ease-out),
    box-shadow 220ms var(--ease-out);

  &.expandable {
    cursor: pointer;
  }

  &.expanded {
    padding: 14px 16px;
    background: rgba(20, 20, 24, 0.86);
    box-shadow:
      inset 0 0 0 0.5px rgba(255, 255, 255, 0.14),
      0 14px 36px rgba(0, 0, 0, 0.48);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);

    .mobile-caption-title {
      text-shadow: none;
    }

    .mobile-caption-desc {
      display: block;
      -webkit-line-clamp: unset;
      max-height: 42dvh;
      overflow-y: auto;
      overscroll-behavior: contain;
      color: rgba(255, 255, 255, 0.86);
      text-shadow: none;
      user-select: text;
      -webkit-user-select: text;
    }
  }
}

.mobile-caption-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  color: rgba(255, 255, 255, 0.96);
  letter-spacing: -0.01em;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.45);
}

.mobile-caption-desc {
  font-size: 13px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.78);
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: pre-line;
}

.mobile-progress-bar {
  pointer-events: auto;
  padding: 10px 0 4px;
  display: flex;
  align-items: center;
  gap: 4px;
  touch-action: none;
  cursor: pointer;
}

.mobile-progress-segment {
  flex: 1 1 0;
  height: 2.5px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.26);
  min-width: 6px;
  transition:
    height 160ms var(--ease-out),
    background-color 180ms ease;

  &.viewed {
    background: rgba(255, 255, 255, 0.48);
  }

  &.current {
    background: rgba(255, 255, 255, 0.96);
  }
}

.mobile-progress-bar.scrubbing .mobile-progress-segment {
  height: 4px;
}

.album-modal-mobile.mobile-chrome-hidden {
  .mobile-top-scrim {
    opacity: 0;
  }

  .mobile-top-bar {
    opacity: 0;
    transform: translateY(-6px);
    pointer-events: none;
  }

  :deep(.media-badges-row.mobile) {
    opacity: 0;
    transform: translateY(-6px);
    pointer-events: none;
  }

  .mobile-bottom-dock {
    opacity: 0;
    transform: translateY(8px);
    pointer-events: none;

    .mobile-caption-box,
    .mobile-progress-bar {
      pointer-events: none;
    }
  }
}

.mobile-caption-backdrop-fade-enter-active,
.mobile-caption-backdrop-fade-leave-active {
  transition: opacity 200ms var(--ease-out);
}

.mobile-caption-backdrop-fade-enter-from,
.mobile-caption-backdrop-fade-leave-to {
  opacity: 0;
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

@media (prefers-reduced-motion: reduce) {
  .album-modal[data-modal-intro-stage] .image-container :deep(.swiper),
  .album-modal-mobile[data-modal-intro-stage] .mobile-photo-area :deep(.swiper),
  .album-modal-mobile[data-modal-intro-stage] .mobile-top-bar,
  .album-modal-mobile[data-modal-intro-stage] .mobile-bottom-dock {
    opacity: 1 !important;
    animation: none !important;
  }

  .mobile-popover-fade-enter-from .mobile-exif-popover,
  .mobile-popover-fade-leave-to .mobile-exif-popover,
  .album-modal-mobile.mobile-chrome-hidden .mobile-top-bar,
  .album-modal-mobile.mobile-chrome-hidden :deep(.media-badges-row.mobile),
  .album-modal-mobile.mobile-chrome-hidden .mobile-bottom-dock {
    transform: none;
  }
}

.album-modal[data-modal-intro-stage='entering'] {
  .image-container :deep(.swiper) {
    animation: modal-deep-photo-expose 760ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
}

.album-modal-mobile[data-modal-intro-stage='loading'] {
  .mobile-photo-area :deep(.swiper),
  .mobile-top-bar,
  .mobile-bottom-dock {
    opacity: 0;
  }
}

.album-modal-mobile[data-modal-intro-stage='entering'] {
  .mobile-photo-area :deep(.swiper) {
    animation: modal-deep-photo-expose 760ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .mobile-top-bar {
    animation: modal-deep-top-in 420ms var(--ease-out) 160ms both;
  }

  .mobile-bottom-dock {
    animation: modal-deep-dock-in 440ms var(--ease-out) 220ms both;
  }
}

@keyframes modal-deep-photo-expose {
  from {
    opacity: 0;
    transform: scale(1.06);
    filter: blur(8px) brightness(0.72) saturate(0.55);
  }
  to {
    opacity: 1;
    transform: scale(1);
    filter: blur(0) brightness(1) saturate(1);
  }
}

@keyframes modal-deep-top-in {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes modal-deep-dock-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
