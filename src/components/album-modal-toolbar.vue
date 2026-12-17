<template>
  <div class="toolbar-container">
    <button
      class="button fullscreen-btn"
      type="button"
      aria-label="全屏查看"
      @click="emit('fullScreenClick')"
      @mouseenter="expandIconRef?.startAnimation()"
      @mouseleave="expandIconRef?.stopAnimation()"
    >
      <ExpandIcon ref="expandIconRef" :size="18" />
    </button>

    <Popover class="relative" v-slot="{ open }">
      <PopoverButton class="outline-none block">
        <div
          class="button exif-btn"
          :class="{ active: open }"
          aria-label="照片 EXIF 信息"
          @mouseenter="infoIconRef?.startAnimation()"
          @mouseleave="infoIconRef?.stopAnimation()"
        >
          <InfoIcon ref="infoIconRef" :size="18" />
        </div>
      </PopoverButton>
      <transition name="toolbar-popover">
        <PopoverPanel class="exif-popover-panel absolute right-0 z-10 mt-3 w-80">
          <album-exif-panel :photo="photo" />
        </PopoverPanel>
      </transition>
    </Popover>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue';
import type { IconControls } from '@animateicons/vue';
import { ExpandIcon, InfoIcon } from '@animateicons/vue/lucide';
import { AlbumRes } from '@/typings';
import AlbumExifPanel from './album-exif-panel.vue';

defineProps<{
  photo?: AlbumRes['photos'][0] | null;
}>();

const emit = defineEmits<{
  (e: 'fullScreenClick'): void;
}>();

const expandIconRef = ref<IconControls | null>(null);
const infoIconRef = ref<IconControls | null>(null);
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

.toolbar-container {
  position: absolute;
  z-index: 2;
  right: 24px;
  top: 24px;
  display: flex;
  gap: 12px;
}

.button {
  border: 0;
  padding: 6px;
  height: 32px;
  width: 32px;
  box-sizing: border-box;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  font-weight: bold;
  background-color: rgba(255, 255, 255, 0.78);
  cursor: pointer;
  border-radius: 6px;
  backdrop-filter: blur(8px);
  color: @ui-color-divider;
  transition:
    background-color 160ms ease,
    color 160ms ease,
    box-shadow 180ms ease,
    transform 140ms var(--ease-out);

  &:active {
    transform: scale(0.94);
  }

  &.active {
    background-color: rgba(255, 255, 255, 0.96);
    color: @ui-color-primary;
    box-shadow: 0 0 0 1.5px rgba(97, 138, 84, 0.35);
  }
}

.exif-popover-panel {
  transform-origin: top right;
}

.toolbar-popover-enter-active {
  transition:
    opacity 180ms var(--ease-out),
    transform 180ms var(--ease-out);
}

.toolbar-popover-leave-active {
  transition:
    opacity 140ms var(--ease-out),
    transform 140ms var(--ease-out);
}

.toolbar-popover-enter-from,
.toolbar-popover-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.96);
}

.toolbar-popover-enter-to,
.toolbar-popover-leave-from {
  opacity: 1;
  transform: translateY(0) scale(1);
}

@media (hover: hover) and (pointer: fine) {
  .button:hover {
    background-color: rgba(255, 255, 255, 0.94);
    color: #20262e;
  }

  .button.active:hover {
    color: @ui-color-primary;
  }
}

@media (prefers-reduced-motion: reduce) {
  .toolbar-popover-enter-from,
  .toolbar-popover-leave-to {
    transform: none;
  }
}
</style>
