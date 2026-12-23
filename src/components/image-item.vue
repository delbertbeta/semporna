<template>
  <div
    class="image-box fade-in"
    :class="{
      'is-book-enabled': bookEnabled,
      'is-hero-active': isHeroHidden,
    }"
    :tabindex="bookEnabled ? 0 : undefined"
    role="button"
    :aria-label="cardAriaLabel"
    :data-year="dateObj.year()"
    :data-month="dateObj.month() + 1"
    @click="handleItemClick"
    @keydown.enter.prevent="handleItemClick"
    @keydown.space.prevent="handleItemClick"
  >
    <div ref="heroAnchorRef" class="hero-rect-anchor" aria-hidden="true" />

    <template v-if="bookEnabled">
      <div class="book-shadow book-shadow--rest" aria-hidden="true">
        <div class="book-shadow-contact" />
        <div class="book-shadow-ambient" />
      </div>
      <div class="book-shadow book-shadow--open" aria-hidden="true">
        <div class="book-shadow-contact" />
        <div class="book-shadow-ambient" />
      </div>
    </template>

    <div class="book-stage">
      <template v-if="bookEnabled">
        <div class="book-back-board" aria-hidden="true" />

        <div class="book-page book-page--3" aria-hidden="true">
          <div class="book-page-shade" />
        </div>

        <div class="book-page book-page--2" aria-hidden="true">
          <div class="book-page-shade" />
        </div>

        <div class="book-page book-page--1" aria-hidden="true">
          <image-item-hover-meta :item="item" />
          <div class="book-page-shade" />
        </div>
      </template>

      <div class="book-cover">
        <img
          ref="imgRef"
          class="image sdr-limit"
          :class="{ 'is-hero-hidden': isHeroHidden }"
          :data-album-card-id="item.id"
          :src="posterSrc"
          :alt="cardAriaLabel"
        />

        <div v-if="bookEnabled" class="book-cover-caption" aria-hidden="true">
          <span class="book-cover-location">{{ locationLabel }}</span>
          <span class="book-cover-date">{{ dateObj.format('YYYY.MM') }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import dayjs from 'dayjs';
import ImageItemHoverMeta from './image-item-hover-meta.vue';
import { useAppStore } from '@/store';
import { AlbumMeta } from '@/typings';
import { useScrollOffset } from '@/composables/useScrollOffset';
import { shouldEnableImageItemHover } from '@/utils/image-item-hover';
import { getSdrPosterUrl } from '@/utils/hdr';

const props = defineProps<{ item: AlbumMeta }>();

const posterSrc = computed(() => getSdrPosterUrl(props.item.poster));
const dateObj = computed(() => dayjs(props.item.date));

const locationLabel = computed(() =>
  [props.item.mainArea, props.item.subArea].filter(Boolean).join(' · ')
);

const cardAriaLabel = computed(() =>
  [locationLabel.value, dateObj.value.format('YYYY.MM')]
    .filter(Boolean)
    .join(' - ')
);

const store = useAppStore();
const { openAlbumModal } = store;
const { hiddenSourceKey } = storeToRefs(store);
const { isMobile } = useScrollOffset();

const bookEnabled = computed(() => shouldEnableImageItemHover(isMobile.value));
const imgRef = ref<HTMLImageElement | null>(null);
const heroAnchorRef = ref<HTMLDivElement | null>(null);

const isHeroHidden = computed(
  () => hiddenSourceKey.value === `card:${props.item.id}`
);

const handleItemClick = () => {
  void openAlbumModal(props.item, {
    el: imgRef.value,
    rectEl: heroAnchorRef.value,
    sourceKind: 'card',
  });
};
</script>

<style lang="less">
@import '../assets/less/variant.less';

@book-radius: 8px;
@book-page-radius: 4px;
@book-open-ease: cubic-bezier(0.26, 1.12, 0.45, 1);
@book-close-ease: cubic-bezier(0.23, 1, 0.32, 1);

.image-box {
  cursor: pointer;
  position: relative;
  border-radius: @book-radius;
  box-sizing: border-box;
  outline: none;
  z-index: 1;
  transition: z-index 0ms linear 340ms;

  &.is-book-enabled {
    perspective: 1150px;
    perspective-origin: 90% 50%;
    overflow: visible;
  }

  &.is-hero-active {
    .book-shadow,
    .book-back-board,
    .book-page,
    .book-cover-caption {
      opacity: 0 !important;
      transition: opacity 80ms ease-out !important;
    }
  }
}

.hero-rect-anchor {
  position: absolute;
  inset: 20px 20px 56px 20px;
  pointer-events: none;
}

.book-shadow {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  transition:
    opacity 360ms @book-close-ease,
    transform 360ms @book-close-ease;
}

.book-shadow-contact,
.book-shadow-ambient {
  position: absolute;
  border-radius: @book-radius;
  pointer-events: none;
}

.book-shadow--rest {
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1);

  .book-shadow-contact {
    left: 6px;
    right: 6px;
    top: 52%;
    bottom: -2px;
    background: rgba(15, 23, 42, 0.1);
    filter: blur(5px);
  }

  .book-shadow-ambient {
    left: 2px;
    right: 2px;
    top: 10px;
    bottom: -6px;
    background: rgba(15, 23, 42, 0.06);
    filter: blur(18px);
  }
}

.book-shadow--open {
  opacity: 0;
  transform: translate3d(0, 0, 0) scale(1);

  .book-shadow-contact {
    left: 4px;
    right: 8px;
    top: 48%;
    bottom: -10px;
    background: rgba(15, 23, 42, 0.13);
    filter: blur(12px);
  }

  .book-shadow-ambient {
    left: -2px;
    right: -2px;
    top: 16px;
    bottom: -20px;
    background: rgba(15, 23, 42, 0.09);
    filter: blur(32px);
  }
}

.book-stage {
  position: relative;
  z-index: 1;
  transform-style: preserve-3d;
  -webkit-transform-style: preserve-3d;
}

.book-back-board {
  position: absolute;
  inset: 6px;
  border-radius: 2px;
  background-color: #e6e8eb;
  border: 1px solid rgba(15, 23, 42, 0.06);
  box-sizing: border-box;
  transform: translateZ(0px);
  pointer-events: none;
}

.book-page {
  position: absolute;
  top: 5px;
  right: 5px;
  bottom: 5px;
  left: 4px;
  border-radius: @book-page-radius;
  transform-origin: 0 50%;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  overflow: hidden;
  pointer-events: none;
  border: 1px solid rgba(15, 23, 42, 0.08);
  box-sizing: border-box;
  transition: transform 340ms @book-close-ease;
}

.book-page--1 {
  background: #ffffff;
  transform: translateZ(2.4px) rotateY(0deg);
  transition-delay: 56ms;
}

.book-page--2 {
  background: #fafafa;
  transform: translateZ(1.8px) rotateY(0deg);
  transition-delay: 28ms;
}

.book-page--3 {
  background: #f4f4f5;
  transform: translateZ(1.2px) rotateY(0deg);
  transition-delay: 0ms;
}

.book-page-shade {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
  opacity: 0;
  background: linear-gradient(
    90deg,
    rgba(15, 23, 42, 0.22) 0%,
    rgba(15, 23, 42, 0.06) 54%,
    rgba(15, 23, 42, 0) 85%
  );
  transition: opacity 320ms @book-close-ease;
}

.book-cover {
  position: relative;
  border-radius: @book-radius;
  overflow: hidden;
  padding: 20px 20px 56px 20px;
  box-sizing: border-box;
  background-color: rgb(241, 241, 241);
  border: 1px solid rgba(0, 0, 0, 0.06);
  transform-origin: 0 50%;
  transform: translateZ(3px) rotateY(0deg);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  transition: transform 340ms @book-close-ease 84ms;
}

.book-cover-caption {
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 0;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  opacity: 0;
  transform: translateY(3px);
  pointer-events: none;
  transition:
    opacity 220ms @book-close-ease,
    transform 240ms @book-close-ease;
}

.book-cover-location {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: rgba(43, 78, 32, 0.84);
}

.book-cover-date {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
  color: rgba(97, 138, 84, 0.85);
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

.book-open-state() {
  z-index: 6;
  transition-delay: 0ms;

  .book-shadow--rest {
    opacity: 0;
  }

  .book-shadow--open {
    opacity: 1;
    transform: translate3d(0, 10px, 0) scale(1.03, 1.02);
    transition:
      opacity 400ms @book-open-ease,
      transform 400ms @book-open-ease;
  }

  .book-cover {
    transform: translateZ(3px) rotateY(-32deg);
    transition: transform 420ms @book-open-ease 0ms;
  }

  .book-page--1 {
    transform: translateZ(2.4px) rotateY(-22.4deg);
    transition: transform 420ms @book-open-ease 28ms;

    .book-page-shade {
      opacity: 0.8;
      transition: opacity 380ms @book-open-ease 28ms;
    }
  }

  .book-page--2 {
    transform: translateZ(1.8px) rotateY(-15.7deg);
    transition: transform 420ms @book-open-ease 56ms;

    .book-page-shade {
      opacity: 0.6;
      transition: opacity 380ms @book-open-ease 56ms;
    }
  }

  .book-page--3 {
    transform: translateZ(1.2px) rotateY(-11deg);
    transition: transform 420ms @book-open-ease 84ms;

    .book-page-shade {
      opacity: 0.45;
      transition: opacity 380ms @book-open-ease 84ms;
    }
  }

  .book-cover-caption {
    opacity: 1;
    transform: translateY(0);
    transition:
      opacity 260ms @book-close-ease 60ms,
      transform 280ms @book-close-ease 60ms;
  }
}

@media (min-width: 769px) and (hover: hover) and (pointer: fine) {
  .image-box.is-book-enabled:not(.is-hero-active):hover {
    .book-open-state();
  }
}

@media (min-width: 769px) {
  .image-box.is-book-enabled:not(.is-hero-active):focus-visible {
    .book-open-state();

    .book-cover {
      box-shadow: 0 0 0 2px rgba(43, 78, 32, 0.45);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .image-box.is-book-enabled:not(.is-hero-active):hover,
  .image-box.is-book-enabled:not(.is-hero-active):focus-visible {
    .book-cover {
      transform: translateZ(3px) translateY(-3px);
      transition: transform 180ms ease-out;
    }

    .book-page--1,
    .book-page--2,
    .book-page--3 {
      transform: translateZ(1.2px);
      transition: none;
    }

    .book-page-shade {
      opacity: 0;
    }
  }
}

@media (max-width: 768px) {
  .image-box {
    border-radius: 4px;
    perspective: none;
  }

  .hero-rect-anchor {
    inset: 0;
  }

  .book-stage {
    transform-style: flat;
  }

  .book-cover {
    padding: 0;
    border: 0;
    border-radius: 4px;
    background-color: transparent;
    box-shadow: none;
    transform: none;
    transition: none;
  }

  .image {
    border-radius: 4px;
  }
}
</style>
