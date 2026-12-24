<template>
  <div class="inner-info-container">
    <div class="info-header">
      <div class="stamp-info-wrapper">
        <div class="stamp-info-from">From:</div>
        <div class="stamp-info-city">{{ album?.mainArea }}</div>
        <div class="stamp-info-pos">{{ album?.subArea }}</div>
      </div>
      <svg-icon name="stamp-full.min" class="stamp-full" :width="135" />
    </div>
    <transition :name="captionTransitionName" mode="out-in">
      <div class="info-text" :key="captionKey">
        <div class="info-text-title">{{ captionTitle }}</div>
        <div class="info-text-description">
          {{ captionDescription }}
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { AlbumRes } from '@/typings';

const props = withDefaults(
  defineProps<{
    photo: AlbumRes['photos'][0] | null;
    album: AlbumRes | null;
    animateCaption?: boolean;
  }>(),
  {
    animateCaption: true,
  }
);

const isUnifiedCaption = computed(() => Boolean(props.album?.unifiedCaption));
const captionKey = computed(() =>
  isUnifiedCaption.value
    ? `unified-${props.album?.id ?? ''}`
    : (props.photo?.image.id ?? props.photo?.id ?? 'empty')
);
const hasInitialPhoto = ref(Boolean(props.photo));
const allowCaptionFade = ref(false);

watch(
  () => props.album?.id,
  () => {
    hasInitialPhoto.value = Boolean(props.photo);
    allowCaptionFade.value = false;
  }
);

watch(captionKey, (nextKey, prevKey) => {
  if (!hasInitialPhoto.value && nextKey !== 'empty') {
    hasInitialPhoto.value = true;
    allowCaptionFade.value = false;
    return;
  }
  allowCaptionFade.value =
    Boolean(props.animateCaption) &&
    prevKey !== 'empty' &&
    nextKey !== 'empty' &&
    nextKey !== prevKey;
});

const captionTransitionName = computed(() =>
  allowCaptionFade.value && props.animateCaption ? 'fade' : ''
);
const captionTitle = computed(() =>
  isUnifiedCaption.value
    ? (props.album?.captionTitle ?? '')
    : (props.photo?.title ?? '')
);
const captionDescription = computed(() =>
  isUnifiedCaption.value
    ? (props.album?.captionDescription ?? '')
    : (props.photo?.description ?? '')
);
</script>

<style lang="less" scoped>
@import '../assets/less/variant.less';

.inner-info-container {
  position: relative;
  height: 100%;
  width: 100%;
  padding: 38px 50px 42px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  color: #23201b;
  background-color: #f8f5ee;
  background-image:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='0.042'/%3E%3C/svg%3E"),
    linear-gradient(160deg, #fbf9f4 0%, #f7f3eb 55%, #f2ece0 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.86),
    inset 0 -1px 0 rgba(70, 58, 44, 0.12);

  &::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 24px;
    pointer-events: none;
    background: linear-gradient(
      90deg,
      rgba(46, 38, 28, 0.11) 0%,
      rgba(46, 38, 28, 0.035) 38%,
      rgba(46, 38, 28, 0) 100%
    );
  }
}

.info-header {
  display: flex;
  gap: 18px;
  flex-shrink: 0;
}

.stamp-full {
  flex-shrink: 0;
}

.stamp-info-wrapper {
  flex: 1;
  width: 100%;
  padding: 8px 4px;

  border-top: 1px solid @ui-color-secondary;
  border-bottom: 1px solid @ui-color-secondary;
}

.stamp-info-from {
  color: @ui-color-secondary;
  font-size: 12px;
  font-weight: bold;
}

.stamp-info-city {
  margin-top: 4px;
  font-size: 14px;
  font-weight: bold;
  color: @ui-color-primary;
}

.stamp-info-pos {
  margin-top: 4px;
  font-size: 16px;
  font-weight: bold;
  color: @ui-color-primary;
}

.info-text {
  margin-top: 32px;
  flex-grow: 1;
  min-height: 0;
  overflow-y: auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.info-text-title {
  font-size: 24px;
  line-height: 1.3;
  text-underline-offset: 16px;
  text-decoration: underline rgba(72, 62, 48, 0.38);
  text-decoration-thickness: 1px;
  font-weight: bold;
  margin-bottom: 24px;
  color: #23201b;
}

.info-text-description {
  font-size: 16px;
  line-height: 3;
  text-underline-offset: 16px;
  text-decoration: underline rgba(116, 104, 86, 0.36);
  color: #2c2822;
}
</style>
