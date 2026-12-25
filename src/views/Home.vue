<template>
  <div class="home-container">
    <div class="home-bg-pattern" aria-hidden="true" />
    <div class="home-stage" :class="{ 'is-pushed-back': isStagePushedBack }">
      <about-block></about-block>
      <image-gallery></image-gallery>
    </div>
    <album-modal />
    <album-hero-overlay />
  </div>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia';
import AboutBlock from '../components/about-block.vue';
import ImageGallery from '../components/image-gallery.vue';
import AlbumModal from '../components/album-modal.vue';
import AlbumHeroOverlay from '../components/album-hero-overlay.vue';
import { useAppStore } from '@/store';

const appStore = useAppStore();
const { isStagePushedBack } = storeToRefs(appStore);
</script>

<style lang="less" scoped>
.home-container {
  height: 100%;
  position: relative;
}

.home-bg-pattern {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: calc(100vh + 520px);
  z-index: 0;
  pointer-events: none;
  background-image: url('../assets/img/bg-pattern.png');
  background-repeat: repeat;
  opacity: 0.32;
  transform: translate3d(0, 0, 0);
}

.home-stage {
  height: 100%;
  width: 100%;
  position: relative;
  z-index: 1;
  transform-origin: center center;
  transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);

  &.is-pushed-back {
    transform: scale(0.975);
  }
}

@media (max-width: 768px) {
  .home-container {
    height: auto;
    min-height: 100dvh;
    background-color: #f7f5f0;
  }

  .home-bg-pattern {
    position: absolute;
    height: 100%;
    transform: none;
  }

  .home-stage,
  .home-stage.is-pushed-back {
    height: auto;
    min-height: 100dvh;
    z-index: 1;
    transform: none;
    transition: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-stage,
  .home-stage.is-pushed-back {
    transform: none;
    transition: none;
  }
}
</style>
