type HdrPhotoLike = {
  image?: {
    hdr?: {
      format?: string;
      headroom?: number;
    } | null;
  };
} | null | undefined;

export type PosterLike = {
  objectPath: string;
  proxied?: {
    '480p'?: string;
    '720p'?: string;
    '1080p'?: string;
  };
};

const JPEG_URL_RE = /\.jpe?g(?:[?#].*)?$/i;

export const hasHdrPhoto = (photo: HdrPhotoLike) => {
  return Boolean(photo?.image?.hdr?.format);
};

export const supportsDynamicRangeLimit = () => {
  return (
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('dynamic-range-limit', 'standard')
  );
};

export const isLikelyHdrUrl = (url?: string) => {
  return Boolean(url && JPEG_URL_RE.test(url));
};

/**
 * Picks a URL for outer list cards or banners so HDR never activates outside the album modal.
 * - Cards (`preferHighResWithCssLimit = false`): prefer 720p/480p SDR WebP directly.
 * - Banners (`preferHighResWithCssLimit = true`): keep high-res `objectPath` when the browser
 *   honors CSS `dynamic-range-limit: standard` or when the poster is already SDR WebP;
 *   fall back to 720p/480p SDR WebP on browsers (e.g. Safari) that ignore `dynamic-range-limit`.
 */
export const getSdrPosterUrl = (
  poster: PosterLike,
  options?: {
    preferHighResWithCssLimit?: boolean;
    cssLimitSupported?: boolean;
  }
) => {
  const sdrFallback = poster.proxied?.['720p'] || poster.proxied?.['480p'];
  if (!options?.preferHighResWithCssLimit) {
    return sdrFallback || poster.objectPath;
  }

  const cssSupported =
    options.cssLimitSupported ?? supportsDynamicRangeLimit();
  if (cssSupported || !isLikelyHdrUrl(poster.objectPath)) {
    return poster.objectPath;
  }

  return sdrFallback || poster.objectPath;
};
