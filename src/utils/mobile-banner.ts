export type MobileBannerVariant = 'cereal' | 'diptych' | 'kinetic';

export const DEFAULT_MOBILE_BANNER_VARIANT: MobileBannerVariant = 'cereal';

const MOBILE_BANNER_ALIASES: Record<string, MobileBannerVariant> = {
  cereal: 'cereal',
  '1': 'cereal',
  a: 'cereal',
  diptych: 'diptych',
  '2': 'diptych',
  b: 'diptych',
  kinetic: 'kinetic',
  '3': 'kinetic',
  c: 'kinetic',
};

export const parseMobileBannerVariant = (
  search?: string | null
): MobileBannerVariant => {
  if (!search) {
    return DEFAULT_MOBILE_BANNER_VARIANT;
  }

  const normalized = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(normalized);
  const raw = (
    params.get('mb') ??
    params.get('mobileBanner') ??
    params.get('mobilebanner')
  )
    ?.trim()
    .toLowerCase();

  if (!raw) {
    return DEFAULT_MOBILE_BANNER_VARIANT;
  }

  return MOBILE_BANNER_ALIASES[raw] ?? DEFAULT_MOBILE_BANNER_VARIANT;
};

export const usesPaperMobileHeader = (
  variant: MobileBannerVariant
): boolean => variant !== 'kinetic';

export const computeScrollProgress = (
  scrollY: number,
  distance = 260
): number => {
  if (!Number.isFinite(scrollY) || scrollY <= 0 || distance <= 0) {
    return 0;
  }
  return Math.min(scrollY / distance, 1);
};
