export type MobileBannerVariant = 'accordion' | 'loupe';

export const DEFAULT_MOBILE_BANNER_VARIANT: MobileBannerVariant = 'accordion';

const MOBILE_BANNER_ALIASES: Record<string, MobileBannerVariant> = {
  accordion: 'accordion',
  '2': 'accordion',
  a: 'accordion',
  loupe: 'loupe',
  '3': 'loupe',
  b: 'loupe',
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

export const resolveScrubFrameIndex = (
  clientX: number,
  rectLeft: number,
  rectWidth: number,
  count: number
): number => {
  if (count <= 1 || rectWidth <= 0) {
    return 0;
  }
  const ratio = (clientX - rectLeft) / rectWidth;
  const clamped = Math.min(Math.max(ratio, 0), 0.999999);
  return Math.floor(clamped * count);
};
