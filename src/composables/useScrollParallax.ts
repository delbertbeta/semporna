import { nextTick, onMounted, onUnmounted, Ref, watch } from 'vue';
import {
  CARD_PHOTO_SCALE,
  computeCardViewportParallax,
  computeDesktopBannerParallax,
  computeMobileBannerParallax,
  computeScrollProgress,
  computeWallPatternOffset,
  getMasonryColumnWeight,
  SETTLE_EPSILON,
  stepColumnInertia,
} from '@/utils/scroll-parallax';

interface UseScrollParallaxOptions {
  scrollContainerRef: Ref<HTMLElement | null>;
  isMobile: Ref<boolean>;
  isPaused: Ref<boolean>;
  contentTrigger?: Ref<number>;
}

const roundPx = (value: number): number => Math.round(value * 100) / 100;

export const useScrollParallax = ({
  scrollContainerRef,
  isMobile,
  isPaused,
  contentTrigger,
}: UseScrollParallaxOptions) => {
  let rafId: number | null = null;
  let lastFrameTime = 0;
  let lastScrollPos = 0;
  let pendingDelta = 0;
  let inertiaTarget = 0;
  let inertiaCurrent = 0;
  let reducedMotion = false;
  let motionMedia: MediaQueryList | null = null;
  const appliedRevealY = new WeakMap<HTMLElement, number>();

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

    const sidebarProgress = document.querySelector<HTMLElement>(
      '.sidebar-scroll-progress'
    );
    if (sidebarProgress) {
      sidebarProgress.style.transform = 'scaleY(0)';
    }

    if (root) {
      const desktopTrack = root.querySelector<HTMLElement>(
        '.desktop-banner .accordion-track'
      );
      if (desktopTrack) {
        desktopTrack.style.transform = '';
        desktopTrack.style.opacity = '';
      }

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

      root.querySelectorAll<HTMLElement>('.image-box').forEach((box) => {
        if (box.style.transform) {
          box.style.transform = '';
        }
        if (box.style.transformOrigin) {
          box.style.transformOrigin = '';
        }
        if (box.style.opacity) {
          box.style.opacity = '';
        }
        appliedRevealY.delete(box);
      });

      root
        .querySelectorAll<HTMLElement>('.book-photo-window .image')
        .forEach((img) => {
          if (img.style.transform) {
            img.style.transform = '';
          }
        });
    }

    resetMasonryColumns();
    inertiaTarget = 0;
    inertiaCurrent = 0;
    pendingDelta = 0;
  };

  const applyCardViewportParallax = (root: HTMLElement) => {
    const cards = Array.from(root.querySelectorAll<HTMLElement>('.image-box'));
    if (!cards.length) {
      return;
    }

    const vh = window.innerHeight || 800;

    // Batched read phase to avoid layout thrashing
    const measurements = cards.map((box) => {
      const rect = box.getBoundingClientRect();
      const prevReveal = appliedRevealY.get(box) ?? 0;
      const layoutTop = rect.top - prevReveal;
      const img = box.querySelector<HTMLElement>('.book-photo-window .image');
      return { box, img, layoutTop, height: rect.height };
    });

    // Batched write phase
    for (const item of measurements) {
      const { box, img, layoutTop, height } = item;
      const inWindow = layoutTop + height >= -140 && layoutTop <= vh + 140;
      if (!inWindow) {
        continue;
      }

      const state = computeCardViewportParallax(layoutTop, height, vh);

      if (img) {
        const shift = roundPx(state.photoShiftPercent);
        img.style.transform = `translate3d(0, ${shift}%, 0) scale(${CARD_PHOTO_SCALE})`;
      }

      if (state.isFullyRevealed) {
        if (appliedRevealY.get(box)) {
          box.style.transform = '';
          box.style.transformOrigin = '';
          box.style.opacity = '';
          appliedRevealY.delete(box);
        }
      } else {
        const offsetY = roundPx(state.revealOffsetY);
        const scale = roundPx(state.revealScale);
        const rotX = roundPx(state.revealRotateXDeg);
        const opacity = roundPx(state.revealOpacity);
        box.style.transformOrigin = '50% 0%';
        box.style.transform = `perspective(1100px) translate3d(0, ${offsetY}px, 0) scale(${scale}) rotateX(${rotX}deg)`;
        box.style.opacity = String(opacity);
        appliedRevealY.set(box, offsetY);
      }
    }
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
      // 2a. Mobile full-screen banner depth + push-in parallax
      const mobileBanner = root.querySelector<HTMLElement>(
        '.full-screen-banner'
      );
      if (mobileBanner) {
        const bannerHeight = mobileBanner.clientHeight || window.innerHeight;
        const { mediaOffsetY, mediaScale, captionOffsetY, captionOpacity } =
          computeMobileBannerParallax(scrollPos, bannerHeight);
        const slider = mobileBanner.querySelector<HTMLElement>(
          '.full-screen-banner-slider'
        );
        if (slider) {
          slider.style.transform =
            scrollPos > 0
              ? `translate3d(0, ${roundPx(mediaOffsetY)}px, 0) scale(${roundPx(mediaScale)})`
              : '';
        }
        mobileBanner
          .querySelectorAll<HTMLElement>('.info-tag-text')
          .forEach((tag) => {
            tag.style.transform = `translate3d(0, ${roundPx(captionOffsetY)}px, 0)`;
            tag.style.opacity = String(roundPx(captionOpacity));
          });
      }

      // 3a. Mobile per-card viewfinder + spatial reveal parallax
      applyCardViewportParallax(root);

      resetMasonryColumns();
      inertiaTarget = 0;
      inertiaCurrent = 0;
      pendingDelta = 0;
      lastFrameTime = 0;
      return;
    }

    // 1b. Desktop sidebar scroll progress filament
    const sidebarProgress = document.querySelector<HTMLElement>(
      '.sidebar-scroll-progress'
    );
    if (sidebarProgress) {
      const ratio = roundPx(
        computeScrollProgress(scrollPos, root.scrollHeight, root.clientHeight)
      );
      sidebarProgress.style.transform = `scaleY(${ratio})`;
    }

    // 2b. Desktop accordion banner cinematic depth + recession parallax
    const desktopBanner = root.querySelector<HTMLElement>('.desktop-banner');
    if (desktopBanner) {
      const bannerHeight = desktopBanner.offsetHeight || 460;
      const bannerState = computeDesktopBannerParallax(scrollPos, bannerHeight);
      const track = desktopBanner.querySelector<HTMLElement>('.accordion-track');

      if (track) {
        if (scrollPos <= 0.5) {
          if (track.style.transform) {
            track.style.transform = '';
          }
          if (track.style.opacity) {
            track.style.opacity = '';
          }
        } else {
          track.style.transform = `perspective(1200px) translate3d(0, ${roundPx(bannerState.trackOffsetY)}px, 0) scale(${roundPx(bannerState.trackScale)}) rotateX(${roundPx(bannerState.trackTiltDeg)}deg)`;
          track.style.opacity = String(roundPx(bannerState.trackOpacity));
        }
      }

      const roundedMediaY = roundPx(bannerState.mediaOffsetY);
      const roundedMediaScale = roundPx(bannerState.mediaScale);
      const roundedCaptionY = roundPx(bannerState.captionOffsetY);
      const roundedCaptionOp = String(roundPx(bannerState.captionOpacity));

      desktopBanner
        .querySelectorAll<HTMLElement>('.panel-photo')
        .forEach((photo) => {
          photo.style.transform = `translate3d(-50%, calc(-50% + ${roundedMediaY}px), 0) scale(${roundedMediaScale})`;
        });

      desktopBanner
        .querySelectorAll<HTMLElement>('.panel-open-caption-inner')
        .forEach((caption) => {
          caption.style.transform = `translate3d(0, ${roundedCaptionY}px, 0)`;
          caption.style.opacity = roundedCaptionOp;
        });
    }

    // 3b. Desktop masonry column inertia parallax (column 0 stays anchored)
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

    // 4. Desktop per-card viewfinder + spatial reveal parallax
    applyCardViewportParallax(root);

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

  const onResize = () => {
    if (!reducedMotion && !isPaused.value) {
      scheduleFrame();
    }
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
    window.removeEventListener('resize', onResize);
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
    window.addEventListener('resize', onResize, { passive: true });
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
      if (!reducedMotion) {
        scheduleFrame();
      }
    }
  });

  if (contentTrigger) {
    watch(contentTrigger, async () => {
      await nextTick();
      if (!reducedMotion && !isPaused.value) {
        scheduleFrame();
      }
    });
  }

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
