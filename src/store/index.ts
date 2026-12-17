import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { AlbumMeta } from '@/typings';
import router from '@/router';
import {
  ALBUM_ROUTE_NAME,
  buildAlbumRouteLocation,
} from '@/utils/album-route';
import {
  RectLike,
  computeAlbumImageContainerRect,
  computeContainedRect,
  computeHeroFlight,
  isRectVisibleInViewport,
  unscaleRectFromCenter,
} from '@/utils/hero-transition';

export type HeroSourceKind = 'card' | 'banner';
export type HeroPhase = 'idle' | 'entering' | 'holding' | 'leaving';

export interface HeroOrigin {
  albumId: string;
  sourceKind: HeroSourceKind;
  sourceKey: string;
  rect: RectLike;
  radius: number;
  src: string;
  naturalAspect: number;
  meta: AlbumMeta;
}

export interface HeroFlightPayload {
  token: number;
  phase: 'entering' | 'leaving';
  src: string;
  targetRect: RectLike;
  fromTransform: string;
  toTransform: string;
  fromClipPath: string;
  toClipPath: string;
  duration: number;
}

const MOBILE_BREAKPOINT = 768;

const prefersReducedMotion = () => (
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
);

const getCurrentStageScale = () => {
  if (typeof document === 'undefined') {
    return 1;
  }

  const stage = document.querySelector('.home-stage') as HTMLElement | null;
  if (!stage) {
    return 1;
  }

  const transform = window.getComputedStyle(stage).transform;
  if (!transform || transform === 'none') {
    return 1;
  }

  try {
    const matrix = new DOMMatrixReadOnly(transform);
    return matrix.a || 1;
  } catch {
    return 1;
  }
};

const parseElementRadius = (el: HTMLElement) => {
  if (typeof window === 'undefined') {
    return 0;
  }

  const raw = window.getComputedStyle(el).borderTopLeftRadius;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 0;
};

const findDestinationSourceElement = (
  albumId: string,
  preferredKind: HeroSourceKind
): { el: HTMLImageElement; sourceKey: string } | null => {
  if (typeof document === 'undefined') {
    return null;
  }

  const escapedId = typeof CSS !== 'undefined' && CSS.escape
    ? CSS.escape(albumId)
    : albumId;

  if (preferredKind === 'banner') {
    const activeBanner = document.querySelector(
      `.full-screen-banner .swiper-slide-active img[data-album-banner-id="${escapedId}"]`
    ) as HTMLImageElement | null;
    if (activeBanner) {
      return {
        el: activeBanner,
        sourceKey: `banner:${albumId}`,
      };
    }
  }

  const cardImg = document.querySelector(
    `img[data-album-card-id="${escapedId}"]`
  ) as HTMLImageElement | null;
  if (cardImg) {
    return {
      el: cardImg,
      sourceKey: `card:${albumId}`,
    };
  }

  return null;
};

export const useAppStore = defineStore('app', () => {
  const heroPhase = ref<HeroPhase>('idle');
  const activeHeroOrigin = ref<HeroOrigin | null>(null);
  const heroFlight = ref<HeroFlightPayload | null>(null);
  const hiddenSourceKey = ref<string | null>(null);
  const modalImageReady = ref(false);
  let flightToken = 0;

  const isAnyModalOpen = computed(() => (
    router.currentRoute.value.name === ALBUM_ROUTE_NAME
  ));

  const isHeroOpening = computed(() => (
    heroPhase.value === 'entering' || heroPhase.value === 'holding'
  ));

  const isHeroLeaving = computed(() => heroPhase.value === 'leaving');

  const isStagePushedBack = computed(() => (
    isAnyModalOpen.value && heroPhase.value !== 'leaving'
  ));

  const resetHeroState = () => {
    flightToken += 1;
    heroPhase.value = 'idle';
    heroFlight.value = null;
    hiddenSourceKey.value = null;
    modalImageReady.value = false;
  };

  const openAlbumModal = async (
    item: AlbumMeta,
    options?: { el?: HTMLImageElement | null; sourceKind?: HeroSourceKind }
  ) => {
    if (!item.id) {
      return;
    }

    const albumId = String(item.id);
    const sourceKind = options?.sourceKind ?? 'card';
    const sourceEl = options?.el ?? null;

    if (
      typeof window !== 'undefined' &&
      sourceEl &&
      !prefersReducedMotion()
    ) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw <= MOBILE_BREAKPOINT;
      const rawRect = sourceEl.getBoundingClientRect();
      const stageScale = getCurrentStageScale();
      const sourceRect = unscaleRectFromCenter(rawRect, stageScale, vw, vh);

      if (sourceRect.width > 0 && sourceRect.height > 0) {
        const naturalAspect =
          sourceEl.naturalWidth > 0 && sourceEl.naturalHeight > 0
            ? sourceEl.naturalWidth / sourceEl.naturalHeight
            : sourceRect.width / sourceRect.height;
        const radius = parseElementRadius(sourceEl);
        const src = sourceEl.currentSrc || sourceEl.src || item.poster.objectPath;
        const sourceKey = `${sourceKind}:${albumId}`;

        const targetContainer = computeAlbumImageContainerRect(vw, vh, isMobile);
        const targetRect = computeContainedRect(targetContainer, naturalAspect);
        const flight = computeHeroFlight({
          sourceRect,
          sourceRadius: radius,
          targetRect,
          naturalAspect,
        });

        flightToken += 1;
        activeHeroOrigin.value = {
          albumId,
          sourceKind,
          sourceKey,
          rect: sourceRect,
          radius,
          src,
          naturalAspect,
          meta: item,
        };
        hiddenSourceKey.value = sourceKey;
        modalImageReady.value = false;
        heroPhase.value = 'entering';
        heroFlight.value = {
          token: flightToken,
          phase: 'entering',
          src,
          targetRect: flight.targetRect,
          fromTransform: flight.fromTransform,
          toTransform: flight.toTransform,
          fromClipPath: flight.fromClipPath,
          toClipPath: flight.toClipPath,
          duration: isMobile ? 380 : 420,
        };
      } else {
        activeHeroOrigin.value = null;
        resetHeroState();
      }
    } else {
      activeHeroOrigin.value = null;
      resetHeroState();
    }

    await router.push(buildAlbumRouteLocation(item.id));
  };

  const notifyModalImageReady = () => {
    modalImageReady.value = true;
  };

  const markHeroEnterLanded = (token: number) => {
    if (token !== flightToken || heroPhase.value !== 'entering') {
      return;
    }

    heroPhase.value = 'holding';
  };

  const finishHeroEnter = (token: number) => {
    if (token !== flightToken) {
      return;
    }

    heroPhase.value = 'idle';
    heroFlight.value = null;
  };

  const startReturnFlight = (
    currentImgEl?: HTMLImageElement | null,
    fallbackSrc?: string,
    albumIdOverride?: string
  ): boolean => {
    if (heroPhase.value === 'leaving') {
      return true;
    }

    const routeAlbumId =
      albumIdOverride ||
      (typeof router.currentRoute.value.params.albumId === 'string'
        ? router.currentRoute.value.params.albumId
        : activeHeroOrigin.value?.albumId);

    if (
      typeof window === 'undefined' ||
      !routeAlbumId ||
      prefersReducedMotion()
    ) {
      resetHeroState();
      activeHeroOrigin.value = null;
      return false;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw <= MOBILE_BREAKPOINT;
    const preferredKind =
      activeHeroOrigin.value?.albumId === routeAlbumId
        ? activeHeroOrigin.value.sourceKind
        : 'card';

    const destMatch = findDestinationSourceElement(routeAlbumId, preferredKind);
    if (!destMatch) {
      resetHeroState();
      activeHeroOrigin.value = null;
      return false;
    }

    const stageScale = getCurrentStageScale();
    const destRect = unscaleRectFromCenter(
      destMatch.el.getBoundingClientRect(),
      stageScale,
      vw,
      vh
    );

    if (!isRectVisibleInViewport(destRect, vw, vh)) {
      resetHeroState();
      activeHeroOrigin.value = null;
      return false;
    }

    const destRadius = parseElementRadius(destMatch.el);

    const src =
      currentImgEl?.currentSrc ||
      currentImgEl?.src ||
      fallbackSrc ||
      destMatch.el.currentSrc ||
      destMatch.el.src;

    const naturalAspect =
      currentImgEl && currentImgEl.naturalWidth > 0 && currentImgEl.naturalHeight > 0
        ? currentImgEl.naturalWidth / currentImgEl.naturalHeight
        : destMatch.el.naturalWidth > 0 && destMatch.el.naturalHeight > 0
          ? destMatch.el.naturalWidth / destMatch.el.naturalHeight
          : destRect.width / Math.max(destRect.height, 1);

    let startRect: RectLike;
    if (currentImgEl) {
      const liveRect = currentImgEl.getBoundingClientRect();
      if (liveRect.width > 0 && liveRect.height > 0) {
        startRect = computeContainedRect(liveRect, naturalAspect);
      } else {
        startRect = computeContainedRect(
          computeAlbumImageContainerRect(vw, vh, isMobile),
          naturalAspect
        );
      }
    } else {
      startRect = computeContainedRect(
        computeAlbumImageContainerRect(vw, vh, isMobile),
        naturalAspect
      );
    }

    const flight = computeHeroFlight({
      sourceRect: destRect,
      sourceRadius: destRadius,
      targetRect: startRect,
      naturalAspect,
    });

    flightToken += 1;
    hiddenSourceKey.value = destMatch.sourceKey;
    heroPhase.value = 'leaving';
    heroFlight.value = {
      token: flightToken,
      phase: 'leaving',
      src,
      targetRect: flight.targetRect,
      fromTransform: flight.toTransform,
      toTransform: flight.fromTransform,
      fromClipPath: flight.toClipPath,
      toClipPath: flight.fromClipPath,
      duration: isMobile ? 320 : 340,
    };

    return true;
  };

  const finishHeroLeave = (token: number) => {
    if (token !== flightToken) {
      return;
    }

    heroPhase.value = 'idle';
    heroFlight.value = null;
    hiddenSourceKey.value = null;
    activeHeroOrigin.value = null;
  };

  const closeAlbumModal = async (
    currentImgEl?: HTMLImageElement | null,
    fallbackSrc?: string
  ) => {
    startReturnFlight(currentImgEl, fallbackSrc);

    const isAlbumRoute = router.currentRoute.value.name === ALBUM_ROUTE_NAME;
    const canGoBackInApp = Boolean(window.history.state?.back);

    if (isAlbumRoute && canGoBackInApp) {
      await router.back();
      return;
    }

    await router.push({ name: 'home' });
  };

  return {
    isAnyModalOpen,
    heroPhase,
    activeHeroOrigin,
    heroFlight,
    hiddenSourceKey,
    modalImageReady,
    isHeroOpening,
    isHeroLeaving,
    isStagePushedBack,
    openAlbumModal,
    closeAlbumModal,
    notifyModalImageReady,
    markHeroEnterLanded,
    finishHeroEnter,
    startReturnFlight,
    finishHeroLeave,
    resetHeroState,
  };
});
