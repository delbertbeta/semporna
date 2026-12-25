<template>
  <div class="about-block" :class="{ 'no-blur': isAnyModalOpen }">
    <sidebar-content />
    <div class="sidebar-scroll-progress" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { useAppStore } from '@/store';
import { storeToRefs } from 'pinia';
import SidebarContent from './sidebar-content.vue';

const store = useAppStore();
const { isAnyModalOpen } = storeToRefs(store);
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
}

.sidebar-scroll-progress {
  position: absolute;
  top: 0;
  right: -1px;
  bottom: 0;
  width: 2px;
  pointer-events: none;
  background: linear-gradient(
    to bottom,
    rgba(43, 78, 32, 0.25) 0%,
    #2b4e20 100%
  );
  transform-origin: top center;
  transform: scaleY(0);
}

@media (prefers-reduced-motion: reduce) {
  .sidebar-scroll-progress {
    display: none;
  }
}

@media (max-width: 768px) {
  .about-block {
    display: none;
  }
}
</style>
