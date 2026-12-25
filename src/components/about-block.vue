<template>
  <div
    class="about-block"
    :class="{ 'no-blur': isAnyModalOpen }"
    :data-intro-variant="introVariant"
    :data-intro-stage="introStage"
  >
    <sidebar-content />
  </div>
</template>

<script setup lang="ts">
import { useAppStore } from '@/store';
import { storeToRefs } from 'pinia';
import SidebarContent from './sidebar-content.vue';

const store = useAppStore();
const { isAnyModalOpen, introVariant, introStage } = storeToRefs(store);
</script>

<style lang="less" scoped>
.about-block {
  position: absolute;
  box-sizing: border-box;
  width: 280px;
  height: 100%;
  padding: 32px 28px;
  top: 0;
  left: 0;
  bottom: 0;
  background: rgba(242, 239, 233, 0.88);
  border-right: 1px solid rgba(68, 58, 46, 0.07);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  z-index: 1;

  &.no-blur {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }

  &[data-intro-stage='loading']:not([data-intro-variant='off']) {
    opacity: 0;
  }

  &[data-intro-stage='entering'][data-intro-variant='curtain'] {
    animation: sidebar-curtain-in 520ms var(--ease-out) 60ms both;
  }

  &[data-intro-stage='entering'][data-intro-variant='darkroom'] {
    animation: sidebar-darkroom-in 520ms var(--ease-out) 140ms both;
  }

  &[data-intro-stage='entering'][data-intro-variant='choreo'] {
    animation: sidebar-choreo-in 380ms var(--ease-out) 40ms both;
  }
}

@keyframes sidebar-curtain-in {
  from {
    opacity: 0;
    transform: translateX(-18px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes sidebar-darkroom-in {
  from {
    opacity: 0;
    filter: blur(4px);
  }
  to {
    opacity: 1;
    filter: blur(0);
  }
}

@keyframes sidebar-choreo-in {
  from {
    opacity: 0;
    transform: translateX(-12px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .about-block {
    opacity: 1 !important;
    animation: none !important;
  }
}

@media (max-width: 768px) {
  .about-block {
    display: none;
  }
}
</style>
