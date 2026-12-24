<template>
  <div class="book-postcard-leaf" aria-hidden="true">
    <div class="postcard-watermark">
      <svg-icon name="stamp-bg" class="postcard-stamp-bg" />
    </div>
    <svg-icon name="stamp.min" class="postcard-stamp" :height="88" :width="88" />
    <div class="postcard-fore-edge">
      <div class="postcard-rule" />
      <div class="postcard-lines">
        <span class="postcard-line" />
        <span class="postcard-line postcard-line--short" />
        <span class="postcard-line" />
        <span class="postcard-line postcard-line--mid" />
        <span class="postcard-line postcard-line--short" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AlbumMeta } from '@/typings';

defineProps<{ item: AlbumMeta }>();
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
  opacity: 0.2;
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
  right: -10px;
  top: 10px;
  opacity: 0.85;
  pointer-events: none;
  z-index: 1;
}

.postcard-fore-edge {
  position: absolute;
  top: 108px;
  right: 8px;
  bottom: 24px;
  width: 32px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: flex-start;
  z-index: 1;
  pointer-events: none;
}

.postcard-rule {
  width: 20px;
  height: 1.5px;
  margin-bottom: 12px;
  background-color: rgba(97, 138, 84, 0.42);
}

.postcard-lines {
  width: 28px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 9px;
}

.postcard-line {
  display: block;
  width: 100%;
  height: 1.5px;
  border-radius: 1px;
  background-color: rgba(84, 72, 56, 0.16);

  &--short {
    width: 66%;
  }

  &--mid {
    width: 82%;
  }
}
</style>
