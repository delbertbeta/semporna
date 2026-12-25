export type IntroStage = 'loading' | 'entering' | 'done';
export type IntroTarget = 'home' | 'album' | 'none';

export const INTRO_TIMING = {
  minDisplayMs: 620,
  mobileMinDisplayMs: 200,
  handoffDelayMs: 120,
  mobileHandoffDelayMs: 50,
  exitDurationMs: 480,
  mobileExitDurationMs: 260,
  stageDurationMs: 1250,
  mobileStageDurationMs: 620,
  deepLinkTimeoutMs: 4000,
} as const;

// Non-uniform shrinking intervals (50, 42, 36, 30, 24ms); cards beyond index 5 arrive together
export const CARD_INTRO_STAGGER_MS = [0, 50, 92, 128, 158, 182] as const;

export const getCardIntroDelayMs = (index: number): number => {
  if (!Number.isFinite(index) || index <= 0) {
    return CARD_INTRO_STAGGER_MS[0];
  }
  const clamped = Math.min(Math.floor(index), CARD_INTRO_STAGGER_MS.length - 1);
  return CARD_INTRO_STAGGER_MS[clamped];
};

// Non-uniform shrinking intervals (60, 50, 40, 35ms) for the 5 accordion panels
export const BANNER_PANEL_STAGGER_MS = [0, 60, 110, 150, 185] as const;

export const getBannerPanelIntroDelayMs = (index: number): number => {
  if (!Number.isFinite(index) || index <= 0) {
    return BANNER_PANEL_STAGGER_MS[0];
  }
  const clamped = Math.min(
    Math.floor(index),
    BANNER_PANEL_STAGGER_MS.length - 1
  );
  return BANNER_PANEL_STAGGER_MS[clamped];
};
