<script setup>
import { computed, ref, watch } from 'vue'
import { IconArrowForwardUp } from '@tabler/icons-vue'
import { PAGE_COUNT, plainSurahName, readingSurahOfPage } from '@/features/quran/lib/mushaf'
import { toArabicNumerals } from '@/shared/utils/arabic'

const props = defineProps({
  page: { type: Number, required: true },
  returnPage: { type: Number, default: null },
  hidden: { type: Boolean, default: false },
})

const emit = defineEmits(['go'])

const value = ref(props.page)
watch(
  () => props.page,
  (page) => (value.value = page),
)

const dragging = computed(() => value.value !== props.page)
const progress = computed(() => (value.value - 1) / (PAGE_COUNT - 1))
const surah = computed(() => plainSurahName(readingSurahOfPage(value.value)))
const valueText = computed(() => `صفحة ${toArabicNumerals(value.value)}، سورة ${surah.value}`)
</script>

<template>
  <div class="page-slider" :class="{ 'is-hidden': hidden }">
    <output v-if="dragging" class="page-slider__preview" aria-hidden="true">
      سورة {{ surah }}
      <span class="page-slider__dot"></span>
      صفحة {{ toArabicNumerals(value) }}
    </output>

    <div class="page-slider__inner">
      <div class="page-slider__track" :style="{ '--progress': progress }">
        <input
          v-model.number="value"
          class="page-slider__input"
          type="range"
          min="1"
          :max="PAGE_COUNT"
          step="1"
          aria-label="الانتقال إلى صفحة"
          :aria-valuetext="valueText"
          @change="emit('go', value)"
        />
        <span class="page-slider__thumb" aria-hidden="true">{{ toArabicNumerals(value) }}</span>
      </div>

      <button
        type="button"
        class="page-slider__return"
        :disabled="!returnPage"
        :aria-label="returnPage ? `العودة إلى صفحة ${toArabicNumerals(returnPage)}` : 'العودة إلى الصفحة السابقة'"
        @click="emit('go', returnPage)"
      >
        <IconArrowForwardUp size="1.125rem" aria-hidden="true" />
        <span v-if="returnPage">{{ toArabicNumerals(returnPage) }}</span>
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
:global(.main-content-embed .page-slider) {
  bottom: env(safe-area-inset-bottom, 0px);
}

.page-slider {
  position: fixed;
  inset-inline: 0;
  bottom: calc(var(--navbar-height) + env(safe-area-inset-bottom, 0px));
  // Above the player pill, so the drag preview shows over it.
  z-index: 1011;
  height: var(--page-slider-height, 3.25rem);
  border-top: 1px solid var(--app-hairline);
  background: var(--app-glass);
  /* Lightning CSS mishandles a paired -webkit-backdrop-filter declaration. */
  backdrop-filter: blur(20px) saturate(1.6);
  transition:
    transform 0.3s var(--app-ease-out),
    opacity 0.2s ease;

  &.is-hidden {
    transform: translateY(calc(100% + var(--navbar-height) + env(safe-area-inset-bottom, 0px)));
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition:
      transform 0.2s ease-in,
      opacity 0.2s ease-in,
      visibility 0s 0.2s;
  }
}

.page-slider__inner {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  max-width: 32rem;
  height: 100%;
  margin-inline: auto;
  padding-inline: 1rem;
}

.page-slider__track {
  --thumb-width: 2.75rem;
  --thumb-height: 1.75rem;

  position: relative;
  flex: 1;
  min-width: 0;
}

// The native thumb stays for dragging and keys, invisible under the drawn one, since it can't hold text.
.page-slider__input {
  display: block;
  width: 100%;
  height: var(--thumb-height);
  margin: 0;
  background: transparent;
  cursor: pointer;
  appearance: none;

  &:focus {
    outline: none;
  }

  &::-webkit-slider-runnable-track {
    height: 0.375rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--bs-body-color) 16%, transparent);
  }

  &::-webkit-slider-thumb {
    width: var(--thumb-width);
    height: var(--thumb-height);
    margin-top: calc((0.375rem - var(--thumb-height)) / 2);
    border: 0;
    opacity: 0;
    appearance: none;
  }

  &::-moz-range-track {
    height: 0.375rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--bs-body-color) 16%, transparent);
  }

  &::-moz-range-thumb {
    width: var(--thumb-width);
    height: var(--thumb-height);
    border: 0;
    opacity: 0;
  }
}

.page-slider__thumb {
  position: absolute;
  top: 0;
  inset-inline-start: calc(var(--progress) * (100% - var(--thumb-width)));
  display: grid;
  place-items: center;
  width: var(--thumb-width);
  height: var(--thumb-height);
  border-radius: var(--bs-border-radius-pill);
  background: var(--bs-primary);
  box-shadow: 0 2px 6px -2px rgba(0, 0, 0, 0.3);
  color: var(--app-on-primary);
  font-size: 0.875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

.page-slider__input:focus-visible + .page-slider__thumb {
  outline: 2px solid var(--app-focus-ring);
  outline-offset: 2px;
}

.page-slider__return {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.125rem;
  flex-shrink: 0;
  width: 2.75rem;
  height: 2.75rem;
  margin-inline-end: -0.5rem;
  padding: 0;
  border: 0;
  border-radius: var(--bs-border-radius);
  background: none;
  color: var(--app-primary-ink);
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  transition:
    background-color 0.15s ease,
    transform 0.15s var(--app-ease-out);

  &:active:not(:disabled) {
    background-color: var(--app-tint);
    transform: scale(0.94);
  }

  &:disabled {
    color: var(--bs-secondary-color);
    opacity: 0.5;
  }

  &:focus-visible {
    outline: 2px solid var(--app-focus-ring);
    outline-offset: -2px;
  }
}

[data-bs-theme='dark'] .page-slider__return:not(:disabled) {
  color: color-mix(in srgb, var(--bs-primary) 35%, #fff);
}

.page-slider__preview {
  position: absolute;
  bottom: calc(100% + 0.5rem);
  inset-inline: 0;
  width: fit-content;
  margin-inline: auto;
  padding: 0.375rem 0.875rem;
  border-radius: var(--bs-border-radius-pill);
  background: var(--bs-body-color);
  color: var(--bs-body-bg);
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
}

/* A drawn dot, since a "·" beside Arabic numerals reads as the digit zero (٠). */
.page-slider__dot {
  display: inline-block;
  width: 3px;
  height: 3px;
  margin-inline: 0.375rem;
  border-radius: 50%;
  background: currentColor;
  vertical-align: middle;
}
</style>
