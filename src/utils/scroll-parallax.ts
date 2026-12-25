export const DESKTOP_BANNER_BLEED = 56;
export const BG_PATTERN_TILE_SIZE = 520;
export const MAX_COLUMN_INERTIA = 52;
export const SETTLE_EPSILON = 0.08;
export const CARD_PHOTO_SCALE = 1.11;
export const CARD_PHOTO_SHIFT_PERCENT = 4.8;

const COLUMN_WEIGHTS = [0, 1.0, -0.78, 0.86, -0.58] as const;

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export interface DesktopBannerParallaxState {
  mediaOffsetY: number;
  mediaScale: number;
  trackOffsetY: number;
  trackScale: number;
  trackTiltDeg: number;
  trackOpacity: number;
  captionOffsetY: number;
  captionOpacity: number;
}

export interface MobileBannerParallaxState {
  mediaOffsetY: number;
  mediaScale: number;
  captionOffsetY: number;
  captionOpacity: number;
}

export interface CardViewportParallaxState {
  photoShiftPercent: number;
  revealOffsetY: number;
  revealScale: number;
  revealRotateXDeg: number;
  revealOpacity: number;
  isFullyRevealed: boolean;
}

export const computeDesktopBannerParallax = (
  scrollTop: number,
  bannerHeight: number
): DesktopBannerParallaxState => {
  const safeScroll = Math.max(0, scrollTop);
  const safeHeight = Math.max(1, bannerHeight);
  const progress = clamp(safeScroll / safeHeight, 0, 1);

  return {
    mediaOffsetY: clamp(
      safeScroll * 0.28,
      -DESKTOP_BANNER_BLEED,
      DESKTOP_BANNER_BLEED
    ),
    mediaScale: 1 + progress * 0.08,
    trackOffsetY: progress * 26,
    trackScale: 1 - progress * 0.055,
    trackTiltDeg: progress * 3.5,
    trackOpacity: clamp(1 - progress * 0.48, 0.52, 1),
    captionOffsetY: -(progress * 34),
    captionOpacity: clamp(1 - progress * 0.85, 0.15, 1),
  };
};

export const computeMobileBannerParallax = (
  scrollY: number,
  bannerHeight: number
): MobileBannerParallaxState => {
  const safeScroll = Math.max(0, scrollY);
  const safeHeight = Math.max(1, bannerHeight);
  const progress = clamp(safeScroll / safeHeight, 0, 1);

  return {
    mediaOffsetY: clamp(safeScroll * 0.38, 0, safeHeight * 0.46),
    mediaScale: 1 + progress * 0.08,
    captionOffsetY: -(progress * 48),
    captionOpacity: clamp(1 - progress * 0.9, 0.1, 1),
  };
};

export const computeCardViewportParallax = (
  layoutTop: number,
  cardHeight: number,
  viewportHeight: number
): CardViewportParallaxState => {
  const safeVh = Math.max(1, viewportHeight);
  const safeHeight = Math.max(1, cardHeight);

  // Normalized card center travel from bottom edge (-1) to top edge (+1)
  const center = layoutTop + safeHeight * 0.5;
  const travel = clamp((safeVh * 0.5 - center) / (safeVh * 0.5 + safeHeight * 0.5), -1, 1);
  const photoShiftPercent = travel * CARD_PHOTO_SHIFT_PERCENT;

  // Scroll-scrubbed spatial reveal in the bottom 34% of the viewport
  const revealZone = safeVh * 0.34;
  const rawReveal = clamp((safeVh - layoutTop) / revealZone, 0, 1);
  const eased = 1 - Math.pow(1 - rawReveal, 3);
  const isFullyRevealed = eased >= 0.995;

  return {
    photoShiftPercent,
    revealOffsetY: isFullyRevealed ? 0 : (1 - eased) * 44,
    revealScale: isFullyRevealed ? 1 : 0.93 + eased * 0.07,
    revealRotateXDeg: isFullyRevealed ? 0 : (1 - eased) * 7.5,
    revealOpacity: isFullyRevealed ? 1 : 0.25 + eased * 0.75,
    isFullyRevealed,
  };
};

export const computeWallPatternOffset = (scrollTop: number): number => {
  const safeScroll = Math.max(0, scrollTop);
  const offset = (safeScroll * 0.16) % BG_PATTERN_TILE_SIZE;
  return offset === 0 ? 0 : -offset;
};

export const computeScrollProgress = (
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number
): number => {
  const maxScroll = Math.max(0, scrollHeight - clientHeight);
  if (maxScroll <= 0) {
    return 0;
  }
  return clamp(scrollTop / maxScroll, 0, 1);
};

export const getMasonryColumnWeight = (columnIndex: number): number => {
  if (columnIndex <= 0) {
    return 0;
  }
  return COLUMN_WEIGHTS[columnIndex % COLUMN_WEIGHTS.length];
};

export interface InertiaStepState {
  target: number;
  current: number;
  settled: boolean;
}

export const stepColumnInertia = (
  prevTarget: number,
  prevCurrent: number,
  scrollDelta: number,
  dtMs: number
): InertiaStepState => {
  const dt = clamp(dtMs, 4, 48);
  const decayedTarget = prevTarget * Math.exp(-dt / 145);
  const nextTarget = clamp(
    decayedTarget + scrollDelta * 0.34,
    -MAX_COLUMN_INERTIA,
    MAX_COLUMN_INERTIA
  );
  const followAlpha = 1 - Math.exp(-dt / 92);
  const nextCurrent = prevCurrent + (nextTarget - prevCurrent) * followAlpha;

  if (
    Math.abs(nextTarget) < SETTLE_EPSILON &&
    Math.abs(nextCurrent) < SETTLE_EPSILON
  ) {
    return { target: 0, current: 0, settled: true };
  }

  return {
    target: nextTarget,
    current: nextCurrent,
    settled: false,
  };
};
