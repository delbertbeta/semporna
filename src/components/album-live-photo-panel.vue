<template>
  <div class="live-panel-shell" :class="{ mobile }">
    <button
      v-if="mobile"
      class="mobile-live-close"
      type="button"
      aria-label="关闭实况设置"
      @click="emit('close')"
    >
      <XMarkIcon class="size-4 close-svg" />
    </button>
    <div class="live-panel-card">
      <div class="live-panel-header">
        <div class="live-panel-title">
          <span class="live-status-dot" :class="{ playing }" />
          <span>{{ playing ? '实况播放中' : '实况照片' }}</span>
        </div>
        <button
          class="live-replay-btn"
          :class="{ 'is-spinning': isReplaySpinning }"
          type="button"
          @click="handleReplay"
        >
          <svg
            class="replay-svg"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3"
              stroke="currentColor"
              stroke-width="2.1"
              stroke-linecap="round"
            />
            <path
              d="M4.5 7.2V12H9.3"
              stroke="currentColor"
              stroke-width="2.1"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <span>重播</span>
        </button>
      </div>

      <div class="live-panel-body">
        <div class="live-setting-row" @click="toggleSound">
          <div class="live-setting-label">
            <svg
              class="setting-svg sound-svg"
              :class="{ 'is-on': soundEnabled }"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M11 5.5 6.5 9H3.5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h3L11 18.5V5.5Z"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linejoin="round"
              />
              <path
                class="sound-wave wave-inner"
                d="M15 9.2a4 4 0 0 1 0 5.6"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
              <path
                class="sound-wave wave-outer"
                d="M17.8 6.8a7.5 7.5 0 0 1 0 10.4"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
              <path
                class="sound-slash"
                d="M4 4l16 16"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
            </svg>
            <span>声音</span>
          </div>
          <button
            class="live-switch"
            :class="{ checked: soundEnabled }"
            type="button"
            role="switch"
            aria-label="实况声音"
            :aria-checked="soundEnabled"
            @click.stop="toggleSound"
          >
            <span class="live-switch-thumb" />
          </button>
        </div>

        <div class="live-panel-divider" />

        <div class="live-setting-row" @click="toggleAutoplay">
          <div class="live-setting-label">
            <svg
              class="setting-svg autoplay-svg"
              :class="{ 'is-on': autoplay }"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle
                class="autoplay-ring"
                cx="12"
                cy="12"
                r="8.5"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-dasharray="42 14"
                stroke-linecap="round"
              />
              <path
                class="autoplay-play"
                d="M10.2 8.9 15.6 12l-5.4 3.1V8.9Z"
                fill="currentColor"
              />
            </svg>
            <span>自动播放</span>
          </div>
          <button
            class="live-switch"
            :class="{ checked: autoplay }"
            type="button"
            role="switch"
            aria-label="实况自动播放"
            :aria-checked="autoplay"
            @click.stop="toggleAutoplay"
          >
            <span class="live-switch-thumb" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { XMarkIcon } from '@heroicons/vue/24/outline';

const props = defineProps<{
  muted: boolean;
  autoplay: boolean;
  playing?: boolean;
  mobile?: boolean;
}>();

const emit = defineEmits<{
  (e: 'replay'): void;
  (e: 'close'): void;
  (e: 'update:muted', value: boolean): void;
  (e: 'update:autoplay', value: boolean): void;
}>();

const soundEnabled = computed(() => !props.muted);
const isReplaySpinning = ref(false);
let spinTimer: ReturnType<typeof setTimeout> | null = null;

const toggleSound = () => {
  emit('update:muted', !props.muted);
};

const toggleAutoplay = () => {
  emit('update:autoplay', !props.autoplay);
};

const handleReplay = () => {
  emit('replay');
  isReplaySpinning.value = false;
  if (spinTimer) {
    clearTimeout(spinTimer);
  }
  window.requestAnimationFrame(() => {
    isReplaySpinning.value = true;
    spinTimer = setTimeout(() => {
      isReplaySpinning.value = false;
      spinTimer = null;
    }, 420);
  });
};

onBeforeUnmount(() => {
  if (spinTimer) {
    clearTimeout(spinTimer);
  }
});
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

.live-panel-shell {
  position: relative;
}

.live-panel-card {
  border-radius: 10px;
  background: #fff;
  width: 100%;
  overflow: hidden;
  box-shadow: 0 12px 36px rgba(15, 23, 42, 0.12);
}

.live-panel-header {
  color: #2f4530;
  background: rgba(111, 151, 95, 0.16);
  min-height: 28px;
  padding: 0 8px 0 12px;
  font-size: 12px;
  font-weight: 700;
  line-height: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.live-panel-title {
  display: flex;
  align-items: center;
  gap: 6px;
}

.live-status-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: rgba(97, 138, 84, 0.45);
  transition:
    background-color 180ms ease,
    transform 180ms var(--ease-out);

  &.playing {
    background: @ui-color-secondary;
    animation: live-dot-pulse 1.2s ease-in-out infinite;
  }
}

.live-replay-btn {
  border: none;
  background: rgba(47, 69, 48, 0.08);
  color: #2f4530;
  height: 20px;
  padding: 0 7px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition:
    background-color 150ms ease,
    transform 140ms var(--ease-out);

  &:active {
    transform: scale(0.95);
  }
}

.replay-svg {
  display: block;
  transition: transform 220ms var(--ease-out);
}

.live-replay-btn.is-spinning .replay-svg {
  animation-name: replay-spin;
  animation-duration: 420ms;
  animation-timing-function: cubic-bezier(0.23, 1, 0.32, 1);
}

.live-panel-body {
  padding: 4px 0;
}

.live-setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 12px;
  color: #20262e;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease;

  &:active .live-switch-thumb {
    width: 18px;
  }

  &:active .live-switch.checked .live-switch-thumb {
    transform: translateX(12px);
  }
}

.live-setting-label {
  display: flex;
  align-items: center;
  gap: 8px;
}

.setting-svg {
  color: @ui-color-divider;
  flex-shrink: 0;
  transition:
    color 180ms ease,
    transform 200ms var(--ease-out);

  &.is-on {
    color: @ui-color-primary;
  }
}

.sound-svg {
  .sound-wave {
    stroke-dasharray: 16;
    stroke-dashoffset: 16;
    opacity: 0;
    transition:
      stroke-dashoffset 200ms var(--ease-out),
      opacity 160ms ease;
  }

  .wave-outer {
    transition-delay: 40ms;
  }

  .sound-slash {
    stroke-dasharray: 24;
    stroke-dashoffset: 0;
    opacity: 1;
    transition:
      stroke-dashoffset 180ms var(--ease-out),
      opacity 140ms ease;
  }

  &.is-on {
    .sound-wave {
      stroke-dashoffset: 0;
      opacity: 1;
    }

    .sound-slash {
      stroke-dashoffset: 24;
      opacity: 0;
    }
  }
}

.autoplay-svg {
  .autoplay-ring {
    transform-origin: 12px 12px;
    transform: rotate(0deg);
    transition: transform 280ms var(--ease-out);
  }

  .autoplay-play {
    transform-origin: 12px 12px;
    transition: transform 200ms var(--ease-out);
  }

  &.is-on {
    .autoplay-ring {
      transform: rotate(180deg);
    }

    .autoplay-play {
      transform: scale(1.06);
    }
  }
}

.live-switch {
  position: relative;
  width: 34px;
  height: 20px;
  padding: 2px;
  border: none;
  border-radius: 9999px;
  background: rgba(31, 41, 55, 0.18);
  cursor: pointer;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  transition:
    background-color 180ms ease,
    transform 140ms var(--ease-out);

  &:active {
    transform: scale(0.96);
  }

  &.checked {
    background: @ui-color-secondary;

    .live-switch-thumb {
      transform: translateX(14px);
    }
  }
}

.live-switch-thumb {
  width: 16px;
  height: 16px;
  border-radius: 9999px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.22);
  transform: translateX(0);
  transition:
    transform 200ms var(--ease-out),
    width 140ms var(--ease-out);
}

.live-panel-divider {
  height: 1px;
  margin: 0 12px;
  background: rgba(31, 41, 55, 0.12);
}

.mobile-live-close {
  position: absolute;
  top: 4px;
  right: 8px;
  z-index: 1;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 9999px;
  background: rgba(17, 24, 39, 0.08);
  color: #111827;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    background-color 150ms ease,
    transform 140ms var(--ease-out);

  &:active {
    transform: scale(0.92);
  }

  .close-svg {
    transition: transform 200ms var(--ease-out);
  }
}

.live-panel-shell.mobile {
  .live-panel-card {
    width: 100%;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(20px) saturate(135%);
    -webkit-backdrop-filter: blur(20px) saturate(135%);
  }

  .live-panel-header {
    min-height: 32px;
    padding-right: 40px;
    line-height: 32px;
  }

  .live-setting-row {
    min-height: 44px;
    box-sizing: border-box;
  }
}

@media (hover: hover) and (pointer: fine) {
  .live-replay-btn:hover {
    background: rgba(47, 69, 48, 0.14);

    .replay-svg {
      transform: rotate(-45deg);
    }
  }

  .live-setting-row:hover {
    background: rgba(111, 151, 95, 0.06);
  }

  .mobile-live-close:hover {
    background: rgba(17, 24, 39, 0.14);

    .close-svg {
      transform: rotate(90deg);
    }
  }
}

@keyframes live-dot-pulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.35);
    opacity: 0.65;
  }
}

@keyframes replay-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(-360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .live-status-dot.playing,
  .live-replay-btn.is-spinning .replay-svg {
    animation: none;
  }

  .autoplay-svg.is-on .autoplay-ring,
  .live-replay-btn:hover .replay-svg,
  .mobile-live-close:hover .close-svg {
    transform: none;
  }
}
</style>
