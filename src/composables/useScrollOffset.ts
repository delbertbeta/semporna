// src/composables/useScrollOffset.ts
import { computed } from 'vue';
import { useBreakpoints } from '@vueuse/core';

export function useScrollOffset() {
  const breakpoints = useBreakpoints({ mobile: 768 });
  const isMobile = breakpoints.smallerOrEqual('mobile');

  // 桌面端：80px（固定头部留白）
  // 移动端：吸顶年月 Tab 栏的实际高度（含 safe-area-inset-top）
  const scrollOffset = computed(() => {
    if (!isMobile.value) return 80;
    if (typeof document !== 'undefined') {
      const tabs = document.querySelector('.mobile-month-tabs') as HTMLElement | null;
      const measured = tabs?.offsetHeight ?? 0;
      if (measured > 0) {
        return measured + 6;
      }
    }
    return 74;
  });

  return { isMobile, scrollOffset };
}
