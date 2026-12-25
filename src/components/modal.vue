<template>
  <transition
    :name="transitionName"
    :type="heroMode ? undefined : 'animation'"
    :duration="transitionDuration"
    @after-enter="handleAfterEnter"
    @after-leave="handleAfterLeave"
  >
    <div
      class="modal-container"
      :class="{
        'hero-active': heroMode && heroActive,
        'hero-flipping': heroMode && heroFlipping,
        'hero-leaving': heroMode && heroLeaving,
      }"
      :data-modal-intro-stage="introStage"
      v-if="visible"
    >
      <div class="modal-mask" @click="$emit('close')"></div>
      <div class="modal-wrapper" :class="{ [`size-${size}`]: true }">
        <div class="card-block">
          <div class="front-box">
            <loading-placeholder v-if="showLoadingOverlay" :loading="realLoading" />
            <slot></slot>
          </div>
          <transition name="rotate" type="animation">
            <div class="back-box" v-if="showBackBox" />
          </transition>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
import LoadingPlaceholder from './loading-placeholder.vue';
import { computed, ref } from 'vue';
import {
  getInitialModalEntered,
  getRealModalLoading,
} from '@/utils/modal-loading';
import { IntroStage } from '@/utils/intro-animation';

const props = withDefaults(
  defineProps<{
    visible: boolean;
    size: 'small' | 'large' | 'middle';
    loading?: boolean;
    heroMode?: boolean;
    heroActive?: boolean;
    heroFlipping?: boolean;
    heroOpening?: boolean;
    heroLeaving?: boolean;
    introStage?: IntroStage;
  }>(),
  {
    introStage: 'done',
  }
);
defineEmits<{
  close: [];
}>();

const entered = ref(getInitialModalEntered(props.visible));

const realLoading = computed(() =>
  getRealModalLoading({
    entered: props.heroMode ? true : entered.value,
    loading: props.loading,
  })
);

const showLoadingOverlay = computed(
  () => !(props.heroMode && props.heroActive)
);

const showBackBox = computed(() =>
  props.heroMode
    ? !props.heroOpening && !props.heroLeaving
    : !realLoading.value
);

const transitionName = computed(() => (props.heroMode ? 'hero-modal' : 'modal'));

const transitionDuration = computed(() =>
  props.heroMode ? { enter: 480, leave: 380 } : { enter: 450, leave: 400 }
);

const handleAfterEnter = () => {
  entered.value = true;
};

const handleAfterLeave = () => {
  entered.value = false;
};
</script>

<style lang="less" scoped>
.modal-container {
  min-width: 1500px;

  .modal-wrapper {
    position: fixed;
    z-index: 100;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    display: flex;
    align-items: center;
    justify-content: center;

    &.size-small {
      height: 50%;
      width: 50%;
    }

    &.size-middle {
      height: 70%;
      width: 70%;
    }

    &.size-large {
      height: 80%;
      width: 80%;
    }

    .card-block {
      position: relative;
      height: 100%;
      width: 100%;

      .front-box {
        position: absolute;
        top: 0;
        width: 100%;
        height: 100%;
        background-color: #f8f5ee;
        border: 1px solid rgba(84, 72, 56, 0.12);
        box-sizing: border-box;
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.85),
          0 2px 6px rgba(42, 34, 24, 0.12),
          0 18px 44px rgba(42, 34, 24, 0.16),
          0 36px 72px rgba(42, 34, 24, 0.08);
        z-index: 101;
        border-radius: 6px;
        overflow: hidden;
      }

      .back-box {
        position: absolute;
        top: 0;
        width: 100%;
        height: 100%;
        z-index: 100;
        background-color: #ebe5da;
        background-image:
          url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E"),
          linear-gradient(155deg, #f0ebe0 0%, #e5ded0 100%);
        border: 1px solid rgba(84, 72, 56, 0.16);
        box-sizing: border-box;
        transform: rotate(3deg);
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.62),
          inset 0 -1px 0 rgba(64, 52, 38, 0.14),
          0 10px 28px rgba(42, 34, 24, 0.12),
          0 26px 56px rgba(42, 34, 24, 0.1);
        border-radius: 6px;
        overflow: hidden;
      }
    }
  }

  .modal-mask {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background: radial-gradient(
      circle at 50% 44%,
      rgba(236, 231, 223, 0.62) 0%,
      rgba(208, 202, 192, 0.78) 100%
    );
    z-index: 2;
    opacity: 1;
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }

  &.hero-flipping .card-block,
  &.hero-leaving .card-block {
    opacity: 0;
    pointer-events: none;
  }

  &[data-modal-intro-stage='loading'] {
    .modal-mask,
    .card-block {
      opacity: 0;
    }
  }

  &[data-modal-intro-stage='entering'] {
    .modal-mask {
      animation: modal-deep-mask-in 480ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .card-block .front-box {
      animation: modal-deep-card-in 600ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .card-block .back-box {
      animation: modal-deep-back-fan 420ms cubic-bezier(0.22, 1, 0.36, 1) 180ms
        both;
    }
  }
}

.modal-enter-active,
.modal-leave-active {
  .modal-mask {
    transition: opacity 0.3s ease-in-out;
  }
}

.modal-enter-active {
  .card-block {
    animation: bounce-in 0.45s cubic-bezier(0.58, -0.01, 0.24, 1.3) both;
  }
}

.modal-leave-active {
  .card-block {
    animation: bounce-out 0.3s cubic-bezier(0.42, 0, 1, 0.31) both;
  }
}

.modal-enter-from,
.modal-leave-to {
  .modal-mask {
    opacity: 0;
  }
}

.hero-modal-enter-active {
  .modal-mask {
    transition: opacity 360ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  &:not(.hero-active) .card-block {
    transition:
      opacity 280ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
  }
}

.hero-modal-leave-active {
  .modal-mask {
    transition: opacity 340ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  &:not(.hero-active) .card-block {
    transition:
      opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
  }
}

.hero-modal-enter-from {
  .modal-mask {
    opacity: 0;
  }

  &:not(.hero-active) .card-block {
    opacity: 0;
    transform: scale(0.95);
  }
}

.hero-modal-leave-to {
  .modal-mask {
    opacity: 0;
  }

  &:not(.hero-active) .card-block {
    opacity: 0;
    transform: scale(0.93);
  }
}

.rotate-enter-active {
  animation-name: rotate;
  animation-duration: 300ms;
  animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  animation-fill-mode: both;
}

.rotate-leave-active {
  animation-name: rotate;
  animation-duration: 200ms;
  animation-timing-function: ease-out;
  animation-direction: reverse;
  animation-fill-mode: both;
}

@keyframes bounce-in {
  0% {
    opacity: 0;
    transform: translateY(60%);
  }

  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes bounce-out {
  0% {
    opacity: 1;
    transform: translateY(0);
  }

  100% {
    opacity: 0;
    transform: translateY(20%);
  }
}

@keyframes rotate {
  0% {
    transform: rotate(0);
  }

  100% {
    transform: rotate(3deg);
  }
}

@keyframes modal-deep-mask-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes modal-deep-card-in {
  from {
    opacity: 0;
    transform: scale(0.955) translateY(14px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes modal-deep-back-fan {
  from {
    opacity: 0;
    transform: rotate(0deg);
  }
  to {
    opacity: 1;
    transform: rotate(3deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .modal-container[data-modal-intro-stage] {
    .modal-mask,
    .card-block,
    .card-block .front-box,
    .card-block .back-box {
      opacity: 1 !important;
      animation: none !important;
    }
  }

  .hero-modal-enter-from .card-block,
  .hero-modal-leave-to .card-block {
    transform: none;
  }
}
</style>
