<!-- src/components/mobile-modal-wrapper.vue -->
<template>
  <transition
    name="mobile-modal"
    :duration="{ enter: 360, leave: 260 }"
    @after-enter="handleAfterEnter"
    @after-leave="handleAfterLeave"
  >
    <div
      class="mobile-modal-container"
      :style="originStyle"
      v-if="visible"
    >
      <loading-placeholder :loading="Boolean(loading)" theme="black" />
      <slot></slot>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { computed, onUnmounted, watch } from 'vue';
import LoadingPlaceholder from './loading-placeholder.vue';

const props = defineProps<{
  visible: boolean;
  loading?: boolean;
  origin?: { x: number; y: number } | null;
}>();

const originStyle = computed(() => {
  if (!props.origin) {
    return { transformOrigin: 'center center' };
  }

  return {
    transformOrigin: `${props.origin.x}px ${props.origin.y}px`,
  };
});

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
  bodyHeight: '',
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
  scrollLockState.bodyHeight = body.style.height;

  documentElement.style.overflow = 'hidden';
  documentElement.style.overscrollBehavior = 'none';
  body.style.overflow = 'visible';
  body.style.height = 'auto';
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
  body.style.height = scrollLockState.bodyHeight;
  window.scrollTo(0, scrollLockState.scrollY);

  scrollLockState.locked = false;
};

const handleAfterEnter = () => {};

const handleAfterLeave = () => {
  unlockDocumentScroll();
};

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      lockDocumentScroll();
    }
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
  will-change: transform, opacity;
}

.mobile-modal-enter-active {
  transition:
    opacity 280ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 360ms cubic-bezier(0.22, 1, 0.36, 1);
}

.mobile-modal-leave-active {
  transition:
    opacity 220ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
}

.mobile-modal-enter-from {
  opacity: 0;
  transform: scale(0.76);
}

.mobile-modal-leave-to {
  opacity: 0;
  transform: scale(0.78);
}

@media (prefers-reduced-motion: reduce) {
  .mobile-modal-enter-from,
  .mobile-modal-leave-to {
    transform: none;
  }
}
</style>
