<template>
  <teleport to="body">
    <div v-if="heroFlight" class="album-hero-overlay" aria-hidden="true">
      <img
        ref="heroImgRef"
        class="album-hero-image"
        :src="heroFlight.src"
        :style="imageStyle"
      />
    </div>
  </teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useAppStore } from '@/store';

const HERO_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const MAX_HOLD_MS = 450;

const appStore = useAppStore();
const { heroFlight, heroPhase, modalImageReady } = storeToRefs(appStore);

const heroImgRef = ref<HTMLImageElement | null>(null);
let activeAnimation: Animation | null = null;
let fadeAnimation: Animation | null = null;
let holdTimer: ReturnType<typeof setTimeout> | null = null;

const imageStyle = computed(() => {
  const flight = heroFlight.value;
  if (!flight) {
    return {};
  }

  return {
    left: `${flight.targetRect.left}px`,
    top: `${flight.targetRect.top}px`,
    width: `${flight.targetRect.width}px`,
    height: `${flight.targetRect.height}px`,
    transform: flight.fromTransform,
    clipPath: flight.fromClipPath,
  };
});

const clearTimersAndAnimations = () => {
  if (holdTimer) {
    clearTimeout(holdTimer);
    holdTimer = null;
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

const fadeOutAndFinishEnter = (token: number) => {
  if (holdTimer) {
    clearTimeout(holdTimer);
    holdTimer = null;
  }

  const el = heroImgRef.value;
  if (!el || typeof el.animate !== 'function') {
    appStore.finishHeroEnter(token);
    return;
  }

  fadeAnimation = el.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 90,
    easing: 'ease-out',
    fill: 'forwards',
  });

  fadeAnimation.onfinish = () => {
    fadeAnimation = null;
    appStore.finishHeroEnter(token);
  };
  fadeAnimation.oncancel = () => {
    fadeAnimation = null;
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
    const el = heroImgRef.value;
    if (!el || heroFlight.value?.token !== token) {
      return;
    }

    if (typeof el.animate !== 'function') {
      if (flight.phase === 'entering') {
        appStore.finishHeroEnter(token);
      } else {
        appStore.finishHeroLeave(token);
      }
      return;
    }

    activeAnimation = el.animate(
      [
        {
          transform: flight.fromTransform,
          clipPath: flight.fromClipPath,
        },
        {
          transform: flight.toTransform,
          clipPath: flight.toClipPath,
        },
      ],
      {
        duration: flight.duration,
        easing: HERO_EASING,
        fill: 'forwards',
      }
    );

    activeAnimation.onfinish = () => {
      activeAnimation = null;
      if (heroFlight.value?.token !== token) {
        return;
      }

      if (flight.phase === 'leaving') {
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

    activeAnimation.oncancel = () => {
      activeAnimation = null;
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
.album-hero-overlay {
  position: fixed;
  inset: 0;
  z-index: 120;
  pointer-events: none;
  overflow: hidden;
}

.album-hero-image {
  position: fixed;
  display: block;
  object-fit: fill;
  transform-origin: center center;
  will-change: transform, clip-path, opacity;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
</style>
