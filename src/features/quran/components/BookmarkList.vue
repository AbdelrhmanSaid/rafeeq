<script setup>
import { computed } from 'vue'
import { IconX } from '@tabler/icons-vue'
import { useQuranBookmarks } from '@/features/quran/composables/useQuranBookmarks'
import { pageOfAyah, parseVerseKey, surahName } from '@/features/quran/lib/mushaf'
import { toArabicNumerals } from '@/shared/utils/arabic'

const { bookmarks, removeBookmark } = useQuranBookmarks()

const rows = computed(() =>
  bookmarks.value.map((bookmark) => {
    const { surah, ayah } = parseVerseKey(bookmark.key)
    return {
      ...bookmark,
      title: `${surahName(surah)} ${toArabicNumerals(ayah)}`,
      page: pageOfAyah(surah, ayah),
    }
  }),
)
</script>

<template>
  <ul class="list-group">
    <li v-for="row in rows" :key="row.key" class="list-group-item list-group-item-action bookmark-row">
      <div class="d-flex align-items-center gap-3">
        <RouterLink
          :to="{ name: 'quran-page', params: { page: row.page }, query: { ayah: row.key } }"
          class="stretched-link text-decoration-none text-reset d-flex align-items-center gap-3 min-w-0 flex-grow-1"
        >
          <span class="bookmark-dot" :class="`mark-${row.color}`" aria-hidden="true"></span>
          <span class="bookmark-row__title fw-medium text-truncate">{{ row.title }}</span>
          <small class="bookmark-row__meta text-body-secondary">صفحة {{ toArabicNumerals(row.page) }}</small>
        </RouterLink>
        <button
          type="button"
          class="btn btn-flat btn-icon bookmark-row__remove position-relative z-1"
          :aria-label="`إزالة الإشارة المرجعية ${row.title}`"
          @click="removeBookmark(row.key)"
        >
          <IconX size="1.15rem" aria-hidden="true" />
        </button>
      </div>
    </li>
  </ul>
</template>

<style lang="scss" scoped>
.bookmark-row {
  padding-block: 0.375rem;
}

.bookmark-row__title {
  flex-shrink: 0;
  max-width: calc(100% - 2.75rem);
}

.bookmark-row__meta {
  display: block;
  min-width: 0;
  margin-inline-start: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bookmark-row__remove {
  flex-shrink: 0;
  margin-inline-end: -0.75rem;
  border-radius: 50%;
  color: var(--bs-secondary-color);
}

.bookmark-dot {
  flex-shrink: 0;
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  background: var(--mark-solid);
}
</style>
