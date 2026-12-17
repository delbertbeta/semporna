export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FlipCardMetrics {
  targetRect: RectLike;
  startTx: number;
  startTy: number;
  startScale: number;
  frontClipPath: string;
  frontInsetTopPct: number;
  frontInsetLeftPct: number;
  frontBoxWidthPct: number;
  frontBoxHeightPct: number;
  frontBorderRadiusPx: number;
  flipDirection: 1 | -1;
}

const DESKTOP_MODAL_RATIO = 0.8;

export const computeAlbumModalRect = (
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

  const width = Math.max(viewportWidth * DESKTOP_MODAL_RATIO, 1);
  const height = Math.max(viewportHeight * DESKTOP_MODAL_RATIO, 1);

  return {
    left: (viewportWidth - width) / 2,
    top: (viewportHeight - height) / 2,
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

export const computeFlipCardMetrics = ({
  sourceRect,
  sourceRadius,
  targetRect,
  viewportWidth,
}: {
  sourceRect: RectLike;
  sourceRadius: number;
  targetRect: RectLike;
  viewportWidth: number;
}): FlipCardMetrics => {
  const safeTargetW = Math.max(targetRect.width, 1);
  const safeTargetH = Math.max(targetRect.height, 1);

  // Uniform scale large enough so scaled targetRect encloses sourceRect with zero aspect distortion
  const startScale = Math.max(
    sourceRect.width / safeTargetW,
    sourceRect.height / safeTargetH,
    0.05
  );

  const scaledW = safeTargetW * startScale;
  const scaledH = safeTargetH * startScale;

  const insetXPct = Math.max(0, ((scaledW - sourceRect.width) / 2 / scaledW) * 100);
  const insetYPct = Math.max(0, ((scaledH - sourceRect.height) / 2 / scaledH) * 100);
  const boxWidthPct = Math.max(0, 100 - insetXPct * 2);
  const boxHeightPct = Math.max(0, 100 - insetYPct * 2);

  const sourceCenterX = sourceRect.left + sourceRect.width / 2;
  const sourceCenterY = sourceRect.top + sourceRect.height / 2;
  const targetCenterX = targetRect.left + safeTargetW / 2;
  const targetCenterY = targetRect.top + safeTargetH / 2;

  const startTx = sourceCenterX - targetCenterX;
  const startTy = sourceCenterY - targetCenterY;
  const compensatedRadius = Math.max(sourceRadius, 0) / startScale;

  // Cards on the left flip rightward (+180deg); cards on the right flip leftward (-180deg)
  const flipDirection: 1 | -1 = sourceCenterX <= viewportWidth / 2 ? 1 : -1;

  return {
    targetRect,
    startTx,
    startTy,
    startScale,
    frontClipPath: `inset(${insetYPct.toFixed(3)}% ${insetXPct.toFixed(3)}% ${insetYPct.toFixed(3)}% ${insetXPct.toFixed(3)}% round ${compensatedRadius.toFixed(2)}px)`,
    frontInsetTopPct: insetYPct,
    frontInsetLeftPct: insetXPct,
    frontBoxWidthPct: boxWidthPct,
    frontBoxHeightPct: boxHeightPct,
    frontBorderRadiusPx: compensatedRadius,
    flipDirection,
  };
};
