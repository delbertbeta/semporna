<template>
  <div class="book-postcard-leaf" aria-hidden="true">
    <div class="postcard-watermark">
      <svg-icon name="stamp-bg" class="postcard-stamp-bg" />
    </div>
    <svg-icon name="stamp.min" class="postcard-stamp" :height="88" :width="88" />
  </div>
</template>

<script setup lang="ts">
import { AlbumMeta } from '@/typings';

defineProps<{ item: AlbumMeta }>();
</script>

<style lang="less">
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
  right: -6px;
  top: 12px;
  opacity: 0.9;
  pointer-events: none;
  z-index: 1;
}
</style>
