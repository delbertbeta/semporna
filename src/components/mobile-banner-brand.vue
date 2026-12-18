<template>
  <div v-show="!isAnyModalOpen" class="mobile-banner-brand">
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
const { isAnyModalOpen } = storeToRefs(appStore);
</script>

<style lang="less" scoped>
.mobile-banner-brand {
  position: absolute;
  top: calc(env(safe-area-inset-top, 0px) + 12px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 24;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 6px 14px 6px 8px;
  border-radius: 9999px;
  background: rgba(245, 243, 240, 0.72);
  box-shadow:
    inset 0 0 0 0.5px rgba(255, 255, 255, 0.5),
    0 4px 16px rgba(0, 0, 0, 0.12);
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
}

.mobile-banner-brand-logo {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  flex: 0 0 auto;
}

.mobile-banner-brand-text {
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  color: #121315;
  white-space: nowrap;
}
</style>
