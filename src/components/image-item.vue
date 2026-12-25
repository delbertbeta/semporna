<template>
  <div
    class="image-box"
    :class="{
      'is-book-enabled': bookEnabled,
      'is-hero-active': isHeroHidden,
    }"
    :data-intro-variant="introVariant"
    :data-intro-stage="introStage"
    :style="cardIntroStyle"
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
      <div class="book-shadow book-shadow--rest" aria-hidden="true" />
      <div class="book-shadow book-shadow--open" aria-hidden="true" />
    </template>

    <div class="book-stage">
      <template v-if="bookEnabled">
        <div class="book-back-board" aria-hidden="true" />

        <div class="book-page book-page--3" aria-hidden="true">
          <div class="book-page-shade" />
        </div>

        <div class="book-page book-page--2" aria-hidden="true">
          <div class="book-page-decor">
            <span class="book-page-tab" />
            <span class="book-page-stripes" />
            <span class="book-page-ticks" />
          </div>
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
import { getCardIntroDelayMs } from '@/utils/intro-animation';

const props = defineProps<{ item: AlbumMeta; index?: number }>();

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
const { hiddenSourceKey, introVariant, introStage } = storeToRefs(store);
const { isMobile } = useScrollOffset();

const bookEnabled = computed(() => shouldEnableImageItemHover(isMobile.value));
const cardIntroStyle = computed(() =>
  introStage.value !== 'done'
    ? { '--card-intro-delay': `${getCardIntroDelayMs(props.index ?? 0)}ms` }
    : undefined
);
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
    perspective: 1450px;
    perspective-origin: 97% 50%;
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
  inset: 12px;
  border-radius: @book-page-radius;
  pointer-events: none;
  z-index: 0;
  background: transparent;
  transition:
    opacity 320ms @book-close-ease,
    transform 320ms @book-close-ease;
}

.book-shadow--rest {
  opacity: 1;
  transform: translate3d(0, 0, 0);
  box-shadow:
    0 4px 12px rgba(46, 38, 28, 0.08),
    0 14px 36px rgba(46, 38, 28, 0.06);
}

.book-shadow--open {
  opacity: 0;
  transform: translate3d(0, 0, 0);
  box-shadow:
    0 14px 26px rgba(46, 38, 28, 0.13),
    0 28px 54px rgba(46, 38, 28, 0.1);
}

.book-stage {
  position: relative;
  z-index: 1;
  transform-style: preserve-3d;
  -webkit-transform-style: preserve-3d;
}

.book-back-board {
  position: absolute;
  inset: 8px;
  border-radius: 2px;
  background-color: #e5dfd4;
  border: 1px solid rgba(68, 58, 46, 0.08);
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
  border: 1px solid rgba(68, 58, 46, 0.1);
  box-sizing: border-box;
  transition: transform 340ms @book-close-ease;
}

.book-page--1 {
  background: #fdfbf7;
  transform: translateZ(2.4px) rotateY(0deg);
  transition-delay: 56ms;
}

.book-page--2 {
  right: 4px;
  background: #f7f3eb;
  transform: translateZ(1.8px) rotateY(0deg);
  transition-delay: 28ms;
}

.book-page--3 {
  right: 3px;
  background: #f1ece2;
  transform: translateZ(1.2px) rotateY(0deg);
  transition-delay: 0ms;
}

.book-page-decor {
  position: absolute;
  top: 12px;
  right: 0;
  bottom: 14px;
  width: 14px;
  pointer-events: none;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}

.book-page-tab {
  width: 6px;
  height: 26px;
  border-radius: 2px 0 0 2px;
  background-color: rgba(97, 138, 84, 0.58);
}

.book-page-stripes {
  width: 5px;
  flex: 1;
  min-height: 28px;
  margin-right: 3px;
  border-radius: 1px;
  background: repeating-linear-gradient(
    -45deg,
    rgba(97, 138, 84, 0.34) 0px,
    rgba(97, 138, 84, 0.34) 4px,
    transparent 4px,
    transparent 8px,
    rgba(156, 114, 78, 0.3) 8px,
    rgba(156, 114, 78, 0.3) 12px,
    transparent 12px,
    transparent 16px
  );
}

.book-page-ticks {
  width: 8px;
  height: 30px;
  margin-right: 2px;
  background: repeating-linear-gradient(
    to bottom,
    rgba(68, 58, 46, 0.24) 0px,
    rgba(68, 58, 46, 0.24) 1px,
    transparent 1px,
    transparent 6px
  );
}

.book-page-shade {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
  opacity: 0;
  background: linear-gradient(
    90deg,
    rgba(46, 38, 28, 0.2) 0%,
    rgba(46, 38, 28, 0.055) 54%,
    rgba(46, 38, 28, 0) 85%
  );
  transition: opacity 320ms @book-close-ease;
}

.book-cover {
  position: relative;
  border-radius: @book-radius;
  overflow: hidden;
  padding: 20px 20px 56px 20px;
  box-sizing: border-box;
  background-color: #ffffff;
  border: 1px solid rgba(68, 58, 46, 0.08);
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
    transform: translate3d(0, 4px, 0);
    transition:
      opacity 360ms @book-open-ease,
      transform 360ms @book-open-ease;
  }

  /* Use fractional negative degrees so Rsbuild's CSS minifier does not
     normalize integer negative angles (e.g. -27deg -> 333deg). */
  .book-cover {
    transform: translateZ(3px) rotateY(-27.5deg);
    transition: transform 380ms @book-open-ease 0ms;
  }

  .book-page--1 {
    transform: translateZ(2.4px) rotateY(-18.8deg);
    transition: transform 380ms @book-open-ease 28ms;

    .book-page-shade {
      opacity: 0.72;
      transition: opacity 340ms @book-open-ease 28ms;
    }
  }

  .book-page--2 {
    transform: translateZ(1.8px) rotateY(-9.5deg);
    transition: transform 380ms @book-open-ease 56ms;

    .book-page-shade {
      opacity: 0.5;
      transition: opacity 340ms @book-open-ease 56ms;
    }
  }

  .book-page--3 {
    transform: translateZ(1.2px) rotateY(-3.5deg);
    transition: transform 380ms @book-open-ease 84ms;

    .book-page-shade {
      opacity: 0.35;
      transition: opacity 340ms @book-open-ease 84ms;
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

.image-box[data-intro-stage='loading']:not([data-intro-variant='off']) {
  opacity: 0;
}

/* Variant A: Editorial Curtain Stagger */
.image-box[data-intro-stage='entering'][data-intro-variant='curtain'] {
  animation: card-curtain-in 480ms var(--ease-out)
    calc(220ms + var(--card-intro-delay, 0ms)) both;
}

/* Variant B: Darkroom Paper Exposure */
.image-box[data-intro-stage='entering'][data-intro-variant='darkroom'] {
  animation: card-darkroom-in 520ms cubic-bezier(0.22, 1, 0.36, 1)
    calc(240ms + var(--card-intro-delay, 0ms)) both;

  .book-cover {
    animation: card-darkroom-expose 560ms cubic-bezier(0.22, 1, 0.36, 1)
      calc(240ms + var(--card-intro-delay, 0ms)) both;
  }
}

/* Variant C: Crisp Gallery & Book-Cover Breeze Settle */
.image-box[data-intro-stage='entering'][data-intro-variant='choreo'] {
  animation: card-choreo-in 460ms var(--ease-out)
    calc(110ms + var(--card-intro-delay, 0ms)) both;
}

@media (min-width: 769px) {
  .image-box.is-book-enabled[data-intro-stage='entering'][data-intro-variant='choreo']:not(:hover):not(:focus-visible):not(.is-hero-active) {
    .book-cover {
      animation: book-cover-breeze-settle 540ms cubic-bezier(0.22, 1, 0.36, 1)
        calc(150ms + var(--card-intro-delay, 0ms)) both;
    }

    .book-page--1 {
      animation: book-page-breeze-settle 500ms cubic-bezier(0.22, 1, 0.36, 1)
        calc(170ms + var(--card-intro-delay, 0ms)) both;
    }
  }
}

@keyframes card-curtain-in {
  from {
    opacity: 0;
    transform: translateY(22px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes card-darkroom-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes card-darkroom-expose {
  from {
    clip-path: inset(0 0 22% 0 round 8px);
    filter: brightness(0.84) saturate(0.72);
  }
  to {
    clip-path: inset(0 0 0 0 round 8px);
    filter: brightness(1) saturate(1);
  }
}

@keyframes card-choreo-in {
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.975);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes book-cover-breeze-settle {
  from {
    transform: translateZ(3px) rotateY(-16.5deg);
  }
  to {
    transform: translateZ(3px) rotateY(0deg);
  }
}

@keyframes book-page-breeze-settle {
  from {
    transform: translateZ(2.4px) rotateY(-8.5deg);
  }
  to {
    transform: translateZ(2.4px) rotateY(0deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .image-box,
  .image-box .book-cover,
  .image-box .book-page--1 {
    opacity: 1 !important;
    animation: none !important;
  }
}
</style>
