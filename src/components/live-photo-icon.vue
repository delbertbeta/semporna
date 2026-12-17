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
    <circle class="live-photo-core" cx="12" cy="12" r="3" fill="currentColor" />
    <g class="live-photo-ring">
      <path
        d="M12 2.75a9.2 9.2 0 0 1 6.54 2.71"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
      <path
        d="M21.25 12a9.2 9.2 0 0 1-2.71 6.54"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
      <path
        d="M12 21.25a9.2 9.2 0 0 1-6.54-2.71"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
      <path
        d="M2.75 12a9.2 9.2 0 0 1 2.71-6.54"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
      <path
        d="M7.5 4.4a8.7 8.7 0 0 1 2.16-.86"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
      <path
        d="M19.6 7.5a8.7 8.7 0 0 1 .86 2.16"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
      <path
        d="M16.5 19.6a8.7 8.7 0 0 1-2.16.86"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
      <path
        d="M4.4 16.5a8.7 8.7 0 0 1-.86-2.16"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
      />
    </g>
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
  transition: transform 240ms var(--ease-out);
}

.live-photo-core {
  transform-origin: 12px 12px;
  transition:
    transform 200ms var(--ease-out),
    color 180ms ease;
}

.live-photo-svg.is-playing {
  .live-photo-ring {
    animation: live-ring-spin 2.2s linear infinite;
  }

  .live-photo-core {
    color: @ui-color-secondary;
    animation: live-core-pulse 1.2s ease-in-out infinite;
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
