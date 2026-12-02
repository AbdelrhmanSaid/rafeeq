<script setup>
import { ref } from 'vue'
import { onLongPress } from '@vueuse/core'
import { IconDownload, IconShare3, IconCopy, IconRestore } from '@tabler/icons-vue'
import { exportComponent } from '@/features/azkar/lib/exportImage'
import { toast } from 'vue-sonner'
import { toArabicNumerals } from '@/shared/utils/arabic'
import { canShare, share } from '@/shared/utils/share'
import { isNativeApp } from '@/shared/utils/platform'
import { useIsMobile } from '@/shared/composables/useIsMobile'
import { useZekrScroll } from '@/features/azkar/composables/useZekrScroll'
import { useZekrVibration } from '@/features/azkar/composables/useZekrVibration'

import BottomSheet from '@/shared/ui/BottomSheet.vue'
import ZekrImage from '@/features/azkar/components/ZekrImage.vue'

const props = defineProps({
  text: {
    type: String,
    required: true,
  },
  repeat: {
    type: Number,
    default: 1,
  },
  reference: {
    type: String,
  },
  benefit: {
    type: String,
  },
})

const count = defineModel('count', { type: Number, default: 0 })

const card = ref(null)
const showActions = ref(false)
const isMobile = useIsMobile()
const { vibrateOnFinish } = useZekrVibration()
const { scrollToNextZekr } = useZekrScroll(card)

const increment = () => {
  if (count.value >= props.repeat) return

  // A model read immediately after writing can still be stale.
  const next = count.value + 1
  count.value = next

  if (next === props.repeat) {
    vibrateOnFinish()
    scrollToNextZekr()
  }
}

const reset = () => {
  if (count.value > 0) count.value = 0
}

let longPressed = false
let touchMoved = false
let touchStartY = null

const onTouchStart = (e) => {
  touchStartY = e.touches?.[0]?.clientY ?? null
}

const onTouchEnd = (e) => {
  const endY = e.changedTouches?.[0]?.clientY
  touchMoved = touchStartY != null && endY != null && Math.abs(endY - touchStartY) > 12
  touchStartY = null
}

// Cleared on every press: iOS sometimes skips pointerup, and a stale flag would swallow the next tap.
const onPressStart = () => {
  longPressed = false
}

// Action clicks don't count but must still bubble: Bootstrap closes the open dropdown on a document click.
const onCardClick = (e) => {
  if (e.target.closest?.('.card-actions')) return
  if (!longPressed && !touchMoved) increment()
  longPressed = false
  touchMoved = false
}

// Mobile long presses may not emit a click, so count them separately.
onLongPress(
  card,
  (e) => {
    if (!isMobile.value || e.target.closest('.btn-counter, .card-actions')) return
    longPressed = true
    increment()
  },
  { distanceThreshold: 10, onMouseUp: () => setTimeout(() => (longPressed = false), 100) },
)

const exportAsImage = () => {
  showActions.value = false
  toast.promise(
    async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      return exportComponent(ZekrImage, props, 'zekr', { expectedWidth: 512 })
    },
    {
      loading: 'جاري التصدير...',
      // The app has no downloads to show it in, so it says where the image went.
      success: isNativeApp ? 'تم حفظ الصورة في المعرض' : 'تم تصدير الصورة بنجاح',
      error: 'حدث خطأ أثناء تصدير الصورة',
    },
  )
}

const shareZekr = async () => {
  if (!canShare()) return copyZekr()

  showActions.value = false
  try {
    await share({ title: 'رفيق', text: props.text })
    toast.success('تم مشاركة الذكر بنجاح')
  } catch (e) {
    if (e?.name !== 'AbortError') toast.error('حدث خطأ أثناء مشاركة الذكر')
  }
}

function copyZekr() {
  showActions.value = false
  toast.promise(() => navigator.clipboard.writeText(props.text), {
    loading: 'جاري النسخ...',
    success: 'تم نسخ الذكر بنجاح',
    error: 'حدث خطأ أثناء نسخ الذكر',
  })
}
</script>

<template>
  <div
    ref="card"
    class="card zekr-card-root"
    :class="{ completed: count >= repeat }"
    @click="onCardClick"
    @pointerdown="onPressStart"
    @touchstart.passive="onTouchStart"
    @touchend.passive="onTouchEnd"
  >
    <div class="zekr-body">
      <p class="zekr-text font-quran">{{ text }}</p>

      <p v-if="benefit || reference" class="zekr-note">
        <span v-if="reference">{{ reference }}</span>
        <span v-if="benefit && reference"> - </span>
        <span v-if="benefit">{{ benefit }}</span>
      </p>
    </div>

    <div class="zekr-footer" :style="{ '--progress': count / repeat }">
      <button class="btn-counter" type="button" aria-label="تسجيل تكرار الذكر" @click.stop="increment">
        {{ toArabicNumerals(`${count} / ${repeat}`) }}
      </button>
      <span class="visually-hidden" role="status">{{ toArabicNumerals(count) }} من {{ toArabicNumerals(repeat) }}</span>

      <div class="card-actions">
        <button type="button" aria-label="تصفير" :disabled="count === 0" @click="reset">
          <IconRestore size="18" />
        </button>

        <button
          v-if="isMobile"
          type="button"
          aria-label="خيارات الذكر"
          aria-haspopup="dialog"
          :aria-expanded="showActions"
          @click="showActions = true"
        >
          <IconShare3 size="18" />
        </button>

        <div v-else class="dropdown">
          <button type="button" data-bs-toggle="dropdown" aria-label="خيارات الذكر">
            <IconShare3 size="18" />
          </button>

          <ul class="dropdown-menu dropdown-menu-end">
            <li>
              <button class="dropdown-item d-flex align-items-center gap-2" @click="exportAsImage">
                <IconDownload size="18" />
                <span>تنزيل</span>
              </button>
            </li>
            <li>
              <button class="dropdown-item d-flex align-items-center gap-2" @click="shareZekr">
                <IconShare3 size="18" />
                <span>مشاركة</span>
              </button>
            </li>
            <li>
              <button class="dropdown-item d-flex align-items-center gap-2" @click="copyZekr">
                <IconCopy size="18" />
                <span>نسخ</span>
              </button>
            </li>
          </ul>
        </div>

        <BottomSheet :show="showActions" title="خيارات الذكر" @close="showActions = false">
          <ul class="bottom-sheet-list">
            <li>
              <button type="button" class="bottom-sheet-item" @click="exportAsImage">
                <IconDownload size="20" />
                <span>تنزيل كصورة</span>
              </button>
            </li>
            <li>
              <button type="button" class="bottom-sheet-item" @click="shareZekr">
                <IconShare3 size="20" />
                <span>مشاركة</span>
              </button>
            </li>
            <li>
              <button type="button" class="bottom-sheet-item" @click="copyZekr">
                <IconCopy size="20" />
                <span>نسخ</span>
              </button>
            </li>
          </ul>
        </BottomSheet>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
/* Card opacity would trap its dropdown in a lower stacking context, so only the text dims when done. */
.completed {
  background-color: color-mix(in srgb, var(--bs-primary) 4%, var(--app-surface));

  /* Dimmed only as far as the text stays at 4.5:1 in the light looks. */
  .zekr-text {
    opacity: 0.65;
  }

  .zekr-note {
    opacity: 0.85;
  }

  .zekr-footer::before {
    background: color-mix(in srgb, var(--bs-primary) 30%, var(--app-surface));
  }
}

.zekr-body {
  padding: 1.25rem 1.25rem 1rem;
  container-type: inline-size;
}

.zekr-text {
  margin: 0;
  font-size: 1.625rem;
  line-height: 2;
  text-align: start;

  @container (min-width: 17em) {
    text-align: justify;
  }
}

.zekr-note {
  margin: 0.5rem 0 0;
  color: var(--bs-secondary-color);
  font-size: 0.8125rem;
  line-height: 1.7;
}

.zekr-footer {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-block: 0.375rem;
  padding-inline: 0.75rem 0.375rem;
  border-top: 1px solid var(--app-hairline);

  &::before {
    content: '';
    position: absolute;
    inset-block-start: -1px;
    inset-inline-start: 0;
    width: calc(var(--progress) * 100%);
    height: 3px;
    background: var(--bs-primary);
    transition: width 0.2s var(--app-ease);
  }
}

.btn-counter {
  min-width: 4rem;
  padding: 0.25rem 0.75rem;
  border: 0;
  border-radius: 999px;
  /* Soft, like .btn-soft; the progress line keeps the strong colour. */
  background: var(--app-tint);
  color: var(--app-primary-ink);
  font-size: 0.9375rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  transition: background-color 0.15s ease;

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: var(--app-tint-strong);
    }
  }

  &:active {
    background: color-mix(in srgb, var(--bs-primary) 22%, transparent);
  }
}

[data-bs-theme='dark'] .btn-counter {
  color: color-mix(in srgb, var(--bs-primary) 35%, #fff);
}

.card-actions {
  display: flex;
  align-items: center;
  margin-inline-start: auto;

  > button,
  [data-bs-toggle='dropdown'] {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--bs-secondary-color);

    @media (hover: hover) and (pointer: fine) {
      &:hover:not(:disabled) {
        background-color: var(--app-tint);
        color: var(--app-primary-ink);
      }
    }

    &:disabled {
      opacity: 0.35;
    }
  }
}

.zekr-card-root {
  cursor: pointer;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  touch-action: manipulation;
}
</style>
