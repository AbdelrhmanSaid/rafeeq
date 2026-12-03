<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useOnline } from '@vueuse/core'
import { useRouteParams } from '@vueuse/router'
import { IconBookOff, IconChevronLeft, IconChevronRight, IconSearch } from '@tabler/icons-vue'

import Page from '@/layout/Page.vue'
import Heading from '@/shared/ui/Heading.vue'
import SearchField from '@/shared/ui/SearchField.vue'
import AsyncContent from '@/shared/ui/AsyncContent.vue'
import StatePanel from '@/shared/ui/StatePanel.vue'
import HadithCard from '@/features/hadith/components/HadithCard.vue'

import { fetchChapter } from '@/features/hadith/api'
import { formatHadithCount, getBook, getChapter, hadithKey } from '@/features/hadith/lib/hadith'
import { useAsyncData } from '@/shared/composables/useAsyncData'
import { usePageMeta } from '@/shared/composables/usePageMeta'
import { useSearch } from '@/shared/composables/useSearch'
import { useFavorites } from '@/shared/composables/useFavorites'
import { useScreenWakeLock } from '@/shared/composables/useScreenWakeLock'
import { useReconnectExecute } from '@/shared/composables/useReconnectExecute'
import { STORAGE_KEYS } from '@/shared/constants/storageKeys'

const router = useRouter()
const bookSlug = useRouteParams('book')
const chapterParam = useRouteParams('chapter')

const book = computed(() => getBook(bookSlug.value))
const chapter = computed(() => getChapter(bookSlug.value, chapterParam.value))

const chapterIndex = computed(() =>
  book.value && chapter.value ? book.value.chapters.findIndex((item) => item.id === chapter.value.id) : -1,
)
const previousChapter = computed(() => (chapterIndex.value > 0 ? book.value.chapters[chapterIndex.value - 1] : null))
const nextChapter = computed(() =>
  chapterIndex.value >= 0 && chapterIndex.value < book.value.chapters.length - 1
    ? book.value.chapters[chapterIndex.value + 1]
    : null,
)

const {
  data: chapterData,
  error,
  pending: isFetching,
  execute: reloadChapter,
} = useAsyncData(() => fetchChapter(bookSlug.value, chapterParam.value))

const search = ref('')
const { filtered: filteredHadiths } = useSearch(() => chapterData.value?.hadiths ?? [], ['text', 'number'], search)

watch([bookSlug, chapterParam], () => {
  search.value = ''
  reloadChapter()
})

useReconnectExecute(useOnline(), () => error.value && reloadChapter())

const { isFavorite, toggleFavorite } = useFavorites(STORAGE_KEYS.hadithFavorites)

usePageMeta(() => {
  if (book.value && chapter.value) {
    return {
      title: `${chapter.value.name} - ${book.value.name}`,
      description: `${chapter.value.name} من ${book.value.name} — ${formatHadithCount(chapter.value.count)}`,
      keywords: ['أحاديث', 'الحديث النبوي', book.value.name, chapter.value.name, 'رفيق'],
    }
  }
  if (!isFetching.value && !error.value) return { title: 'الباب غير موجود' }
})

useScreenWakeLock()
</script>

<template>
  <AsyncContent :pending="isFetching" :error="error" :retry="reloadChapter" loading-message="جاري تحميل الأحاديث...">
    <Page v-if="book && chapter && chapterData">
      <Heading
        class="mb-4"
        :title="chapter.name"
        :subtitle="`${book.name} · ${formatHadithCount(chapter.count)}`"
        :share="true"
      />

      <SearchField
        v-model="search"
        class="mb-3"
        placeholder="ابحث في أحاديث هذا الباب أو برقم الحديث"
        label="ابحث في أحاديث هذا الباب"
      />

      <template v-if="filteredHadiths.length">
        <HadithCard
          v-for="item in filteredHadiths"
          :key="item.number"
          class="mb-3 hadith-card-lazy"
          :number="item.number"
          :text="item.text"
          :book-name="book.name"
          :chapter-name="chapter.name"
          :grade="item.grade"
          :favorite="isFavorite(hadithKey(book.slug, chapter.id, item.number))"
          @toggle-favorite="toggleFavorite(hadithKey(book.slug, chapter.id, item.number))"
        />
      </template>

      <div v-else class="card p-3 mb-3">
        <StatePanel :icon="IconSearch" title="لا توجد نتائج" message="جرّب كلمة أخرى أو رقم حديث آخر." />
      </div>

      <nav v-if="!search && (previousChapter || nextChapter)" class="chapter-nav" aria-label="التنقل بين الأبواب">
        <RouterLink
          v-if="previousChapter"
          :to="{ name: 'hadith-chapter', params: { book: book.slug, chapter: previousChapter.id } }"
          class="btn btn-soft chapter-nav__link"
        >
          <IconChevronRight size="18" aria-hidden="true" />
          <span class="text-truncate">{{ previousChapter.name }}</span>
        </RouterLink>

        <RouterLink
          v-if="nextChapter"
          :to="{ name: 'hadith-chapter', params: { book: book.slug, chapter: nextChapter.id } }"
          class="btn btn-soft chapter-nav__link chapter-nav__link--next"
        >
          <span class="text-truncate">{{ nextChapter.name }}</span>
          <IconChevronLeft size="18" aria-hidden="true" />
        </RouterLink>
      </nav>
    </Page>

    <Page v-else class="full-height missing-chapter">
      <StatePanel :icon="IconBookOff" title="الباب غير موجود" message="لم نعثر على هذا الباب من الأحاديث.">
        <button type="button" class="btn btn-soft" @click="router.push({ name: 'hadith' })">الأحاديث النبوية</button>
      </StatePanel>
    </Page>
  </AsyncContent>
</template>

<style lang="scss" scoped>
.missing-chapter {
  display: grid;
  place-items: center;
}

.hadith-card-lazy {
  content-visibility: auto;
  contain-intrinsic-size: auto 260px;
}

/* Lift open menus out of content-visibility's paint containment. */
.hadith-card-lazy:has(.dropdown-menu.show) {
  content-visibility: visible;
}

.chapter-nav {
  display: flex;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.chapter-nav__link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-width: 0;
  max-width: 50%;

  svg {
    flex-shrink: 0;
  }

  &--next {
    margin-inline-start: auto;
  }
}
</style>
