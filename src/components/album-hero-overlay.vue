<template>
  <teleport to="body">
    <div
      v-if="heroFlight"
      ref="overlayRef"
      class="album-hero-overlay"
      :class="{ 'is-mobile': heroFlight.isMobile }"
      aria-hidden="true"
    >
      <div ref="cardRef" class="hero-flip-card" :style="cardStyle">
        <!-- Front face: exact clicked card / banner photo -->
        <div class="hero-face hero-face-front">
          <div class="hero-front-frame" :style="frontFrameStyle">
            <img class="hero-front-img" :src="heroFlight.frontSrc" />
            <div ref="frontSheenRef" class="face-sheen" />
          </div>
        </div>

        <!-- Back face: 1:1 album interior (desktop postcard / mobile viewer) -->
        <div class="hero-face hero-face-back">
          <div v-if="heroFlight.isMobile" class="hero-back-mobile">
            <img class="hero-back-photo" :src="heroFlight.backSrc" />
            <div ref="backSheenRef" class="face-sheen" />
          </div>
          <div v-else class="hero-back-desktop">
            <div class="hero-back-image-pane">
              <img class="hero-back-photo" :src="heroFlight.backSrc" />
            </div>
            <div class="hero-back-info-pane">
              <div class="hero-back-header">
                <div class="hero-stamp-info">
                  <div class="hero-stamp-from">From:</div>
                  <div class="hero-stamp-city">{{ heroFlight.mainArea }}</div>
                  <div class="hero-stamp-pos">{{ heroFlight.subArea }}</div>
                </div>
                <svg-icon
                  name="stamp-full.min"
                  class="hero-stamp-full"
                  :width="135"
                />
              </div>
              <div v-if="heroFlight.title || heroFlight.description" class="hero-back-text">
                <div class="hero-back-title">{{ heroFlight.title }}</div>
                <div class="hero-back-desc">{{ heroFlight.description }}</div>
              </div>
            </div>
            <div ref="backSheenRef" class="face-sheen" />
          </div>
        </div>
      </div>
    </div>
  </teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useAppStore } from '@/store';

const MAX_HOLD_MS = 450;

const appStore = useAppStore();
const { heroFlight, heroPhase, modalImageReady } = storeToRefs(appStore);

const overlayRef = ref<HTMLDivElement | null>(null);
const cardRef = ref<HTMLDivElement | null>(null);
const frontSheenRef = ref<HTMLDivElement | null>(null);
const backSheenRef = ref<HTMLDivElement | null>(null);

let activeAnimations: Animation[] = [];
let holdTimer: ReturnType<typeof setTimeout> | null = null;

const cardStyle = computed(() => {
  const flight = heroFlight.value;
  if (!flight) {
    return {};
  }

  const { targetRect } = flight.metrics;
  return {
    left: `${targetRect.left}px`,
    top: `${targetRect.top}px`,
    width: `${targetRect.width}px`,
    height: `${targetRect.height}px`,
  };
});

const frontFrameStyle = computed(() => {
  const flight = heroFlight.value;
  if (!flight) {
    return {};
  }

  const m = flight.metrics;
  return {
    left: `${m.frontInsetLeftPct}%`,
    top: `${m.frontInsetTopPct}%`,
    width: `${m.frontBoxWidthPct}%`,
    height: `${m.frontBoxHeightPct}%`,
    borderRadius: `${m.frontBorderRadiusPx}px`,
  };
});

const clearTimersAndAnimations = () => {
  if (holdTimer) {
    clearTimeout(holdTimer);
    holdTimer = null;
  }
  activeAnimations.forEach((anim) => anim.cancel());
  activeAnimations = [];
};

const fadeOutAndFinishEnter = (token: number) => {
  if (holdTimer) {
    clearTimeout(holdTimer);
    holdTimer = null;
  }

  const overlay = overlayRef.value;
  if (!overlay || typeof overlay.animate !== 'function') {
    appStore.finishHeroEnter(token);
    return;
  }

  const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 90,
    easing: 'ease-out',
    fill: 'forwards',
  });
  activeAnimations.push(fade);

  fade.onfinish = () => {
    appStore.finishHeroEnter(token);
  };
};

watch(
  () => heroFlight.value?.token,
  async (token) => {
    clearTimersAndAnimations();

    const flight = heroFlight.value;
    if (!flight || !token) {
      return;
    }

    await nextTick();
    const card = cardRef.value;
    if (!card || heroFlight.value?.token !== token) {
      return;
    }

    if (typeof card.animate !== 'function') {
      if (flight.phase === 'entering') {
        appStore.finishHeroEnter(token);
      } else {
        appStore.finishHeroLeave(token);
      }
      return;
    }

    const { startTx, startTy, startScale, flipDirection } = flight.metrics;
    const isEntering = flight.phase === 'entering';
    const d = flipDirection;
    const zPeak = flight.isMobile ? 115 : 185;
    const midLiftY = flight.isMobile ? -12 : -22;
    const midScale = Math.min(1, startScale + (1 - startScale) * 0.6);

    const startFrame = `translate3d(${startTx.toFixed(2)}px, ${startTy.toFixed(2)}px, 0px) scale(${startScale.toFixed(5)}) rotateY(0deg) rotateX(0deg) rotateZ(0deg)`;
    const midFrame = `translate3d(${(startTx * 0.34).toFixed(2)}px, ${(startTy * 0.26 + midLiftY).toFixed(2)}px, ${zPeak}px) scale(${midScale.toFixed(5)}) rotateY(${d * 90}deg) rotateX(9deg) rotateZ(${d * -3}deg)`;
    const endFrame = `translate3d(0px, 0px, 0px) scale(1) rotateY(${d * 180}deg) rotateX(0deg) rotateZ(0deg)`;

    const keyframes: Keyframe[] = isEntering
      ? [
          {
            offset: 0,
            transform: startFrame,
            easing: 'cubic-bezier(0.32, 0.08, 0.24, 1)',
          },
          {
            offset: 0.44,
            transform: midFrame,
            easing: 'cubic-bezier(0.18, 0.88, 0.26, 1)',
          },
          {
            offset: 1,
            transform: endFrame,
          },
        ]
      : [
          {
            offset: 0,
            transform: endFrame,
            easing: 'cubic-bezier(0.34, 0.08, 0.24, 1)',
          },
          {
            offset: 0.46,
            transform: midFrame,
            easing: 'cubic-bezier(0.2, 0.88, 0.28, 1)',
          },
          {
            offset: 1,
            transform: startFrame,
          },
        ];

    const flipAnim = card.animate(keyframes, {
      duration: flight.duration,
      fill: 'forwards',
    });
    activeAnimations.push(flipAnim);

    if (frontSheenRef.value) {
      const frontSheenAnim = frontSheenRef.value.animate(
        isEntering
          ? [
              { offset: 0, transform: 'translateX(-130%) skewX(-18deg)', opacity: 0 },
              { offset: 0.2, opacity: 0.75 },
              { offset: 0.5, transform: 'translateX(130%) skewX(-18deg)', opacity: 0 },
              { offset: 1, transform: 'translateX(130%) skewX(-18deg)', opacity: 0 },
            ]
          : [
              { offset: 0, transform: 'translateX(130%) skewX(-18deg)', opacity: 0 },
              { offset: 0.45, transform: 'translateX(130%) skewX(-18deg)', opacity: 0 },
              { offset: 0.7, opacity: 0.65 },
              { offset: 1, transform: 'translateX(-130%) skewX(-18deg)', opacity: 0 },
            ],
        {
          duration: flight.duration,
          easing: 'ease-out',
          fill: 'forwards',
        }
      );
      activeAnimations.push(frontSheenAnim);
    }

    if (backSheenRef.value) {
      const backSheenAnim = backSheenRef.value.animate(
        isEntering
          ? [
              { offset: 0, transform: 'translateX(-130%) skewX(-18deg)', opacity: 0 },
              { offset: 0.44, transform: 'translateX(-130%) skewX(-18deg)', opacity: 0 },
              { offset: 0.68, opacity: 0.55 },
              { offset: 1, transform: 'translateX(130%) skewX(-18deg)', opacity: 0 },
            ]
          : [
              { offset: 0, transform: 'translateX(130%) skewX(-18deg)', opacity: 0 },
              { offset: 0.22, opacity: 0.5 },
              { offset: 0.5, transform: 'translateX(-130%) skewX(-18deg)', opacity: 0 },
              { offset: 1, transform: 'translateX(-130%) skewX(-18deg)', opacity: 0 },
            ],
        {
          duration: flight.duration,
          easing: 'ease-out',
          fill: 'forwards',
        }
      );
      activeAnimations.push(backSheenAnim);
    }

    flipAnim.onfinish = () => {
      if (heroFlight.value?.token !== token) {
        return;
      }

      if (!isEntering) {
        appStore.finishHeroLeave(token);
        return;
      }

      appStore.markHeroEnterLanded(token);
      if (modalImageReady.value) {
        fadeOutAndFinishEnter(token);
      } else {
        holdTimer = setTimeout(() => {
          holdTimer = null;
          if (heroFlight.value?.token === token) {
            fadeOutAndFinishEnter(token);
          }
        }, MAX_HOLD_MS);
      }
    };
  }
);

watch(
  [modalImageReady, heroPhase],
  ([ready, phase]) => {
    const flight = heroFlight.value;
    if (ready && phase === 'holding' && flight?.phase === 'entering') {
      fadeOutAndFinishEnter(flight.token);
    }
  }
);

onBeforeUnmount(() => {
  clearTimersAndAnimations();
});
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

.album-hero-overlay {
  position: fixed;
  inset: 0;
  z-index: 120;
  pointer-events: none;
  overflow: hidden;
  perspective: 1800px;
  perspective-origin: center center;

  &.is-mobile {
    perspective: 1300px;
  }
}

.hero-flip-card {
  position: fixed;
  transform-style: preserve-3d;
  -webkit-transform-style: preserve-3d;
  transform-origin: center center;
  will-change: transform;
}

.hero-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.hero-face-front {
  transform: rotateY(0deg) translateZ(1px);
}

.hero-front-frame {
  position: absolute;
  overflow: hidden;
  background: #212121;
  box-shadow:
    0 24px 64px rgba(15, 23, 42, 0.34),
    inset 0 0 0 1px rgba(255, 255, 255, 0.2);
}

.hero-front-img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
}

.hero-face-back {
  transform: rotateY(180deg) translateZ(1px);
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 28px 80px rgba(15, 23, 42, 0.28);
}

.album-hero-overlay.is-mobile .hero-face-back {
  border-radius: 0;
  box-shadow: none;
}

.hero-back-mobile {
  position: relative;
  width: 100%;
  height: 100%;
  background: #212121;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-back-desktop {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  background: #fff;
}

.hero-back-image-pane {
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  background: #212121;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-back-photo {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
}

.hero-back-info-pane {
  flex-shrink: 0;
  width: 500px;
  height: 100%;
  padding: 38px 50px 42px;
  box-sizing: border-box;
  background: #fff;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.hero-back-header {
  display: flex;
  gap: 18px;
  flex-shrink: 0;
}

.hero-stamp-info {
  flex: 1;
  width: 100%;
  padding: 8px 4px;
  border-top: 1px solid @ui-color-secondary;
  border-bottom: 1px solid @ui-color-secondary;
}

.hero-stamp-from {
  color: @ui-color-secondary;
  font-size: 12px;
  font-weight: bold;
}

.hero-stamp-city {
  margin-top: 4px;
  font-size: 14px;
  font-weight: bold;
  color: @ui-color-primary;
}

.hero-stamp-pos {
  margin-top: 4px;
  font-size: 16px;
  font-weight: bold;
  color: @ui-color-primary;
}

.hero-stamp-full {
  flex-shrink: 0;
}

.hero-back-text {
  margin-top: 32px;
  overflow: hidden;
}

.hero-back-title {
  font-size: 24px;
  line-height: 1.3;
  text-underline-offset: 16px;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  font-weight: bold;
  margin-bottom: 24px;
  color: #121315;
}

.hero-back-desc {
  font-size: 16px;
  line-height: 3;
  text-underline-offset: 16px;
  text-decoration: underline #999;
  color: #121315;
}

.face-sheen {
  position: absolute;
  inset: -10%;
  pointer-events: none;
  background: linear-gradient(
    112deg,
    rgba(255, 255, 255, 0) 24%,
    rgba(255, 255, 255, 0.36) 48%,
    rgba(255, 255, 255, 0.08) 58%,
    rgba(255, 255, 255, 0) 76%
  );
  opacity: 0;
  will-change: transform, opacity;
}
</style>
