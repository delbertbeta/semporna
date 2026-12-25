<!-- src/components/mobile-modal-wrapper.vue -->
<template>
  <Teleport to="body">
    <template v-if="visible">
      <div class="mobile-safari-edge-shim mobile-safari-edge-shim--top" aria-hidden="true" />
      <div class="mobile-safari-edge-shim mobile-safari-edge-shim--bottom" aria-hidden="true" />
    </template>
  </Teleport>
  <transition
    name="mobile-modal"
    :duration="{ enter: 400, leave: 320 }"
    @after-enter="handleAfterEnter"
    @after-leave="handleAfterLeave"
  >
    <div
      class="mobile-modal-container"
      :data-modal-intro-stage="introStage"
      v-if="visible"
    >
      <loading-placeholder :loading="Boolean(loading)" theme="black" />
      <slot></slot>
    </div>
  </transition>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue';
import LoadingPlaceholder from './loading-placeholder.vue';
import { IntroStage } from '@/utils/intro-animation';

const props = withDefaults(
  defineProps<{
    visible: boolean;
    loading?: boolean;
    introStage?: IntroStage;
  }>(),
  {
    introStage: 'done',
  }
);

const scrollLockState = {
  locked: false,
  darkBackdropApplied: false,
  homeStageHidden: false,
  homeStageVisibility: '',
  scrollY: 0,
  htmlOverflow: '',
  htmlOverscrollBehavior: '',
  htmlBackgroundColor: '',
  htmlColorScheme: '',
  bodyOverflow: '',
  bodyBackgroundColor: '',
  bodyPosition: '',
  bodyTop: '',
  bodyLeft: '',
  bodyRight: '',
  bodyWidth: '',
  bodyHeight: '',
};

const applyDarkDocumentBackdrop = () => {
  if (scrollLockState.darkBackdropApplied || typeof document === 'undefined') {
    return;
  }
  const { body, documentElement } = document;
  scrollLockState.htmlBackgroundColor = documentElement.style.backgroundColor;
  scrollLockState.htmlColorScheme = documentElement.style.colorScheme;
  scrollLockState.bodyBackgroundColor = body.style.backgroundColor;
  documentElement.style.backgroundColor = '#000000';
  documentElement.style.colorScheme = 'dark';
  body.style.backgroundColor = '#000000';
  scrollLockState.darkBackdropApplied = true;
};

const restoreDocumentBackdrop = () => {
  if (!scrollLockState.darkBackdropApplied || typeof document === 'undefined') {
    return;
  }
  const { body, documentElement } = document;
  documentElement.style.backgroundColor = scrollLockState.htmlBackgroundColor;
  documentElement.style.colorScheme = scrollLockState.htmlColorScheme;
  body.style.backgroundColor = scrollLockState.bodyBackgroundColor;
  scrollLockState.darkBackdropApplied = false;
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

const hideUnderlyingHomeStage = () => {
  if (scrollLockState.homeStageHidden || typeof document === 'undefined') {
    return;
  }
  const stage = document.querySelector('.home-stage') as HTMLElement | null;
  if (!stage) {
    return;
  }
  scrollLockState.homeStageVisibility = stage.style.visibility;
  stage.style.visibility = 'hidden';
  scrollLockState.homeStageHidden = true;
};

const restoreUnderlyingHomeStage = () => {
  if (!scrollLockState.homeStageHidden || typeof document === 'undefined') {
    return;
  }
  const stage = document.querySelector('.home-stage') as HTMLElement | null;
  if (stage) {
    stage.style.visibility = scrollLockState.homeStageVisibility;
  }
  scrollLockState.homeStageHidden = false;
};

const unlockDocumentScroll = () => {
  restoreUnderlyingHomeStage();
  restoreDocumentBackdrop();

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

const handleAfterEnter = () => {
  if (props.visible) {
    hideUnderlyingHomeStage();
  }
};

const handleAfterLeave = () => {
  unlockDocumentScroll();
};

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      applyDarkDocumentBackdrop();
      lockDocumentScroll();
    } else {
      restoreUnderlyingHomeStage();
      restoreDocumentBackdrop();
    }
  },
  {
    immediate: true,
  }
);

onMounted(() => {
  if (props.visible) {
    hideUnderlyingHomeStage();
  }
});

onUnmounted(() => {
  unlockDocumentScroll();
});
</script>

<style lang="less" scoped>
.mobile-modal-container {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: #000000;
  overflow: hidden;
  overscroll-behavior: contain;
}

.mobile-modal-enter-active {
  will-change: transform;
  transition: transform 400ms cubic-bezier(0.32, 0.72, 0, 1);
}

.mobile-modal-leave-active {
  will-change: transform;
  transition: transform 320ms cubic-bezier(0.32, 0.72, 0, 1);
}

.mobile-modal-enter-from,
.mobile-modal-leave-to {
  transform: translate3d(0, 100%, 0);
}

@media (prefers-reduced-motion: reduce) {
  .mobile-modal-enter-active,
  .mobile-modal-leave-active {
    will-change: auto;
    transition: opacity 200ms ease;
  }

  .mobile-modal-enter-from,
  .mobile-modal-leave-to {
    transform: none;
    opacity: 0;
  }
}
</style>

<style lang="less">
.mobile-safari-edge-shim {
  position: fixed;
  left: 0;
  right: 0;
  height: 6px;
  background-color: #000000;
  pointer-events: none;
  z-index: 101;
}

.mobile-safari-edge-shim--top {
  top: 0;
}

.mobile-safari-edge-shim--bottom {
  bottom: 0;
}
</style>
