type SliderAlbumPhoto = {
  id?: number | string | null;
  isPost?: boolean;
};

type SliderAlbum = {
  id?: number | string | null;
  photos?: SliderAlbumPhoto[] | null;
} | null;

export const getInitialAlbumPhotoIndex = (album: SliderAlbum): number => {
  const photos = album?.photos;
  if (!photos?.length) {
    return 0;
  }

  const posterIndex = photos.findIndex((photo) => Boolean(photo.isPost));
  return posterIndex >= 0 ? posterIndex : 0;
};

export const getAlbumSliderKey = (album: SliderAlbum) => {
  if (!album?.id || !album.photos?.length) {
    return 'album-empty';
  }

  const photoIds = album.photos
    .map((photo) => photo.id ?? 'unknown')
    .join(',');

  return `album-${album.id}:${photoIds}`;
};

export const getIndicatorDotScale = (distance: number): number => {
  const d = Math.abs(distance);
  if (d === 0) return 1;
  if (d === 1) return 0.82;
  if (d === 2) return 0.66;
  return 0.52;
};

export const getIndicatorDotOpacity = (distance: number): number => {
  const d = Math.abs(distance);
  if (d === 0) return 1;
  if (d === 1) return 0.65;
  if (d === 2) return 0.45;
  return 0.32;
};

export const resolveScrubSlideIndex = (
  clientX: number,
  rectLeft: number,
  rectWidth: number,
  total: number
): number => {
  if (total <= 1 || rectWidth <= 0) {
    return 0;
  }

  const ratio = Math.min(1, Math.max(0, (clientX - rectLeft) / rectWidth));
  return Math.min(total - 1, Math.floor(ratio * total));
};
