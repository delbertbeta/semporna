import { onBeforeUnmount, onMounted, ref } from 'vue';

const HDR_MEDIA_QUERY = '(dynamic-range: high)';

export function useHdrDisplay() {
  const isHdrDisplay = ref(false);
  let mediaQuery: MediaQueryList | null = null;

  const sync = () => {
    isHdrDisplay.value = Boolean(mediaQuery?.matches);
  };

  onMounted(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    mediaQuery = window.matchMedia(HDR_MEDIA_QUERY);
    sync();
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', sync);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(sync);
    }
  });

  onBeforeUnmount(() => {
    if (!mediaQuery) {
      return;
    }
    if (typeof mediaQuery.removeEventListener === 'function') {
      mediaQuery.removeEventListener('change', sync);
    } else if (typeof mediaQuery.removeListener === 'function') {
      mediaQuery.removeListener(sync);
    }
    mediaQuery = null;
  });

  return {
    isHdrDisplay,
  };
}
