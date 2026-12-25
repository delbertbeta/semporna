<template>
  <header class="mobile-paper-header" :data-intro-stage="introStage">
    <div class="mobile-paper-brand">
      <img
        class="mobile-paper-brand-logo"
        src="../assets/img/logo.png"
        alt="Delbert & Shyrii logo"
      />
      <div class="mobile-paper-brand-text">Delbert &amp; Shyrii</div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useAppStore } from '@/store';

const appStore = useAppStore();
const { introStage } = storeToRefs(appStore);
</script>

<style lang="less" scoped>
.mobile-paper-header {
  padding: calc(env(safe-area-inset-top, 0px) + 12px) 16px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.mobile-paper-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.mobile-paper-brand-logo {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  flex: 0 0 auto;
}

.mobile-paper-brand-text {
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.01em;
  color: #2f2a24;
  white-space: nowrap;
}

.mobile-paper-header[data-intro-stage='loading'] {
  opacity: 0;
}

.mobile-paper-header[data-intro-stage='entering'] {
  animation: mobile-brand-in 420ms var(--ease-out) 120ms both;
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
  .mobile-paper-header {
    opacity: 1 !important;
    animation: none !important;
  }
}
</style>
