<template>
  <div class="toolbar-container">
    <transition name="live-photo-control">
      <div v-if="isLivePhoto" class="live-photo-control">
        <button
          class="button live-photo-btn"
          :class="{ playing: livePhotoPlaying }"
          type="button"
          aria-label="重播实况照片"
          @click="emit('livePhotoReplay')"
        >
          <live-photo-icon :size="19" :playing="livePhotoPlaying" />
        </button>
        <div class="live-photo-menu">
          <album-live-photo-panel
            :muted="livePhotoMuted"
            :autoplay="livePhotoAutoplay"
            :playing="livePhotoPlaying"
            @replay="emit('livePhotoReplay')"
            @update:muted="emit('update:livePhotoMuted', $event)"
            @update:autoplay="emit('update:livePhotoAutoplay', $event)"
          />
        </div>
      </div>
    </transition>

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
import { computed, ref } from 'vue';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue';
import type { IconControls } from '@animateicons/vue';
import { ExpandIcon, InfoIcon } from '@animateicons/vue/lucide';
import { AlbumRes } from '@/typings';
import AlbumExifPanel from './album-exif-panel.vue';
import AlbumLivePhotoPanel from './album-live-photo-panel.vue';
import LivePhotoIcon from './live-photo-icon.vue';
import { hasLivePhoto } from '@/utils/live-photo';

const props = withDefaults(
  defineProps<{
    photo?: AlbumRes['photos'][0] | null;
    livePhotoMuted: boolean;
    livePhotoAutoplay: boolean;
    livePhotoPlaying?: boolean;
  }>(),
  {
    livePhotoPlaying: false,
  }
);

const emit = defineEmits<{
  (e: 'fullScreenClick'): void;
  (e: 'livePhotoReplay'): void;
  (e: 'update:livePhotoMuted', value: boolean): void;
  (e: 'update:livePhotoAutoplay', value: boolean): void;
}>();

const expandIconRef = ref<IconControls | null>(null);
const infoIconRef = ref<IconControls | null>(null);

const isLivePhoto = computed(() => hasLivePhoto(props.photo));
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

.live-photo-btn.playing {
  background-color: rgba(255, 255, 255, 0.92);
  color: @ui-color-primary;
}

.live-photo-control {
  position: relative;
}

.live-photo-control::after {
  content: '';
  position: absolute;
  left: -12px;
  right: 0;
  top: 100%;
  height: 12px;
}

.live-photo-control:focus-within .button {
  background-color: rgba(255, 255, 255, 0.94);
  color: @ui-color-primary;
}

.live-photo-control:focus-within .live-photo-menu {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0) scale(1);
}

.live-photo-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 12px);
  width: 216px;
  transform-origin: top right;
  opacity: 0;
  pointer-events: none;
  transform: translateY(-4px) scale(0.96);
  transition:
    opacity 180ms var(--ease-out),
    transform 180ms var(--ease-out);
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

.live-photo-control-enter-active,
.live-photo-control-leave-active {
  transition:
    opacity 720ms cubic-bezier(0.76, 0.09, 0.215, 1),
    transform 720ms cubic-bezier(0.76, 0.09, 0.215, 1);
}

.live-photo-control-enter-from,
.live-photo-control-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.live-photo-control-enter-to,
.live-photo-control-leave-from {
  opacity: 1;
  transform: translateY(0);
}

@media (hover: hover) and (pointer: fine) {
  .button:hover {
    background-color: rgba(255, 255, 255, 0.94);
    color: #20262e;
  }

  .button.active:hover,
  .live-photo-btn.playing:hover {
    color: @ui-color-primary;
  }

  .live-photo-control:hover .button {
    background-color: rgba(255, 255, 255, 0.94);
    color: @ui-color-primary;
  }

  .live-photo-control:hover .live-photo-menu {
    opacity: 1;
    pointer-events: auto;
    transform: translateY(0) scale(1);
  }

  .live-photo-btn:hover :deep(.live-photo-svg:not(.is-playing) .live-photo-ring) {
    transform: rotate(30deg);
  }

  .live-photo-btn:hover :deep(.live-photo-svg:not(.is-playing) .live-photo-inner) {
    transform: scale(1.06);
  }

  .live-photo-btn:hover :deep(.live-photo-svg:not(.is-playing) .live-photo-core) {
    transform: scale(0.88);
  }
}

@media (prefers-reduced-motion: reduce) {
  .toolbar-popover-enter-from,
  .toolbar-popover-leave-to,
  .live-photo-control-enter-from,
  .live-photo-control-leave-to,
  .live-photo-menu {
    transform: none;
  }

  .live-photo-btn:hover :deep(.live-photo-ring),
  .live-photo-btn:hover :deep(.live-photo-inner),
  .live-photo-btn:hover :deep(.live-photo-core) {
    transform: none;
  }
}
</style>
