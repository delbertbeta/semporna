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

const props = defineProps<{
  visible: boolean;
  size: 'small' | 'large' | 'middle';
  loading?: boolean;
  heroMode?: boolean;
  heroActive?: boolean;
  heroFlipping?: boolean;
  heroOpening?: boolean;
  heroLeaving?: boolean;
}>();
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
      box-shadow: 0px 0px 20px rgba(0, 0, 0, 0.11);
      height: 100%;
      width: 100%;

      .front-box {
        position: absolute;
        top: 0;
        width: 100%;
        height: 100%;
        background-color: #fff;
        box-shadow: 0px 0px 20px rgba(0, 0, 0, 0.11);
        z-index: 101;
        border-radius: 4px;
        overflow: hidden;
      }

      .back-box {
        position: absolute;
        top: 0;
        width: 100%;
        height: 100%;
        z-index: 100;
        background-color: #f2f2f2;
        transform: rotate(3deg);
        box-shadow: 0px 0px 20px rgba(0, 0, 0, 0.11);
        border-radius: 4px;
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
    background: rgba(223, 223, 223, 0.68);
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

@media (prefers-reduced-motion: reduce) {
  .hero-modal-enter-from .card-block,
  .hero-modal-leave-to .card-block {
    transform: none;
  }
}
</style>
