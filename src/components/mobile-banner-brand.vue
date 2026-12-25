<template>
  <div
    v-show="!isAnyModalOpen"
    class="mobile-banner-brand"
    :data-intro-variant="introVariant"
    :data-intro-stage="introStage"
  >
    <img
      class="mobile-banner-brand-logo"
      src="../assets/img/logo.png"
      alt="Delbert & Shyrii logo"
    />
    <div class="mobile-banner-brand-text">Delbert &amp; Shyrii</div>
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useAppStore } from '@/store';

const appStore = useAppStore();
const { isAnyModalOpen, introVariant, introStage } = storeToRefs(appStore);
</script>

<style lang="less" scoped>
.mobile-banner-brand {
  position: absolute;
  top: calc(env(safe-area-inset-top, 0px) + 14px);
  left: 16px;
  z-index: 24;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.mobile-banner-brand-logo {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  flex: 0 0 auto;
  filter: drop-shadow(0 1px 4px rgba(0, 0, 0, 0.32));
}

.mobile-banner-brand-text {
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.01em;
  color: rgba(255, 255, 255, 0.94);
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.38);
  white-space: nowrap;
}

.mobile-banner-brand[data-intro-stage='loading']:not([data-intro-variant='off']) {
  opacity: 0;
}

.mobile-banner-brand[data-intro-stage='entering']:not([data-intro-variant='off']) {
  animation: mobile-brand-in 400ms var(--ease-out) 100ms both;
}

@keyframes mobile-brand-in {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .mobile-banner-brand {
    opacity: 1 !important;
    animation: none !important;
  }
}
</style>
