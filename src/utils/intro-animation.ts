export type IntroVariant = 'curtain' | 'darkroom' | 'choreo' | 'off';
export type IntroStage = 'loading' | 'entering' | 'done';

export const DEFAULT_INTRO_VARIANT: IntroVariant = 'curtain';

export interface IntroTimingConfig {
  minDisplayMs: number;
  handoffDelayMs: number;
  exitDurationMs: number;
  stageDurationMs: number;
}

export const INTRO_TIMING: Record<IntroVariant, IntroTimingConfig> = {
  curtain: {
    minDisplayMs: 520,
    handoffDelayMs: 140,
    exitDurationMs: 560,
    stageDurationMs: 1150,
  },
  darkroom: {
    minDisplayMs: 620,
    handoffDelayMs: 120,
    exitDurationMs: 480,
    stageDurationMs: 1250,
  },
  choreo: {
    minDisplayMs: 280,
    handoffDelayMs: 80,
    exitDurationMs: 260,
    stageDurationMs: 980,
  },
  off: {
    minDisplayMs: 0,
    handoffDelayMs: 0,
    exitDurationMs: 0,
    stageDurationMs: 0,
  },
};

const INTRO_VARIANT_ALIASES: Record<string, IntroVariant> = {
  curtain: 'curtain',
  '1': 'curtain',
  a: 'curtain',
  darkroom: 'darkroom',
  '2': 'darkroom',
  b: 'darkroom',
  choreo: 'choreo',
  '3': 'choreo',
  c: 'choreo',
  off: 'off',
  none: 'off',
  '0': 'off',
};

export const parseIntroVariant = (search?: string | null): IntroVariant => {
  if (!search) {
    return DEFAULT_INTRO_VARIANT;
  }

  const normalized = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(normalized);
  const raw = params.get('intro')?.trim().toLowerCase();

  if (!raw) {
    return DEFAULT_INTRO_VARIANT;
  }

  return INTRO_VARIANT_ALIASES[raw] ?? DEFAULT_INTRO_VARIANT;
};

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
