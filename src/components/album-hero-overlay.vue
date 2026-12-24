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
            <img class="hero-front-img sdr-limit" :src="heroFlight.frontSrc" />
          </div>
        </div>

        <!-- Back face: 1:1 album interior (desktop postcard / mobile viewer) -->
        <div class="hero-face hero-face-back">
          <div v-if="heroFlight.isMobile" class="hero-back-mobile">
            <img class="hero-back-photo sdr-limit" :src="heroFlight.backSrc" />
          </div>
          <div v-else class="hero-back-desktop">
            <div class="hero-back-image-pane">
              <img class="hero-back-photo sdr-limit" :src="heroFlight.backSrc" />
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
              <div
                v-if="heroFlight.title || heroFlight.description"
                class="hero-back-text"
              >
                <div class="hero-back-title">{{ heroFlight.title }}</div>
                <div class="hero-back-desc">{{ heroFlight.description }}</div>
              </div>
            </div>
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

const FLIP_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const MAX_HOLD_MS = 1200;

const appStore = useAppStore();
const { heroFlight, heroPhase, modalImageReady } = storeToRefs(appStore);

const overlayRef = ref<HTMLDivElement | null>(null);
const cardRef = ref<HTMLDivElement | null>(null);

let activeAnimation: Animation | null = null;
let fadeAnimation: Animation | null = null;
let holdTimer: ReturnType<typeof setTimeout> | null = null;
let handoffRaf: number | null = null;
let fadingOutToken: number | null = null;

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
  fadingOutToken = null;
  if (holdTimer) {
    clearTimeout(holdTimer);
    holdTimer = null;
  }
  if (handoffRaf !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(handoffRaf);
    handoffRaf = null;
  }
  if (activeAnimation) {
    activeAnimation.cancel();
    activeAnimation = null;
  }
  if (fadeAnimation) {
    fadeAnimation.cancel();
    fadeAnimation = null;
  }
};

const fadeOutAndFinishEnter = async (token: number, instant = false) => {
  if (fadingOutToken === token) {
    return;
  }
  fadingOutToken = token;

  if (holdTimer) {
    clearTimeout(holdTimer);
    holdTimer = null;
  }

  await nextTick();
  if (heroFlight.value?.token !== token) {
    return;
  }

  const startFade = () => {
    handoffRaf = null;
    if (heroFlight.value?.token !== token) {
      return;
    }

    if (instant) {
      appStore.finishHeroEnter(token);
      return;
    }

    const overlay = overlayRef.value;
    if (!overlay || typeof overlay.animate !== 'function') {
      appStore.finishHeroEnter(token);
      return;
    }

    fadeAnimation = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 80,
      easing: 'ease-out',
      fill: 'forwards',
    });

    fadeAnimation.onfinish = () => {
      fadeAnimation = null;
      appStore.finishHeroEnter(token);
    };
  };

  if (typeof requestAnimationFrame === 'function') {
    handoffRaf = requestAnimationFrame(startFade);
  } else {
    startFade();
  }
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

    const startTransform = `translate3d(${startTx.toFixed(2)}px, ${startTy.toFixed(2)}px, 0px) scale(${startScale.toFixed(5)}) rotateY(0deg)`;
    const endTransform = `translate3d(0px, 0px, 0px) scale(1) rotateY(${flipDirection * 180}deg)`;

    activeAnimation = card.animate(
      isEntering
        ? [{ transform: startTransform }, { transform: endTransform }]
        : [{ transform: endTransform }, { transform: startTransform }],
      {
        duration: flight.duration,
        easing: FLIP_EASING,
        fill: 'forwards',
      }
    );

    activeAnimation.onfinish = () => {
      activeAnimation = null;
      if (heroFlight.value?.token !== token) {
        return;
      }

      if (!isEntering) {
        appStore.finishHeroLeave(token);
        return;
      }

      appStore.markHeroEnterLanded(token);
      if (modalImageReady.value) {
        fadeOutAndFinishEnter(token, true);
      } else {
        holdTimer = setTimeout(() => {
          holdTimer = null;
          if (heroFlight.value?.token === token) {
            fadeOutAndFinishEnter(token, false);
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
      fadeOutAndFinishEnter(flight.token, true);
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
  perspective: 2200px;
  perspective-origin: center center;

  &.is-mobile {
    perspective: 1500px;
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
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.14);
}

.hero-front-img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
}

.hero-face-back {
  transform: rotateY(180deg) translateZ(1px);
  border-radius: 6px;
  border: 1px solid rgba(84, 72, 56, 0.12);
  box-sizing: border-box;
  overflow: hidden;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.85),
    0 2px 6px rgba(42, 34, 24, 0.12),
    0 18px 44px rgba(42, 34, 24, 0.16);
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
  background: #f8f5ee;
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
  position: relative;
  flex-shrink: 0;
  width: 500px;
  height: 100%;
  padding: 38px 50px 42px;
  box-sizing: border-box;
  background-color: #f8f5ee;
  background-image: linear-gradient(160deg, #fbf9f4 0%, #f7f3eb 55%, #f2ece0 100%);
  display: flex;
  flex-direction: column;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 24px;
    pointer-events: none;
    background: linear-gradient(
      90deg,
      rgba(46, 38, 28, 0.11) 0%,
      rgba(46, 38, 28, 0.035) 38%,
      rgba(46, 38, 28, 0) 100%
    );
  }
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
  text-decoration: underline rgba(72, 62, 48, 0.38);
  text-decoration-thickness: 1px;
  font-weight: bold;
  margin-bottom: 24px;
  color: #23201b;
}

.hero-back-desc {
  font-size: 16px;
  line-height: 3;
  text-underline-offset: 16px;
  text-decoration: underline rgba(116, 104, 86, 0.36);
  color: #2c2822;
}
</style>
