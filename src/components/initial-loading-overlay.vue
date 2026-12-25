<template>
  <div
    v-if="visible"
    class="initial-loading-overlay"
    :class="[
      `is-variant-${introVariant}`,
      { 'is-leaving': isLeaving },
    ]"
    aria-hidden="true"
  >
    <div v-if="introVariant === 'darkroom'" class="darkroom-frame">
      <span class="frame-corner frame-corner--tl" />
      <span class="frame-corner frame-corner--tr" />
      <span class="frame-corner frame-corner--bl" />
      <span class="frame-corner frame-corner--br" />
    </div>

    <div class="overlay-mark">
      <img
        class="overlay-logo"
        src="../assets/img/logo.png"
        alt=""
      />
      <div v-if="introVariant !== 'choreo'" class="overlay-wordmark">
        Delbert &amp; Shyrii
      </div>
      <div
        v-if="introVariant === 'curtain' || introVariant === 'darkroom'"
        class="overlay-line"
      >
        <span class="overlay-line-fill" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useAppStore } from '@/store';
import { INTRO_TIMING } from '@/utils/intro-animation';

const props = defineProps<{
  loading: boolean;
}>();

const appStore = useAppStore();
const { introVariant } = storeToRefs(appStore);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isBypassMode = () =>
  introVariant.value === 'off' || prefersReducedMotion();

const visible = ref(props.loading);
const isLeaving = ref(false);
const shownAt = ref(props.loading ? Date.now() : 0);

let waitTimer: ReturnType<typeof setTimeout> | null = null;
let handoffTimer: ReturnType<typeof setTimeout> | null = null;
let unmountTimer: ReturnType<typeof setTimeout> | null = null;

const clearTimers = () => {
  if (waitTimer) {
    clearTimeout(waitTimer);
    waitTimer = null;
  }
  if (handoffTimer) {
    clearTimeout(handoffTimer);
    handoffTimer = null;
  }
  if (unmountTimer) {
    clearTimeout(unmountTimer);
    unmountTimer = null;
  }
};

const startExitSequence = () => {
  if (!visible.value || isLeaving.value) {
    appStore.beginIntroEntrance();
    return;
  }

  const timing = INTRO_TIMING[introVariant.value];
  const reduced = isBypassMode();
  const handoffMs = reduced ? 0 : timing.handoffDelayMs;
  const exitMs = reduced ? 180 : timing.exitDurationMs;

  isLeaving.value = true;

  if (handoffMs === 0) {
    appStore.beginIntroEntrance();
  } else {
    handoffTimer = setTimeout(() => {
      appStore.beginIntroEntrance();
      handoffTimer = null;
    }, handoffMs);
  }

  unmountTimer = setTimeout(() => {
    visible.value = false;
    isLeaving.value = false;
    unmountTimer = null;
  }, exitMs);
};

const scheduleReveal = () => {
  clearTimers();

  const timing = INTRO_TIMING[introVariant.value];
  const minDisplayMs = isBypassMode() ? 0 : timing.minDisplayMs;
  const elapsed = Date.now() - shownAt.value;
  const remaining = Math.max(minDisplayMs - elapsed, 0);

  if (remaining === 0) {
    startExitSequence();
    return;
  }

  waitTimer = setTimeout(() => {
    waitTimer = null;
    startExitSequence();
  }, remaining);
};

watch(
  () => props.loading,
  (nextLoading) => {
    if (nextLoading) {
      clearTimers();
      shownAt.value = Date.now();
      isLeaving.value = false;
      visible.value = true;
      return;
    }

    scheduleReveal();
  }
);

onMounted(() => {
  if (!props.loading) {
    scheduleReveal();
  }
});

onBeforeUnmount(() => {
  clearTimers();
});
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

.initial-loading-overlay {
  position: fixed;
  inset: 0;
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: @ui-bg-color;
  color: #2f2a24;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: url('../assets/img/bg-pattern.png');
    background-repeat: repeat;
    opacity: 0.32;
    pointer-events: none;
  }

  &.is-leaving {
    pointer-events: none;
  }
}

.overlay-mark {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  transition:
    opacity 240ms var(--ease-out),
    transform 280ms var(--ease-out);
}

.overlay-logo {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: block;
  animation: mark-enter 420ms var(--ease-out) both;
}

.overlay-wordmark {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: rgba(43, 78, 32, 0.84);
  animation: mark-enter 460ms var(--ease-out) 60ms both;
}

.overlay-line {
  width: 72px;
  height: 1.5px;
  border-radius: 9999px;
  background: rgba(43, 78, 32, 0.14);
  overflow: hidden;
  margin-top: 2px;
}

.overlay-line-fill {
  display: block;
  width: 100%;
  height: 100%;
  background: @ui-color-secondary;
  transform-origin: left center;
  animation: line-sweep 1.1s var(--ease-in-out) infinite;
}

/* Variant A: Editorial Curtain Lift */
.is-variant-curtain {
  clip-path: inset(0 0 0 0);
  transition: clip-path 560ms var(--ease-in-out);

  &.is-leaving {
    clip-path: inset(0 0 100% 0);

    .overlay-mark {
      opacity: 0;
      transform: translateY(-16px);
    }
  }
}

/* Variant B: Darkroom Aperture */
.is-variant-darkroom {
  background: radial-gradient(
    circle at 50% 48%,
    #23201c 0%,
    #171614 68%,
    #11100e 100%
  );
  color: #f7f5f0;
  transition:
    opacity 480ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 480ms cubic-bezier(0.22, 1, 0.36, 1);

  &::before {
    opacity: 0.08;
  }

  .overlay-logo {
    filter: drop-shadow(0 2px 12px rgba(0, 0, 0, 0.45));
  }

  .overlay-wordmark {
    color: rgba(247, 245, 240, 0.86);
  }

  .overlay-line {
    background: rgba(247, 245, 240, 0.14);
  }

  .overlay-line-fill {
    background: rgba(247, 245, 240, 0.78);
  }

  &.is-leaving {
    opacity: 0;
    transform: scale(1.03);

    .overlay-mark {
      opacity: 0;
      transform: scale(0.96);
    }

    .darkroom-frame {
      opacity: 0;
      transform: scale(1.12);
    }
  }
}

.darkroom-frame {
  position: absolute;
  width: min(360px, 72vw);
  height: min(220px, 40vh);
  pointer-events: none;
  transition:
    opacity 360ms var(--ease-out),
    transform 440ms cubic-bezier(0.22, 1, 0.36, 1);
  animation: frame-settle 520ms var(--ease-out) both;
}

.frame-corner {
  position: absolute;
  width: 14px;
  height: 14px;
  border-color: rgba(247, 245, 240, 0.3);
  border-style: solid;
  border-width: 0;
}

.frame-corner--tl {
  top: 0;
  left: 0;
  border-top-width: 1.5px;
  border-left-width: 1.5px;
}

.frame-corner--tr {
  top: 0;
  right: 0;
  border-top-width: 1.5px;
  border-right-width: 1.5px;
}

.frame-corner--bl {
  bottom: 0;
  left: 0;
  border-bottom-width: 1.5px;
  border-left-width: 1.5px;
}

.frame-corner--br {
  bottom: 0;
  right: 0;
  border-bottom-width: 1.5px;
  border-right-width: 1.5px;
}

/* Variant C: Fast Minimal Paper Fade */
.is-variant-choreo,
.is-variant-off {
  transition: opacity 260ms var(--ease-out);

  &.is-leaving {
    opacity: 0;

    .overlay-mark {
      opacity: 0;
      transform: scale(0.95);
    }
  }
}

@keyframes mark-enter {
  from {
    opacity: 0;
    transform: translateY(6px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes frame-settle {
  from {
    opacity: 0;
    transform: scale(0.94);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes line-sweep {
  0% {
    transform: translateX(-100%) scaleX(0.45);
  }
  50% {
    transform: translateX(0%) scaleX(0.7);
  }
  100% {
    transform: translateX(100%) scaleX(0.45);
  }
}

@media (prefers-reduced-motion: reduce) {
  .initial-loading-overlay,
  .is-variant-curtain,
  .is-variant-darkroom,
  .is-variant-choreo,
  .is-variant-off {
    clip-path: none !important;
    transform: none !important;
    transition: opacity 180ms ease !important;

    &.is-leaving {
      opacity: 0;
      clip-path: none !important;
      transform: none !important;
    }
  }

  .overlay-logo,
  .overlay-wordmark,
  .overlay-line-fill,
  .darkroom-frame {
    animation: none;
  }
}
</style>
