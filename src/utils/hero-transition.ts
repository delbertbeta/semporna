export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface HeroFlightKeyframes {
  targetRect: RectLike;
  fromTransform: string;
  toTransform: string;
  fromClipPath: string;
  toClipPath: string;
  scale: number;
}

const DESKTOP_INFO_PANEL_WIDTH = 500;
const DESKTOP_MODAL_RATIO = 0.8;

export const computeAlbumImageContainerRect = (
  viewportWidth: number,
  viewportHeight: number,
  isMobile: boolean
): RectLike => {
  if (isMobile) {
    return {
      left: 0,
      top: 0,
      width: Math.max(viewportWidth, 1),
      height: Math.max(viewportHeight, 1),
    };
  }

  const modalWidth = viewportWidth * DESKTOP_MODAL_RATIO;
  const modalHeight = viewportHeight * DESKTOP_MODAL_RATIO;
  const modalLeft = (viewportWidth - modalWidth) / 2;
  const modalTop = (viewportHeight - modalHeight) / 2;

  return {
    left: modalLeft,
    top: modalTop,
    width: Math.max(modalWidth - DESKTOP_INFO_PANEL_WIDTH, 1),
    height: Math.max(modalHeight, 1),
  };
};

export const computeContainedRect = (
  container: RectLike,
  naturalAspect: number
): RectLike => {
  const safeAspect = naturalAspect > 0 ? naturalAspect : 1;
  const containerAspect = container.width / Math.max(container.height, 1);

  if (safeAspect > containerAspect) {
    const width = container.width;
    const height = width / safeAspect;
    return {
      left: container.left,
      top: container.top + (container.height - height) / 2,
      width,
      height,
    };
  }

  const height = container.height;
  const width = height * safeAspect;
  return {
    left: container.left + (container.width - width) / 2,
    top: container.top,
    width,
    height,
  };
};

export const unscaleRectFromCenter = (
  rect: RectLike,
  scale: number,
  viewportWidth: number,
  viewportHeight: number
): RectLike => {
  if (!scale || Math.abs(scale - 1) < 0.0001) {
    return rect;
  }

  const originX = viewportWidth / 2;
  const originY = viewportHeight / 2;

  return {
    left: originX + (rect.left - originX) / scale,
    top: originY + (rect.top - originY) / scale,
    width: rect.width / scale,
    height: rect.height / scale,
  };
};

export const isRectVisibleInViewport = (
  rect: RectLike,
  viewportWidth: number,
  viewportHeight: number
): boolean => {
  if (rect.width <= 0 || rect.height <= 0) {
    return false;
  }

  return (
    rect.left + rect.width > 0 &&
    rect.left < viewportWidth &&
    rect.top + rect.height > 0 &&
    rect.top < viewportHeight
  );
};

export const computeHeroFlight = ({
  sourceRect,
  sourceRadius,
  targetRect,
  naturalAspect,
}: {
  sourceRect: RectLike;
  sourceRadius: number;
  targetRect: RectLike;
  naturalAspect: number;
}): HeroFlightKeyframes => {
  const safeAspect =
    naturalAspect > 0
      ? naturalAspect
      : sourceRect.width / Math.max(sourceRect.height, 1);
  const sourceAspect = sourceRect.width / Math.max(sourceRect.height, 1);

  let virtualSrcWidth: number;
  let cropXPercent = 0;
  let cropYPercent = 0;

  if (safeAspect > sourceAspect) {
    virtualSrcWidth = sourceRect.height * safeAspect;
    cropXPercent =
      ((virtualSrcWidth - sourceRect.width) / 2 / virtualSrcWidth) * 100;
  } else {
    virtualSrcWidth = sourceRect.width;
    const virtualSrcHeight = sourceRect.width / safeAspect;
    cropYPercent =
      ((virtualSrcHeight - sourceRect.height) / 2 / virtualSrcHeight) * 100;
  }

  const scale = Math.max(virtualSrcWidth / Math.max(targetRect.width, 1), 0.05);
  const tx =
    sourceRect.left +
    sourceRect.width / 2 -
    (targetRect.left + targetRect.width / 2);
  const ty =
    sourceRect.top +
    sourceRect.height / 2 -
    (targetRect.top + targetRect.height / 2);

  const safeRadius = Math.max(sourceRadius, 0) / scale;

  return {
    targetRect,
    scale,
    fromTransform: `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(5)})`,
    toTransform: 'translate3d(0px, 0px, 0) scale(1)',
    fromClipPath: `inset(${cropYPercent.toFixed(3)}% ${cropXPercent.toFixed(3)}% ${cropYPercent.toFixed(3)}% ${cropXPercent.toFixed(3)}% round ${safeRadius.toFixed(2)}px)`,
    toClipPath: 'inset(0% 0% 0% 0% round 0px)',
  };
};
