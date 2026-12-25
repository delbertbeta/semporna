import { onMounted, onUnmounted, Ref, watch } from 'vue';
import {
  computeDesktopBannerParallax,
  computeMobileBannerParallax,
  computeWallPatternOffset,
  getMasonryColumnWeight,
  SETTLE_EPSILON,
  stepColumnInertia,
} from '@/utils/scroll-parallax';

interface UseScrollParallaxOptions {
  scrollContainerRef: Ref<HTMLElement | null>;
  isMobile: Ref<boolean>;
  isPaused: Ref<boolean>;
}

const roundPx = (value: number): number => Math.round(value * 100) / 100;

export const useScrollParallax = ({
  scrollContainerRef,
  isMobile,
  isPaused,
}: UseScrollParallaxOptions) => {
  let rafId: number | null = null;
  let lastFrameTime = 0;
  let lastScrollPos = 0;
  let pendingDelta = 0;
  let inertiaTarget = 0;
  let inertiaCurrent = 0;
  let reducedMotion = false;
  let motionMedia: MediaQueryList | null = null;

  const getScrollPos = (): number => {
    if (isMobile.value) {
      return window.scrollY || document.documentElement.scrollTop || 0;
    }
    return scrollContainerRef.value?.scrollTop ?? 0;
  };

  const resetMasonryColumns = () => {
    const columns = scrollContainerRef.value?.querySelectorAll<HTMLElement>(
      '.masonry-column'
    );
    columns?.forEach((col) => {
      if (col.style.transform) {
        col.style.transform = '';
      }
    });
  };

  const resetAllTransforms = () => {
    const root = scrollContainerRef.value;

    const wallPattern = document.querySelector<HTMLElement>('.home-bg-pattern');
    if (wallPattern) {
      wallPattern.style.transform = 'translate3d(0, 0, 0)';
    }

    if (root) {
      root
        .querySelectorAll<HTMLElement>('.desktop-banner .panel-photo')
        .forEach((photo) => {
          photo.style.transform = '';
        });

      root
        .querySelectorAll<HTMLElement>(
          '.desktop-banner .panel-open-caption-inner'
        )
        .forEach((caption) => {
          caption.style.transform = '';
          caption.style.opacity = '';
        });

      const mobileSlider = root.querySelector<HTMLElement>(
        '.full-screen-banner .full-screen-banner-slider'
      );
      if (mobileSlider) {
        mobileSlider.style.transform = '';
      }

      root
        .querySelectorAll<HTMLElement>('.full-screen-banner .info-tag-text')
        .forEach((tag) => {
          tag.style.transform = '';
          tag.style.opacity = '';
        });
    }

    resetMasonryColumns();
    inertiaTarget = 0;
    inertiaCurrent = 0;
    pendingDelta = 0;
  };

  const applyFrame = (now: number) => {
    rafId = null;

    if (reducedMotion || isPaused.value) {
      return;
    }

    const scrollPos = getScrollPos();
    const dtMs = lastFrameTime ? now - lastFrameTime : 16.7;
    lastFrameTime = now;

    // 1. Subtle wall paper texture parallax
    const wallPattern = document.querySelector<HTMLElement>('.home-bg-pattern');
    if (wallPattern) {
      const wallY = roundPx(computeWallPatternOffset(scrollPos));
      wallPattern.style.transform = `translate3d(0, ${wallY}px, 0)`;
    }

    const root = scrollContainerRef.value;
    if (!root) {
      return;
    }

    if (isMobile.value) {
      // 2a. Mobile full-screen banner depth parallax
      const mobileBanner = root.querySelector<HTMLElement>(
        '.full-screen-banner'
      );
      if (mobileBanner) {
        const bannerHeight = mobileBanner.clientHeight || window.innerHeight;
        const { mediaOffsetY, captionOffsetY, captionOpacity } =
          computeMobileBannerParallax(scrollPos, bannerHeight);
        const slider = mobileBanner.querySelector<HTMLElement>(
          '.full-screen-banner-slider'
        );
        if (slider) {
          slider.style.transform = `translate3d(0, ${roundPx(mediaOffsetY)}px, 0)`;
        }
        mobileBanner
          .querySelectorAll<HTMLElement>('.info-tag-text')
          .forEach((tag) => {
            tag.style.transform = `translate3d(0, ${roundPx(captionOffsetY)}px, 0)`;
            tag.style.opacity = String(roundPx(captionOpacity));
          });
      }
      resetMasonryColumns();
      inertiaTarget = 0;
      inertiaCurrent = 0;
      pendingDelta = 0;
      return;
    }

    // 2b. Desktop accordion banner window depth parallax
    const desktopBanner = root.querySelector<HTMLElement>('.desktop-banner');
    if (desktopBanner) {
      const bannerHeight = desktopBanner.offsetHeight || 460;
      const { mediaOffsetY, captionOffsetY, captionOpacity } =
        computeDesktopBannerParallax(scrollPos, bannerHeight);
      const roundedMediaY = roundPx(mediaOffsetY);
      const roundedCaptionY = roundPx(captionOffsetY);
      const roundedCaptionOp = String(roundPx(captionOpacity));

      desktopBanner
        .querySelectorAll<HTMLElement>('.panel-photo')
        .forEach((photo) => {
          photo.style.transform = `translate3d(-50%, calc(-50% + ${roundedMediaY}px), 0)`;
        });

      desktopBanner
        .querySelectorAll<HTMLElement>('.panel-open-caption-inner')
        .forEach((caption) => {
          caption.style.transform = `translate3d(0, ${roundedCaptionY}px, 0)`;
          caption.style.opacity = roundedCaptionOp;
        });
    }

    // 3. Desktop masonry column inertia parallax (column 0 stays anchored)
    const step = stepColumnInertia(
      inertiaTarget,
      inertiaCurrent,
      pendingDelta,
      dtMs
    );
    pendingDelta = 0;
    inertiaTarget = step.target;
    inertiaCurrent = step.current;

    const columns = root.querySelectorAll<HTMLElement>('.masonry-column');
    columns.forEach((col, index) => {
      const weight = getMasonryColumnWeight(index);
      if (weight === 0 || step.settled) {
        if (col.style.transform) {
          col.style.transform = '';
        }
        return;
      }

      const colOffset = roundPx(inertiaCurrent * weight);
      if (Math.abs(colOffset) < SETTLE_EPSILON) {
        if (col.style.transform) {
          col.style.transform = '';
        }
      } else {
        col.style.transform = `translate3d(0, ${colOffset}px, 0)`;
      }
    });

    if (!step.settled) {
      rafId = window.requestAnimationFrame(applyFrame);
    } else {
      lastFrameTime = 0;
    }
  };

  const scheduleFrame = () => {
    if (reducedMotion || isPaused.value) {
      return;
    }
    if (rafId === null) {
      rafId = window.requestAnimationFrame(applyFrame);
    }
  };

  const onScroll = () => {
    if (reducedMotion || isPaused.value) {
      return;
    }
    const nextPos = getScrollPos();
    const delta = nextPos - lastScrollPos;
    lastScrollPos = nextPos;
    if (!isMobile.value) {
      pendingDelta += delta;
    }
    scheduleFrame();
  };

  const handleReducedMotionChange = (event: MediaQueryListEvent) => {
    reducedMotion = event.matches;
    if (reducedMotion) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      resetAllTransforms();
    } else {
      lastScrollPos = getScrollPos();
      scheduleFrame();
    }
  };

  const detachListeners = () => {
    scrollContainerRef.value?.removeEventListener('scroll', onScroll);
    window.removeEventListener('scroll', onScroll);
  };

  const attachListeners = () => {
    detachListeners();
    lastScrollPos = getScrollPos();
    if (isMobile.value) {
      window.addEventListener('scroll', onScroll, { passive: true });
    } else {
      scrollContainerRef.value?.addEventListener('scroll', onScroll, {
        passive: true,
      });
    }
    if (!reducedMotion && !isPaused.value) {
      scheduleFrame();
    }
  };

  watch(isMobile, () => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    resetAllTransforms();
    attachListeners();
  });

  watch(isPaused, (paused) => {
    if (paused) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      pendingDelta = 0;
      lastFrameTime = 0;
    } else {
      lastScrollPos = getScrollPos();
      if (!reducedMotion && (inertiaCurrent !== 0 || inertiaTarget !== 0)) {
        scheduleFrame();
      }
    }
  });

  onMounted(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
      reducedMotion = motionMedia.matches;
      motionMedia.addEventListener('change', handleReducedMotionChange);
    }
    attachListeners();
  });

  onUnmounted(() => {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    detachListeners();
    motionMedia?.removeEventListener('change', handleReducedMotionChange);
    motionMedia = null;
    resetAllTransforms();
  });
};
