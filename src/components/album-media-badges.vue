<template>
  <div
    v-if="menuOpen && isLivePhoto"
    class="media-badges-backdrop"
    @click="closeMenu"
  />
  <div
    v-if="isLivePhoto || showHdr"
    class="media-badges-row"
    :class="{ mobile }"
    @click.stop
  >
    <div v-if="isLivePhoto" class="live-badge-control">
      <div
        class="live-pill"
        :class="{
          playing: livePhotoPlaying,
          open: menuOpen,
        }"
      >
        <button
          class="live-replay-trigger"
          type="button"
          aria-label="重播实况照片"
          @click.stop="emit('livePhotoReplay')"
        >
          <live-photo-icon
            :size="mobile ? 14 : 15"
            :playing="livePhotoPlaying"
          />
          <span>实况</span>
        </button>
        <button
          class="live-menu-trigger"
          type="button"
          aria-label="实况照片设置"
          :aria-expanded="menuOpen"
          @click.stop="toggleMenu"
        >
          <ChevronDownIcon
            :size="mobile ? 13 : 14"
            class="live-chevron"
            :class="{ open: menuOpen }"
          />
        </button>
      </div>

      <transition name="live-dropdown">
        <div v-if="menuOpen" class="live-dropdown" role="menu">
          <button
            class="live-option"
            :class="{ selected: !livePhotoMuted }"
            type="button"
            role="menuitemcheckbox"
            :aria-checked="!livePhotoMuted"
            @click.stop="toggleSound"
          >
            <span class="live-option-left">
              <Volume2Icon
                v-if="!livePhotoMuted"
                ref="soundOnRef"
                :size="15"
              />
              <VolumeXIcon v-else ref="soundOffRef" :size="15" />
              <span>声音</span>
            </span>
            <span class="live-check">
              <CheckIcon
                v-if="!livePhotoMuted"
                ref="soundCheckRef"
                :size="14"
              />
            </span>
          </button>

          <button
            class="live-option"
            :class="{ selected: livePhotoAutoplay }"
            type="button"
            role="menuitemcheckbox"
            :aria-checked="livePhotoAutoplay"
            @click.stop="toggleAutoplay"
          >
            <span class="live-option-left">
              <CirclePlayIcon ref="autoplayIconRef" :size="15" />
              <span>自动播放</span>
            </span>
            <span class="live-check">
              <CheckIcon
                v-if="livePhotoAutoplay"
                ref="autoplayCheckRef"
                :size="14"
              />
            </span>
          </button>
        </div>
      </transition>
    </div>

    <transition name="hdr-badge-fade">
      <span
        v-if="showHdr"
        class="hdr-badge"
        :class="hdrBadgeClass"
        aria-label="HDR 照片"
      >
        HDR
      </span>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import type { IconControls } from '@animateicons/vue';
import {
  CheckIcon,
  ChevronDownIcon,
  CirclePlayIcon,
  Volume2Icon,
  VolumeXIcon,
} from '@animateicons/vue/lucide';
import LivePhotoIcon from './live-photo-icon.vue';

const props = withDefaults(
  defineProps<{
    isLivePhoto: boolean;
    livePhotoMuted: boolean;
    livePhotoAutoplay: boolean;
    livePhotoPlaying?: boolean;
    showHdr: boolean;
    hdrBadgeClass?: string;
    mobile?: boolean;
    photoKey?: string | number | null;
  }>(),
  {
    livePhotoPlaying: false,
    hdrBadgeClass: '',
    mobile: false,
    photoKey: null,
  }
);

const emit = defineEmits<{
  (e: 'livePhotoReplay'): void;
  (e: 'update:livePhotoMuted', value: boolean): void;
  (e: 'update:livePhotoAutoplay', value: boolean): void;
  (e: 'menuOpenChange', open: boolean): void;
}>();

const menuOpen = ref(false);
const soundOnRef = ref<IconControls | null>(null);
const soundOffRef = ref<IconControls | null>(null);
const soundCheckRef = ref<IconControls | null>(null);
const autoplayIconRef = ref<IconControls | null>(null);
const autoplayCheckRef = ref<IconControls | null>(null);

const closeMenu = () => {
  if (!menuOpen.value) {
    return;
  }
  menuOpen.value = false;
  emit('menuOpenChange', false);
};

const toggleMenu = () => {
  menuOpen.value = !menuOpen.value;
  emit('menuOpenChange', menuOpen.value);
};

const toggleSound = async () => {
  const nextMuted = !props.livePhotoMuted;
  emit('update:livePhotoMuted', nextMuted);
  await nextTick();
  if (!nextMuted) {
    soundOnRef.value?.startAnimation();
    soundCheckRef.value?.startAnimation();
  } else {
    soundOffRef.value?.startAnimation();
  }
};

const toggleAutoplay = async () => {
  const nextAutoplay = !props.livePhotoAutoplay;
  emit('update:livePhotoAutoplay', nextAutoplay);
  await nextTick();
  autoplayIconRef.value?.startAnimation();
  if (nextAutoplay) {
    autoplayCheckRef.value?.startAnimation();
  }
};

watch(
  () => [props.photoKey, props.isLivePhoto],
  () => {
    closeMenu();
  }
);

defineExpose({
  closeMenu,
});
</script>

<style lang="less" scoped>
@safe-area-top: env(safe-area-inset-top, 0px);

.media-badges-backdrop {
  position: absolute;
  inset: 0;
  z-index: 10;
}

.media-badges-row {
  position: absolute;
  top: 24px;
  left: 24px;
  height: 32px;
  z-index: 11;
  display: flex;
  align-items: center;
  gap: 8px;

  &.mobile {
    top: calc(@safe-area-top + 56px);
    left: 16px;
    height: 28px;
    gap: 6px;
    transition:
      opacity 200ms var(--ease-out),
      transform 220ms var(--ease-out);
  }
}

.live-badge-control {
  position: relative;
}

.live-pill {
  height: 30px;
  border-radius: 9999px;
  background: rgba(18, 18, 22, 0.48);
  box-shadow:
    inset 0 0 0 0.5px rgba(255, 255, 255, 0.16),
    0 4px 16px rgba(0, 0, 0, 0.14);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: rgba(255, 255, 255, 0.92);
  display: inline-flex;
  align-items: center;
  transition:
    background-color 160ms ease,
    box-shadow 160ms ease;

  &.open,
  &.playing {
    background: rgba(0, 0, 0, 0.38);
    box-shadow:
      inset 0 0 0 0.5px rgba(255, 255, 255, 0.22),
      0 6px 20px rgba(0, 0, 0, 0.18);
  }
}

.media-badges-row.mobile .live-pill {
  height: 28px;
  background: rgba(18, 18, 22, 0.58);
  box-shadow:
    inset 0 0 0 0.5px rgba(255, 255, 255, 0.2),
    0 4px 14px rgba(0, 0, 0, 0.22);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.live-replay-trigger,
.live-menu-trigger {
  height: 100%;
  border: none;
  background: transparent;
  color: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 140ms var(--ease-out);

  &:active {
    transform: scale(0.93);
  }
}

.live-replay-trigger {
  padding: 0 4px 0 10px;
  gap: 5px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0.02em;
}

.media-badges-row.mobile .live-replay-trigger {
  padding: 0 3px 0 8px;
  gap: 4px;
  font-size: 11px;
}

.live-menu-trigger {
  padding: 0 8px 0 2px;
  color: rgba(255, 255, 255, 0.76);
}

.media-badges-row.mobile .live-menu-trigger {
  padding: 0 7px 0 2px;
}

.live-chevron {
  transition: transform 200ms var(--ease-out);

  &.open {
    transform: rotate(180deg);
  }
}

.live-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  min-width: 148px;
  padding: 5px;
  border-radius: 12px;
  background: rgba(22, 22, 26, 0.86);
  box-shadow:
    inset 0 0 0 0.5px rgba(255, 255, 255, 0.14),
    0 12px 32px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transform-origin: top left;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.live-option {
  width: 100%;
  height: 36px;
  padding: 0 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.86);
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  cursor: pointer;
  transition:
    background-color 140ms ease,
    color 140ms ease,
    transform 120ms var(--ease-out);

  &:active {
    background: rgba(255, 255, 255, 0.12);
    transform: scale(0.97);
  }

  &.selected {
    color: #fff;
  }
}

.live-option-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.live-check {
  width: 16px;
  height: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #9ed48d;
}

.hdr-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 30px;
  padding: 0 10px;
  border-radius: 9999px;
  background: rgba(18, 18, 22, 0.48);
  box-shadow:
    inset 0 0 0 0.5px rgba(255, 255, 255, 0.16),
    0 4px 16px rgba(0, 0, 0, 0.14);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  color: rgba(255, 255, 255, 0.88);
  font-family:
    -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', system-ui,
    sans-serif;
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: 0.12em;
  line-height: 1;
  pointer-events: none;
  user-select: none;
}

.media-badges-row.mobile .hdr-badge {
  height: 28px;
  padding: 0 9px;
  font-size: 10px;
  background: rgba(18, 18, 22, 0.58);
  box-shadow:
    inset 0 0 0 0.5px rgba(255, 255, 255, 0.2),
    0 4px 14px rgba(0, 0, 0, 0.22);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.live-dropdown-enter-active {
  transition:
    opacity 180ms var(--ease-out),
    transform 180ms var(--ease-out);
}

.live-dropdown-leave-active {
  transition:
    opacity 130ms var(--ease-out),
    transform 130ms var(--ease-out);
}

.live-dropdown-enter-from,
.live-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.92);
}

.hdr-badge-fade-enter-active,
.hdr-badge-fade-leave-active {
  transition: opacity 180ms var(--ease-out);
}

.hdr-badge-fade-enter-from,
.hdr-badge-fade-leave-to {
  opacity: 0;
}

@media (hover: hover) and (pointer: fine) {
  .live-pill:hover {
    background: rgba(0, 0, 0, 0.34);
  }

  .live-option:hover {
    background: rgba(255, 255, 255, 0.1);
  }

  .live-replay-trigger:hover
    :deep(.live-photo-svg:not(.is-playing) .live-photo-ring) {
    transform: rotate(30deg);
  }

  .live-replay-trigger:hover
    :deep(.live-photo-svg:not(.is-playing) .live-photo-inner) {
    transform: scale(1.06);
  }

  .live-replay-trigger:hover
    :deep(.live-photo-svg:not(.is-playing) .live-photo-core) {
    transform: scale(0.88);
  }
}

@media (prefers-reduced-motion: reduce) {
  .live-dropdown-enter-from,
  .live-dropdown-leave-to,
  .live-chevron.open,
  .live-replay-trigger:hover :deep(.live-photo-ring),
  .live-replay-trigger:hover :deep(.live-photo-inner),
  .live-replay-trigger:hover :deep(.live-photo-core) {
    transform: none;
  }
}
</style>
