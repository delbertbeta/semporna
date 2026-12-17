<template>
  <svg
    class="live-photo-svg"
    :class="{ 'is-playing': playing }"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle
      class="live-photo-ring"
      cx="12"
      cy="12"
      r="9.25"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
      stroke-dasharray="0.01 4.833"
    />
    <circle
      class="live-photo-inner"
      cx="12"
      cy="12"
      r="5.5"
      stroke="currentColor"
      stroke-width="1.65"
    />
    <circle class="live-photo-core" cx="12" cy="12" r="2.1" fill="currentColor" />
  </svg>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number;
    playing?: boolean;
  }>(),
  {
    size: 20,
    playing: false,
  }
);
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

.live-photo-svg {
  display: block;
  overflow: visible;
}

.live-photo-ring {
  transform-origin: 12px 12px;
  transition: transform 260ms var(--ease-out);
}

.live-photo-inner {
  transform-origin: 12px 12px;
  transition: transform 220ms var(--ease-out);
}

.live-photo-core {
  transform-origin: 12px 12px;
  transition:
    transform 200ms var(--ease-out),
    color 180ms ease;
}

.live-photo-svg.is-playing {
  .live-photo-ring {
    animation-name: live-ring-spin;
    animation-duration: 2.6s;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
  }

  .live-photo-core {
    color: @ui-color-secondary;
    animation-name: live-core-pulse;
    animation-duration: 1.2s;
    animation-timing-function: ease-in-out;
    animation-iteration-count: infinite;
  }
}

@keyframes live-ring-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes live-core-pulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(0.8);
  }
}

@media (prefers-reduced-motion: reduce) {
  .live-photo-svg.is-playing {
    .live-photo-ring,
    .live-photo-core {
      animation: none;
    }
  }
}
</style>
