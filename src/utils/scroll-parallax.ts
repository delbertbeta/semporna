export const DESKTOP_BANNER_BLEED = 36;
export const BG_PATTERN_TILE_SIZE = 520;
export const MAX_COLUMN_INERTIA = 24;
export const SETTLE_EPSILON = 0.08;

const COLUMN_WEIGHTS = [0, 0.78, -0.46, 0.56, -0.34] as const;

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export interface BannerParallaxState {
  mediaOffsetY: number;
  captionOffsetY: number;
  captionOpacity: number;
}

export const computeDesktopBannerParallax = (
  scrollTop: number,
  bannerHeight: number
): BannerParallaxState => {
  const safeScroll = Math.max(0, scrollTop);
  const safeHeight = Math.max(1, bannerHeight);
  const progress = clamp(safeScroll / safeHeight, 0, 1);

  return {
    mediaOffsetY: clamp(
      safeScroll * 0.18,
      -DESKTOP_BANNER_BLEED,
      DESKTOP_BANNER_BLEED
    ),
    captionOffsetY: -(progress * 22),
    captionOpacity: clamp(1 - progress * 0.65, 0.35, 1),
  };
};

export const computeMobileBannerParallax = (
  scrollY: number,
  bannerHeight: number
): BannerParallaxState => {
  const safeScroll = Math.max(0, scrollY);
  const safeHeight = Math.max(1, bannerHeight);
  const progress = clamp(safeScroll / safeHeight, 0, 1);

  return {
    mediaOffsetY: clamp(safeScroll * 0.24, 0, safeHeight * 0.35),
    captionOffsetY: -(progress * 28),
    captionOpacity: clamp(1 - progress * 0.72, 0.28, 1),
  };
};

export const computeWallPatternOffset = (scrollTop: number): number => {
  const safeScroll = Math.max(0, scrollTop);
  const offset = (safeScroll * 0.12) % BG_PATTERN_TILE_SIZE;
  return offset === 0 ? 0 : -offset;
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
  const decayedTarget = prevTarget * Math.exp(-dt / 115);
  const nextTarget = clamp(
    decayedTarget + scrollDelta * 0.22,
    -MAX_COLUMN_INERTIA,
    MAX_COLUMN_INERTIA
  );
  const followAlpha = 1 - Math.exp(-dt / 85);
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
