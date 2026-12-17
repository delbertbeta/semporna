<template>
  <teleport to="body">
    <Transition name="fullscreen-fade">
      <div
        v-if="image"
        class="fullscreen-viewer-container fixed w-full h-full top-0 left-0 backdrop-blur cursor-zoom-out"
        @click="onClose"
      >
        <button
          class="absolute right-10 top-10 rounded-full size-12 close-button flex justify-center items-center"
          type="button"
          aria-label="关闭全屏预览"
          @click.stop="onClose"
        >
          <x-mark-icon class="size-7 text-white close-svg" />
        </button>
        <img
          class="fullscreen-viewer-image object-contain"
          :class="{ 'is-expanded': isExpanded }"
          :src="imageSrc"
          :style="imageTransformStyle"
        />
      </div>
    </Transition>
  </teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { XMarkIcon } from '@heroicons/vue/24/outline';

const props = defineProps<{
  image?: HTMLImageElement;
  onClose: () => void;
}>();

const isExpanded = ref(false);
const initialTransform = ref('translate3d(0, 0, 0) scale(0.95)');
let raf1 = 0;
let raf2 = 0;

const imageSrc = computed(() => props.image?.src);

const computeFlipTransform = (img: HTMLImageElement) => {
  if (
    typeof window === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 'translate3d(0, 0, 0) scale(1)';
  }

  const rect = img.getBoundingClientRect();
  const naturalWidth = img.naturalWidth;
  const naturalHeight = img.naturalHeight;

  if (!rect.width || !rect.height || !naturalWidth || !naturalHeight) {
    return 'translate3d(0, 0, 0) scale(0.95)';
  }

  const ratio = naturalWidth / naturalHeight;
  const containerRatio = rect.width / rect.height;

  const sourceWidth =
    ratio > containerRatio ? rect.width : rect.height * ratio;
  const sourceHeight =
    ratio > containerRatio ? rect.width / ratio : rect.height;
  const sourceCenterX = rect.left + rect.width / 2;
  const sourceCenterY = rect.top + rect.height / 2;

  const targetBoxWidth = window.innerWidth * 0.9;
  const targetBoxHeight = window.innerHeight * 0.9;
  const targetBoxRatio = targetBoxWidth / targetBoxHeight;
  const targetWidth =
    ratio > targetBoxRatio ? targetBoxWidth : targetBoxHeight * ratio;
  const targetHeight =
    ratio > targetBoxRatio ? targetBoxWidth / ratio : targetBoxHeight;

  const targetCenterX = window.innerWidth / 2;
  const targetCenterY = window.innerHeight / 2;

  const deltaX = sourceCenterX - targetCenterX;
  const deltaY = sourceCenterY - targetCenterY;
  const scale = Math.max(
    0.1,
    Math.min(sourceWidth / targetWidth, sourceHeight / targetHeight)
  );

  return `translate3d(${deltaX.toFixed(1)}px, ${deltaY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
};

const imageTransformStyle = computed(() => ({
  transform: isExpanded.value
    ? 'translate3d(0, 0, 0) scale(1)'
    : initialTransform.value,
}));

const cancelPendingFrames = () => {
  if (raf1) {
    window.cancelAnimationFrame(raf1);
    raf1 = 0;
  }
  if (raf2) {
    window.cancelAnimationFrame(raf2);
    raf2 = 0;
  }
};

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.image) {
    props.onClose();
  }
};

watch(
  () => props.image,
  (image) => {
    cancelPendingFrames();

    if (!image) {
      isExpanded.value = false;
      window.removeEventListener('keydown', handleKeydown);
      return;
    }

    initialTransform.value = computeFlipTransform(image);
    isExpanded.value = false;
    window.addEventListener('keydown', handleKeydown);

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        isExpanded.value = true;
      });
    });
  }
);

onBeforeUnmount(() => {
  cancelPendingFrames();
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style lang="less" scoped>
.fullscreen-viewer-container {
  background-color: rgba(0, 0, 0, 0.82);
  z-index: 101;
}

.fullscreen-viewer-image {
  position: fixed;
  left: 5%;
  top: 5%;
  width: 90%;
  height: 90%;
  transform-origin: center center;
  will-change: transform;
  transition: transform 280ms var(--ease-out);
}

.close-button {
  border: 0;
  background-color: rgba(0, 0, 0, 0.72);
  cursor: pointer;
  z-index: 2;
  transition:
    background-color 160ms ease,
    transform 140ms var(--ease-out);

  &:active {
    transform: scale(0.92);
  }

  .close-svg {
    transition: transform 200ms var(--ease-out);
  }
}

@media (hover: hover) and (pointer: fine) {
  .close-button:hover {
    background-color: rgba(255, 255, 255, 0.2);

    .close-svg {
      transform: rotate(90deg);
    }
  }
}

.fullscreen-fade-enter-active {
  transition: opacity 220ms var(--ease-out);
}

.fullscreen-fade-leave-active {
  transition: opacity 180ms var(--ease-out);

  .fullscreen-viewer-image {
    transition:
      transform 180ms var(--ease-out),
      opacity 180ms var(--ease-out);
  }
}

.fullscreen-fade-enter-from,
.fullscreen-fade-leave-to {
  opacity: 0;

  .fullscreen-viewer-image {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .fullscreen-viewer-image {
    transition: opacity 180ms ease;
  }

  .close-button:hover .close-svg {
    transform: none;
  }
}
</style>
