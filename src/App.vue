<template>
  <initial-loading-overlay :loading="isInitialLoading" />
  <router-view />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import InitialLoadingOverlay from './components/initial-loading-overlay.vue';
import { useAlbumStore } from './store/album';
import { useAppStore } from './store';

const store = useAlbumStore();
const appStore = useAppStore();
const { initAlbums } = store;

const isInitialLoading = computed(
  () => store.initializing || !appStore.deepLinkAlbumReady
);

void initAlbums();
</script>

<style lang="less">
@import './assets/less/common.less';
</style>
