<template>
  <header
    v-if="isPaperHeader"
    class="mobile-paper-header"
    :data-intro-stage="introStage"
  >
    <div class="mobile-paper-brand">
      <img
        class="mobile-paper-brand-logo"
        src="../assets/img/logo.png"
        alt="Delbert & Shyrii logo"
      />
      <div class="mobile-paper-brand-text">Delbert &amp; Shyrii</div>
    </div>
  </header>
  <div
    v-else
    v-show="!isAnyModalOpen"
    class="mobile-banner-brand"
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
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useAppStore } from '@/store';
import {
  DEFAULT_MOBILE_BANNER_VARIANT,
  MobileBannerVariant,
  usesPaperMobileHeader,
} from '@/utils/mobile-banner';

const props = withDefaults(
  defineProps<{
    variant?: MobileBannerVariant;
  }>(),
  {
    variant: DEFAULT_MOBILE_BANNER_VARIANT,
  }
);

const appStore = useAppStore();
const { isAnyModalOpen, introStage } = storeToRefs(appStore);

const isPaperHeader = computed(() => usesPaperMobileHeader(props.variant));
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

.mobile-paper-header[data-intro-stage='loading'],
.mobile-banner-brand[data-intro-stage='loading'] {
  opacity: 0;
}

.mobile-paper-header[data-intro-stage='entering'],
.mobile-banner-brand[data-intro-stage='entering'] {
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
  .mobile-paper-header,
  .mobile-banner-brand {
    opacity: 1 !important;
    animation: none !important;
  }
}
</style>
