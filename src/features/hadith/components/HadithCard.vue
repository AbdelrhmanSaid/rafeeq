<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { IconCopy, IconDownload, IconHeart, IconHeartFilled, IconPhotoShare, IconShare3 } from '@tabler/icons-vue'
import { useContentActions } from '@/shared/composables/useContentActions'
import { useIsMobile } from '@/shared/composables/useIsMobile'
import { toArabicNumerals } from '@/shared/utils/arabic'
import { formatGradeLabel } from '@/features/hadith/lib/hadith'

import BottomSheet from '@/shared/ui/BottomSheet.vue'

const props = defineProps({
  number: {
    type: Number,
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  bookName: {
    type: String,
    default: '',
  },
  chapterName: {
    type: String,
    default: '',
  },
  chapterTo: {
    type: [String, Object],
    default: null,
  },
  grade: {
    type: Object,
    default: null,
  },
  favorite: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['toggle-favorite'])

const showActions = ref(false)
const isMobile = useIsMobile()

const numberLabel = computed(() => `حديث ${toArabicNumerals(props.number)}`)
const hasDistinctChapter = computed(() => Boolean(props.chapterName) && props.chapterName !== props.bookName)

const bookChipLabel = computed(() => {
  if (!props.bookName) return numberLabel.value
  return hasDistinctChapter.value ? props.bookName : `${props.bookName} · ${numberLabel.value}`
})

const chapterChipLabel = computed(() => (hasDistinctChapter.value ? `${props.chapterName} · ${numberLabel.value}` : ''))

const gradeDisplayLabel = computed(() => formatGradeLabel(props.grade))
const gradeLevel = computed(() => props.grade?.level ?? 'unknown')

const shareTitle = computed(() => (props.bookName ? `${props.bookName} · ${numberLabel.value}` : numberLabel.value))

const formattedText = computed(() => {
  const gradeSuffix = props.grade?.label ? ` (${gradeDisplayLabel.value})` : ''
  const source = hasDistinctChapter.value ? `${props.bookName} — ${chapterChipLabel.value}` : bookChipLabel.value
  return `${props.text}\n\n— ${source}${gradeSuffix}`
})

const {
  copy: copyHadith,
  share: shareHadith,
  downloadImage: downloadAsImage,
  shareImage: shareAsImage,
} = useContentActions({
  text: formattedText,
  title: shareTitle,
  label: 'الحديث',
  onAction: () => (showActions.value = false),
  image: () => ({
    filePrefix: 'hadith',
    props: {
      text: props.text,
      source: bookChipLabel.value,
      note: chapterChipLabel.value,
      badge: props.grade?.label ? gradeDisplayLabel.value : '',
    },
  }),
})
</script>

<template>
  <article class="card hadith-card">
    <div class="hadith-body">
      <p class="hadith-text font-quran">{{ text }}</p>
    </div>

    <div class="hadith-footer">
      <div class="hadith-meta">
        <span class="chip">{{ bookChipLabel }}</span>
        <span class="chip grade-chip" :class="`grade-chip--${gradeLevel}`">{{ gradeDisplayLabel }}</span>
        <RouterLink v-if="chapterChipLabel && chapterTo" :to="chapterTo" class="chip chapter-chip chapter-chip--link">
          {{ chapterChipLabel }}
        </RouterLink>
        <span v-else-if="chapterChipLabel" class="chip chapter-chip">{{ chapterChipLabel }}</span>
      </div>

      <div class="card-actions">
        <button
          type="button"
          class="fav-action"
          :class="{ 'is-active': favorite }"
          :title="favorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'"
          :aria-label="favorite ? 'إزالة الحديث من المفضلة' : 'إضافة الحديث للمفضلة'"
          :aria-pressed="favorite"
          @click="emit('toggle-favorite')"
        >
          <IconHeartFilled v-if="favorite" size="18" class="text-danger" />
          <IconHeart v-else size="18" />
        </button>

        <button
          v-if="isMobile"
          type="button"
          aria-label="خيارات الحديث"
          aria-haspopup="dialog"
          :aria-expanded="showActions"
          @click="showActions = true"
        >
          <IconShare3 size="18" />
        </button>

        <div v-else class="dropdown">
          <button type="button" data-bs-toggle="dropdown" aria-label="خيارات الحديث">
            <IconShare3 size="18" />
          </button>

          <ul class="dropdown-menu dropdown-menu-end">
            <li>
              <button type="button" class="dropdown-item d-flex align-items-center gap-2" @click="shareHadith">
                <IconShare3 size="18" />
                <span>مشاركة</span>
              </button>
            </li>
            <li>
              <button type="button" class="dropdown-item d-flex align-items-center gap-2" @click="shareAsImage">
                <IconPhotoShare size="18" />
                <span>مشاركة كصورة</span>
              </button>
            </li>
            <li>
              <button type="button" class="dropdown-item d-flex align-items-center gap-2" @click="downloadAsImage">
                <IconDownload size="18" />
                <span>تنزيل كصورة</span>
              </button>
            </li>
            <li>
              <button type="button" class="dropdown-item d-flex align-items-center gap-2" @click="copyHadith">
                <IconCopy size="18" />
                <span>نسخ</span>
              </button>
            </li>
          </ul>
        </div>

        <BottomSheet :show="showActions" title="خيارات الحديث" @close="showActions = false">
          <ul class="bottom-sheet-list">
            <li>
              <button type="button" class="bottom-sheet-item" @click="shareHadith">
                <IconShare3 size="20" />
                <span>مشاركة</span>
              </button>
            </li>
            <li>
              <button type="button" class="bottom-sheet-item" @click="shareAsImage">
                <IconPhotoShare size="20" />
                <span>مشاركة كصورة</span>
              </button>
            </li>
            <li>
              <button type="button" class="bottom-sheet-item" @click="downloadAsImage">
                <IconDownload size="20" />
                <span>تنزيل كصورة</span>
              </button>
            </li>
            <li>
              <button type="button" class="bottom-sheet-item" @click="copyHadith">
                <IconCopy size="20" />
                <span>نسخ</span>
              </button>
            </li>
          </ul>
        </BottomSheet>
      </div>
    </div>
  </article>
</template>

<style lang="scss" scoped>
.hadith-body {
  padding: 1.25rem 1.25rem 1rem;
  container-type: inline-size;
}

.hadith-text {
  margin: 0;
  font-size: 1.45rem;
  line-height: 2;
  text-align: start;

  @container (min-width: 17em) {
    text-align: justify;
  }
}

.hadith-footer {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-block: 0.375rem;
  padding-inline: 0.75rem 0.375rem;
  border-top: 1px solid var(--app-hairline);
}

.hadith-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.375rem;
  min-width: 0;
}

.chapter-chip {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  background: rgba(var(--bs-secondary-rgb), 0.12);
  color: var(--bs-secondary-color);
  font-weight: 500;
}

.chapter-chip--link {
  text-decoration: none;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: var(--app-tint);
      color: var(--app-primary-ink);
    }
  }
}

[data-bs-theme='dark'] .chapter-chip--link {
  @media (hover: hover) and (pointer: fine) {
    &:hover {
      background: var(--app-tint-strong);
      color: color-mix(in srgb, var(--bs-primary) 35%, #fff);
    }
  }
}

.grade-chip--sahih {
  background: rgba(25, 135, 84, 0.12);
  color: #146c43;
}

.grade-chip--hasan {
  background: rgba(11, 114, 133, 0.12);
  color: #0b7285;
}

.grade-chip--daif {
  background: rgba(217, 119, 6, 0.13);
  color: #9a5b04;
}

.grade-chip--mawdu {
  background: rgba(220, 53, 69, 0.12);
  color: #b02a37;
}

.grade-chip--unknown {
  background: rgba(var(--bs-secondary-rgb), 0.12);
  color: var(--bs-secondary-color);
  font-weight: 500;
}

[data-bs-theme='dark'] {
  .grade-chip--sahih {
    background: rgba(25, 135, 84, 0.22);
    color: #75b798;
  }

  .grade-chip--hasan {
    background: rgba(11, 114, 133, 0.24);
    color: #66d9e8;
  }

  .grade-chip--daif {
    background: rgba(217, 119, 6, 0.22);
    color: #ffda6a;
  }

  .grade-chip--mawdu {
    background: rgba(220, 53, 69, 0.22);
    color: #ea868f;
  }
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
    transition:
      background-color 0.15s ease,
      color 0.15s ease;

    @media (hover: hover) and (pointer: fine) {
      &:hover {
        background-color: var(--app-tint);
        color: var(--app-primary-ink);
      }
    }
  }

  > .fav-action {
    @media (hover: hover) and (pointer: fine) {
      &:hover {
        background-color: rgba(var(--bs-danger-rgb), 0.1);
        color: var(--bs-danger);
      }
    }

    &.is-active {
      color: var(--bs-danger);
    }
  }
}
</style>
