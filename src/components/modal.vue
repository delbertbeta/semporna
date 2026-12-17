<template>
  <transition
    name="modal"
    type="animation"
    :duration="{ enter: 320, leave: 220 }"
    @after-enter="handleAfterEnter"
    @after-leave="handleAfterLeave"
  >
    <div class="modal-container" v-if="visible">
      <div class="modal-mask" @click="$emit('close')"></div>
      <div class="modal-wrapper" :class="{ [`size-${size}`]: true }">
        <div class="card-block">
          <div class="front-box">
            <loading-placeholder :loading="realLoading" />
            <slot></slot>
          </div>
          <transition name="rotate" type="animation">
            <div class="back-box" v-if="!realLoading" />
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
}>();
defineEmits<{
  close: [];
}>();

const entered = ref(getInitialModalEntered(props.visible));

const realLoading = computed(() => getRealModalLoading({
  entered: entered.value,
  loading: props.loading,
}));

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
    background: rgba(223, 223, 223, 0.6);
    z-index: 2;
    opacity: 1;
    backdrop-filter: blur(32px);
  }
}

.modal-enter-active,
.modal-leave-active {
  .modal-mask {
    transition: opacity 240ms var(--ease-out);
  }
}

.modal-enter-active {
  .card-block {
    animation: modal-in 320ms var(--ease-out) both;
  }
}

.modal-leave-active {
  .card-block {
    animation: modal-out 200ms var(--ease-out) both;
  }
}

.modal-enter-from,
.modal-leave-to {
  .modal-mask {
    opacity: 0;
  }
}

.rotate-enter-active {
  animation: rotate 260ms var(--ease-out) both;
}

.rotate-leave-active {
  animation: rotate 200ms var(--ease-out) both reverse;
}

@keyframes modal-in {
  0% {
    opacity: 0;
    transform: translateY(20px) scale(0.96);
  }

  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes modal-out {
  0% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }

  100% {
    opacity: 0;
    transform: translateY(12px) scale(0.97);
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
  .modal-enter-active .card-block {
    animation: modal-fade-in 200ms ease both;
  }

  .modal-leave-active .card-block {
    animation: modal-fade-out 160ms ease both;
  }

  .rotate-enter-active,
  .rotate-leave-active {
    animation: none;
  }
}

@keyframes modal-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes modal-fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
</style>
