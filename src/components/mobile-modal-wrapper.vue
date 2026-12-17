<!-- src/components/mobile-modal-wrapper.vue -->
<template>
  <transition
    name="mobile-modal"
    :duration="{ enter: 360, leave: 280 }"
    @after-enter="handleAfterEnter"
    @after-leave="handleAfterLeave"
  >
    <div class="mobile-modal-container" v-if="visible">
      <loading-placeholder :loading="realLoading" />
      <slot></slot>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import LoadingPlaceholder from './loading-placeholder.vue';
import {
  getInitialModalEntered,
  getRealModalLoading,
} from '@/utils/modal-loading';

const props = defineProps<{
  visible: boolean;
  loading?: boolean;
}>();

const entered = ref(getInitialModalEntered(props.visible));
const realLoading = computed(() => getRealModalLoading({
  entered: entered.value,
  loading: props.loading,
}));

const scrollLockState = {
  locked: false,
  scrollY: 0,
  htmlOverflow: '',
  htmlOverscrollBehavior: '',
  bodyOverflow: '',
  bodyPosition: '',
  bodyTop: '',
  bodyLeft: '',
  bodyRight: '',
  bodyWidth: '',
};

const lockDocumentScroll = () => {
  if (scrollLockState.locked || typeof window === 'undefined') {
    return;
  }

  const { body, documentElement } = document;

  scrollLockState.locked = true;
  scrollLockState.scrollY = window.scrollY;
  scrollLockState.htmlOverflow = documentElement.style.overflow;
  scrollLockState.htmlOverscrollBehavior = documentElement.style.overscrollBehavior;
  scrollLockState.bodyOverflow = body.style.overflow;
  scrollLockState.bodyPosition = body.style.position;
  scrollLockState.bodyTop = body.style.top;
  scrollLockState.bodyLeft = body.style.left;
  scrollLockState.bodyRight = body.style.right;
  scrollLockState.bodyWidth = body.style.width;

  documentElement.style.overflow = 'hidden';
  documentElement.style.overscrollBehavior = 'none';
  body.style.overflow = 'hidden';
  body.style.position = 'fixed';
  body.style.top = `-${scrollLockState.scrollY}px`;
  body.style.left = '0';
  body.style.right = '0';
  body.style.width = '100%';
};

const unlockDocumentScroll = () => {
  if (!scrollLockState.locked || typeof window === 'undefined') {
    return;
  }

  const { body, documentElement } = document;

  documentElement.style.overflow = scrollLockState.htmlOverflow;
  documentElement.style.overscrollBehavior = scrollLockState.htmlOverscrollBehavior;
  body.style.overflow = scrollLockState.bodyOverflow;
  body.style.position = scrollLockState.bodyPosition;
  body.style.top = scrollLockState.bodyTop;
  body.style.left = scrollLockState.bodyLeft;
  body.style.right = scrollLockState.bodyRight;
  body.style.width = scrollLockState.bodyWidth;
  window.scrollTo(0, scrollLockState.scrollY);

  scrollLockState.locked = false;
};

const handleAfterEnter = () => {
  entered.value = true;
};

const handleAfterLeave = () => {
  entered.value = false;
};

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      lockDocumentScroll();
      return;
    }

    entered.value = false;
    unlockDocumentScroll();
  },
  {
    immediate: true,
  }
);

onUnmounted(() => {
  unlockDocumentScroll();
});
</script>

<style lang="less" scoped>
.mobile-modal-container {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: #212121;
  overflow: hidden;
  overscroll-behavior: contain;
}

.mobile-modal-enter-active {
  animation: slide-up 360ms var(--ease-drawer) both;
}

.mobile-modal-leave-active {
  animation: slide-down 280ms var(--ease-drawer) both;
}

@media (prefers-reduced-motion: reduce) {
  .mobile-modal-enter-active {
    animation: mobile-fade-in 200ms ease both;
  }

  .mobile-modal-leave-active {
    animation: mobile-fade-out 160ms ease both;
  }
}

@keyframes mobile-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes mobile-fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

@keyframes slide-up {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}

@keyframes slide-down {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(100%);
  }
}
</style>
