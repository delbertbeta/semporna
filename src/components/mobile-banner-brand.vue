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
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 24;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding-top: calc(env(safe-area-inset-top, 0px) + 8px);
  padding-bottom: 10px;
  background: rgba(245, 243, 240, 0.94);
  backdrop-filter: blur(18px) saturate(150%);
  -webkit-backdrop-filter: blur(18px) saturate(150%);
  border-bottom: 0.5px solid rgba(0, 0, 0, 0.05);
}

.mobile-banner-brand-logo {
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  margin-left: -22px;
}

.mobile-banner-brand-text {
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
}
</style>
