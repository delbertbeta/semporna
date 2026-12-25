export type MobileBannerVariant = 'peek' | 'print' | 'cinema';

export const DEFAULT_MOBILE_BANNER_VARIANT: MobileBannerVariant = 'peek';

const MOBILE_BANNER_ALIASES: Record<string, MobileBannerVariant> = {
  peek: 'peek',
  '1': 'peek',
  a: 'peek',
  print: 'print',
  '2': 'print',
  b: 'print',
  cinema: 'cinema',
  '3': 'cinema',
  c: 'cinema',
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
): boolean => variant !== 'cinema';
