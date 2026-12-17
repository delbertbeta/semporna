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
          <live-photo-icon :size="20" :playing="livePhotoPlaying" />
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
    >
      <svg
        class="fullscreen-svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          class="corner corner-tl"
          d="M9 4.5H4.5V9M4.5 4.5L9.75 9.75"
          stroke="currentColor"
          stroke-width="1.65"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          class="corner corner-tr"
          d="M15 4.5H19.5V9M19.5 4.5L14.25 9.75"
          stroke="currentColor"
          stroke-width="1.65"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          class="corner corner-bl"
          d="M9 19.5H4.5V15M4.5 19.5L9.75 14.25"
          stroke="currentColor"
          stroke-width="1.65"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          class="corner corner-br"
          d="M15 19.5H19.5V15M19.5 19.5L14.25 14.25"
          stroke="currentColor"
          stroke-width="1.65"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>

    <Popover class="relative" v-slot="{ open }">
      <PopoverButton class="outline-none block">
        <div
          class="button exif-btn"
          :class="{ active: open }"
          aria-label="照片 EXIF 信息"
        >
          <InformationCircleIcon class="size-5 exif-svg" />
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
import { computed } from 'vue';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue';
import { InformationCircleIcon } from '@heroicons/vue/24/outline';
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

.fullscreen-svg {
  display: block;
  overflow: visible;

  .corner {
    transition: transform 180ms var(--ease-out);
  }
}

.exif-svg {
  transition: transform 180ms var(--ease-out);
}

.exif-btn.active .exif-svg {
  transform: scale(1.06);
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

.live-photo-control-enter-active {
  transition:
    opacity 200ms var(--ease-out),
    transform 200ms var(--ease-out);
}

.live-photo-control-leave-active {
  transition:
    opacity 150ms var(--ease-out),
    transform 150ms var(--ease-out);
}

.live-photo-control-enter-from,
.live-photo-control-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.95);
}

.live-photo-control-enter-to,
.live-photo-control-leave-from {
  opacity: 1;
  transform: translateY(0) scale(1);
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

  .live-photo-btn:hover :deep(.live-photo-svg:not(.is-playing) .live-photo-core) {
    transform: scale(0.86);
  }

  .fullscreen-btn:hover {
    .corner-tl {
      transform: translate(-1.5px, -1.5px);
    }
    .corner-tr {
      transform: translate(1.5px, -1.5px);
    }
    .corner-bl {
      transform: translate(-1.5px, 1.5px);
    }
    .corner-br {
      transform: translate(1.5px, 1.5px);
    }
  }

  .exif-btn:hover .exif-svg {
    transform: scale(1.08);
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
  .live-photo-btn:hover :deep(.live-photo-core),
  .fullscreen-btn:hover .corner,
  .exif-btn:hover .exif-svg {
    transform: none;
  }
}
</style>
