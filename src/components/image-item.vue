<template>
  <div
    @click="handleItemClick"
    class="image-box fade-in"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    :data-year="new Date(item.date).getFullYear()"
    :data-month="new Date(item.date).getMonth() + 1"
  >
    <img
      ref="imgRef"
      class="image sdr-limit"
      :class="{ 'is-hero-hidden': isHeroHidden }"
      :data-album-card-id="item.id"
      :src="posterSrc"
    />
    <Transition>
      <image-item-hover-meta v-if="hover" :item="item" />
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import ImageItemHoverMeta from './image-item-hover-meta.vue';
import { useAppStore } from '@/store';
import { AlbumMeta } from '@/typings';
import { useScrollOffset } from '@/composables/useScrollOffset';
import { shouldEnableImageItemHover } from '@/utils/image-item-hover';
import { getSdrPosterUrl } from '@/utils/hdr';

const props = defineProps<{ item: AlbumMeta }>();

const posterSrc = computed(() => getSdrPosterUrl(props.item.poster));

const store = useAppStore();
const { openAlbumModal } = store;
const { hiddenSourceKey } = storeToRefs(store);
const { isMobile } = useScrollOffset();

const hover = ref(false);
const imgRef = ref<HTMLImageElement | null>(null);
const isHeroHidden = computed(
  () => hiddenSourceKey.value === `card:${props.item.id}`
);

const handleMouseEnter = () => {
  if (!shouldEnableImageItemHover(isMobile.value)) {
    return;
  }
  hover.value = true;
};

const handleMouseLeave = () => {
  hover.value = false;
};

watch(isMobile, (mobile) => {
  if (mobile) {
    hover.value = false;
  }
});

const handleItemClick = () => {
  hover.value = false;
  void openAlbumModal(props.item, {
    el: imgRef.value,
    sourceKind: 'card',
  });
};
</script>

<style lang="less">
.image-box {
  cursor: pointer;
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  padding: 20px 20px 56px 20px;
  box-sizing: border-box;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 4px 64px rgba(0, 0, 0, 0.06);
  background-color: rgba(241, 241, 241);
  transform: translateY(0);
  transition: all 0.3s ease-in-out;

  &:hover {
    box-shadow: 6px 10px 64px rgba(0, 0, 0, 0.14);
    transform: translateY(-8px);
  }
}

.image {
  display: block;
  height: auto;
  width: 100%;
  max-height: 600px;
  object-fit: cover;

  &.is-hero-hidden {
    opacity: 0;
  }
}

@media (max-width: 768px) {
  .image-box {
    padding: 0;
    border: 0;
    box-shadow: none;
    background-color: transparent;
    border-radius: 4px;

    &:hover {
      box-shadow: none;
      transform: translateY(0);
    }
  }
}
</style>
