<template>
  <div class="book-postcard-leaf" aria-hidden="true">
    <div class="postcard-watermark">
      <svg-icon name="stamp-bg" class="postcard-stamp-bg" />
    </div>
    <svg-icon name="stamp.min" class="postcard-stamp" :height="92" :width="92" />
    <div class="postcard-fore-edge">
      <div class="postcard-date">
        <span class="postcard-month">{{ dayJsObj.format('MM') }}</span>
        <span class="postcard-year">{{ dayJsObj.format('YYYY') }}</span>
      </div>
      <div class="postcard-rule" />
      <div class="postcard-lines">
        <span class="postcard-line" />
        <span class="postcard-line postcard-line--short" />
        <span class="postcard-line" />
        <span class="postcard-line postcard-line--mid" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AlbumMeta } from '@/typings';
import dayjs from 'dayjs';
import { computed } from 'vue';

const props = defineProps<{ item: AlbumMeta }>();

const dayJsObj = computed(() => dayjs(props.item.date));
</script>

<style lang="less">
@import '../assets/less/variant.less';

.book-postcard-leaf {
  position: relative;
  height: 100%;
  width: 100%;
  overflow: hidden;
  box-sizing: border-box;
}

.postcard-watermark {
  position: absolute;
  inset: 16px 8px 16px 16px;
  opacity: 0.22;
  pointer-events: none;
}

.postcard-stamp-bg {
  width: 100% !important;
  height: 100% !important;

  svg {
    width: 100%;
    height: 100%;
  }
}

.postcard-stamp {
  position: absolute;
  right: -8px;
  top: 8px;
  opacity: 0.88;
  pointer-events: none;
  z-index: 1;
}

.postcard-fore-edge {
  position: absolute;
  top: 108px;
  right: 10px;
  bottom: 24px;
  width: 44px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: flex-start;
  z-index: 1;
  pointer-events: none;
}

.postcard-date {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-variant-numeric: tabular-nums;
  line-height: 1.05;
}

.postcard-month {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: @ui-color-primary;
}

.postcard-year {
  margin-top: 2px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: @ui-color-secondary;
}

.postcard-rule {
  width: 24px;
  height: 1.5px;
  margin: 10px 0 12px;
  background-color: rgba(97, 138, 84, 0.45);
}

.postcard-lines {
  width: 34px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.postcard-line {
  display: block;
  width: 100%;
  height: 1.5px;
  border-radius: 1px;
  background-color: rgba(84, 72, 56, 0.16);

  &--short {
    width: 68%;
  }

  &--mid {
    width: 82%;
  }
}
</style>
