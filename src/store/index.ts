import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { AlbumMeta } from '@/typings';
import router from '@/router';
import {
  ALBUM_ROUTE_NAME,
  buildAlbumRouteLocation,
} from '@/utils/album-route';
import {
  FlipCardMetrics,
  RectLike,
  computeAlbumModalRect,
  computeFlipCardMetrics,
  isRectVisibleInViewport,
  unscaleRectFromCenter,
} from '@/utils/hero-transition';
import {
  INTRO_TIMING,
  IntroStage,
  IntroTarget,
} from '@/utils/intro-animation';

export type HeroSourceKind = 'card' | 'banner';
export type HeroPhase = 'idle' | 'entering' | 'holding' | 'leaving';

export interface HeroOrigin {
  albumId: string;
  sourceKind: HeroSourceKind;
  sourceKey: string;
  rect: RectLike;
  radius: number;
  src: string;
  meta: AlbumMeta;
}

export interface HeroCloseSnapshot {
  imgEl?: HTMLImageElement | null;
  photoSrc?: string;
  title?: string;
  description?: string;
  mainArea?: string;
  subArea?: string;
  albumId?: string;
}

export interface HeroFlightPayload {
  token: number;
  phase: 'entering' | 'leaving';
  isMobile: boolean;
  frontSrc: string;
  backSrc: string;
  mainArea: string;
  subArea: string;
  title: string;
  description: string;
  metrics: FlipCardMetrics;
  duration: number;
}

const MOBILE_BREAKPOINT = 768;

const prefersReducedMotion = () => (
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
);

const isAlbumDeepLinkPath = () => (
  typeof window !== 'undefined' &&
  window.location.pathname.startsWith('/albums/')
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

  const escapedId =
    typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(albumId) : albumId;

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

  const resolveInitialIntroTarget = (): IntroTarget => {
    if (prefersReducedMotion()) {
      return 'none';
    }
    if (
      isAlbumDeepLinkPath() ||
      router.currentRoute.value.name === ALBUM_ROUTE_NAME
    ) {
      return 'album';
    }
    return 'home';
  };

  const introTarget = ref<IntroTarget>(resolveInitialIntroTarget());
  const introStage = ref<IntroStage>(
    introTarget.value === 'none' ? 'done' : 'loading'
  );
  const deepLinkAlbumReady = ref(introTarget.value !== 'album');
  let introDoneTimer: ReturnType<typeof setTimeout> | null = null;
  let deepLinkFallbackTimer: ReturnType<typeof setTimeout> | null = null;

  const clearIntroTimer = () => {
    if (introDoneTimer) {
      clearTimeout(introDoneTimer);
      introDoneTimer = null;
    }
  };

  const clearDeepLinkFallbackTimer = () => {
    if (deepLinkFallbackTimer) {
      clearTimeout(deepLinkFallbackTimer);
      deepLinkFallbackTimer = null;
    }
  };

  const markDeepLinkAlbumReady = () => {
    clearDeepLinkFallbackTimer();
    deepLinkAlbumReady.value = true;
  };

  if (introTarget.value === 'album' && typeof window !== 'undefined') {
    deepLinkFallbackTimer = setTimeout(() => {
      deepLinkAlbumReady.value = true;
      deepLinkFallbackTimer = null;
    }, INTRO_TIMING.deepLinkTimeoutMs);
  }

  const homeIntroStage = computed<IntroStage>(() =>
    introTarget.value === 'home' ? introStage.value : 'done'
  );

  const modalIntroStage = computed<IntroStage>(() =>
    introTarget.value === 'album' ? introStage.value : 'done'
  );

  const completeIntroEntrance = () => {
    clearIntroTimer();
    introStage.value = 'done';
  };

  const beginIntroEntrance = () => {
    if (introStage.value !== 'loading') {
      return;
    }

    if (introTarget.value === 'none' || prefersReducedMotion()) {
      completeIntroEntrance();
      return;
    }

    introStage.value = 'entering';
    clearIntroTimer();
    const isMobileHome =
      introTarget.value === 'home' &&
      typeof window !== 'undefined' &&
      window.innerWidth <= MOBILE_BREAKPOINT;
    const duration = isMobileHome
      ? INTRO_TIMING.mobileStageDurationMs
      : INTRO_TIMING.stageDurationMs;
    introDoneTimer = setTimeout(() => {
      introStage.value = 'done';
      introDoneTimer = null;
    }, duration);
  };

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
    options?: {
      el?: HTMLImageElement | null;
      rectEl?: HTMLElement | null;
      sourceKind?: HeroSourceKind;
    }
  ) => {
    if (!item.id) {
      return;
    }

    if (introStage.value !== 'done') {
      completeIntroEntrance();
    }

    const albumId = String(item.id);
    const sourceKind = options?.sourceKind ?? 'card';
    const sourceEl = options?.el ?? null;
    const rectEl = options?.rectEl ?? sourceEl;

    if (
      typeof window !== 'undefined' &&
      sourceEl &&
      rectEl &&
      window.innerWidth > MOBILE_BREAKPOINT &&
      !prefersReducedMotion()
    ) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = false;
      const rawRect = rectEl.getBoundingClientRect();
      const stageScale = getCurrentStageScale();
      const sourceRect = unscaleRectFromCenter(rawRect, stageScale, vw, vh);

      if (sourceRect.width > 0 && sourceRect.height > 0) {
        const radius = parseElementRadius(sourceEl);
        const src =
          sourceEl.currentSrc || sourceEl.src || item.poster.objectPath;
        const sourceKey = `${sourceKind}:${albumId}`;

        const targetRect = computeAlbumModalRect(vw, vh, isMobile);
        const metrics = computeFlipCardMetrics({
          sourceRect,
          sourceRadius: radius,
          targetRect,
          viewportWidth: vw,
        });

        flightToken += 1;
        activeHeroOrigin.value = {
          albumId,
          sourceKind,
          sourceKey,
          rect: sourceRect,
          radius,
          src,
          meta: item,
        };
        hiddenSourceKey.value = sourceKey;
        modalImageReady.value = false;
        heroPhase.value = 'entering';
        heroFlight.value = {
          token: flightToken,
          phase: 'entering',
          isMobile,
          frontSrc: src,
          backSrc: src,
          mainArea: item.mainArea || '',
          subArea: item.subArea || '',
          title: '',
          description: '',
          metrics,
          duration: isMobile ? 420 : 480,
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

  const syncHeroBackContent = (content: {
    title?: string;
    description?: string;
    photoSrc?: string;
  }) => {
    if (!heroFlight.value || heroFlight.value.phase !== 'entering') {
      return;
    }

    if (content.title !== undefined) {
      heroFlight.value.title = content.title;
    }
    if (content.description !== undefined) {
      heroFlight.value.description = content.description;
    }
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

  const startReturnFlight = (snapshot?: HeroCloseSnapshot): boolean => {
    if (heroPhase.value === 'leaving') {
      return true;
    }

    const routeAlbumId =
      snapshot?.albumId ||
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
    if (vw <= MOBILE_BREAKPOINT) {
      resetHeroState();
      activeHeroOrigin.value = null;
      return false;
    }
    const isMobile = false;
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

    const destRectEl =
      (destMatch.el
        .closest('.image-box')
        ?.querySelector('.hero-rect-anchor') as HTMLElement | null) ??
      destMatch.el;
    const stageScale = getCurrentStageScale();
    const destRect = unscaleRectFromCenter(
      destRectEl.getBoundingClientRect(),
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
    const targetRect = computeAlbumModalRect(vw, vh, isMobile);
    const metrics = computeFlipCardMetrics({
      sourceRect: destRect,
      sourceRadius: destRadius,
      targetRect,
      viewportWidth: vw,
    });

    const frontSrc =
      destMatch.el.currentSrc ||
      destMatch.el.src ||
      activeHeroOrigin.value?.src ||
      snapshot?.photoSrc ||
      '';
    const backSrc =
      snapshot?.imgEl?.currentSrc ||
      snapshot?.imgEl?.src ||
      snapshot?.photoSrc ||
      frontSrc;

    flightToken += 1;
    hiddenSourceKey.value = destMatch.sourceKey;
    heroPhase.value = 'leaving';
    heroFlight.value = {
      token: flightToken,
      phase: 'leaving',
      isMobile,
      frontSrc,
      backSrc,
      mainArea:
        snapshot?.mainArea || activeHeroOrigin.value?.meta.mainArea || '',
      subArea:
        snapshot?.subArea || activeHeroOrigin.value?.meta.subArea || '',
      title: snapshot?.title || '',
      description: snapshot?.description || '',
      metrics,
      duration: isMobile ? 360 : 400,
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

  const closeAlbumModal = async (snapshot?: HeroCloseSnapshot) => {
    markDeepLinkAlbumReady();
    if (introStage.value !== 'done') {
      completeIntroEntrance();
    }
    startReturnFlight(snapshot);

    const isAlbumRoute = router.currentRoute.value.name === ALBUM_ROUTE_NAME;
    const canGoBackInApp = Boolean(window.history.state?.back);

    if (isAlbumRoute && canGoBackInApp) {
      await router.back();
      return;
    }

    await router.push({ name: 'home' });
  };

  return {
    introTarget,
    introStage,
    homeIntroStage,
    modalIntroStage,
    deepLinkAlbumReady,
    markDeepLinkAlbumReady,
    beginIntroEntrance,
    completeIntroEntrance,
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
    syncHeroBackContent,
    notifyModalImageReady,
    markHeroEnterLanded,
    finishHeroEnter,
    startReturnFlight,
    finishHeroLeave,
    resetHeroState,
  };
});
