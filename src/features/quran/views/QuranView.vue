<script setup>
import { computed, ref, watch } from 'vue'
import { IconBook, IconChevronLeft } from '@tabler/icons-vue'
import Page from '@/layout/Page.vue'
import Heading from '@/shared/ui/Heading.vue'
import SurahList from '@/features/quran/components/SurahList.vue'
import BookmarkList from '@/features/quran/components/BookmarkList.vue'
import { useQuranStore } from '@/features/quran/store'
import { useQuranBookmarks } from '@/features/quran/composables/useQuranBookmarks'
import { isPage, readingSurahOfPage, surahName } from '@/features/quran/lib/mushaf'
import { toArabicNumerals } from '@/shared/utils/arabic'

const quranStore = useQuranStore()
const { bookmarks } = useQuranBookmarks()

const saved = history.state?.quranSearch
const search = ref(saved?.text ?? '')
const shown = ref(saved?.shown)

watch([search, shown], ([text, count]) => {
  history.replaceState({ ...history.state, quranSearch: { text, shown: count } }, '')
})

const lastPage = computed(() => {
  const page = Number(quranStore.lastPage)
  return isPage(page) ? { page, surah: surahName(readingSurahOfPage(page)) } : null
})
</script>

<template>
  <Page>
    <Heading
      subtitle-desktop-only
      title="القرآن الكريم"
      subtitle="إن له لحلاوة، وإن عليه لطلاوة، وإن أعلاه لمثمر، وإن أسفله لمغدق، وإنه يعلو ولا يعلى عليه."
      :share="true"
    />

    <SurahList v-model:search="search" v-model:shown="shown">
      <template #before-list="{ search: text }">
        <template v-if="!text">
          <section v-if="lastPage" class="mb-4">
            <h2 class="list-title">متابعة القراءة</h2>
            <ul class="list-group">
              <li class="list-group-item list-group-item-action">
                <RouterLink
                  :to="{ name: 'quran-page', params: { page: lastPage.page } }"
                  class="stretched-link text-decoration-none text-reset d-flex align-items-center gap-3 min-w-0"
                >
                  <IconBook class="continue__icon" size="1.25rem" aria-hidden="true" />
                  <span class="continue__name fw-medium text-truncate">{{ lastPage.surah }}</span>
                  <small class="continue__meta text-body-secondary">صفحة {{ toArabicNumerals(lastPage.page) }}</small>
                  <IconChevronLeft class="continue__chevron" size="1.125rem" aria-hidden="true" />
                </RouterLink>
              </li>
            </ul>
          </section>

          <section v-if="bookmarks.length" class="mb-4">
            <h2 class="list-title">الإشارات المرجعية</h2>
            <BookmarkList />
          </section>
        </template>
      </template>
    </SurahList>
  </Page>
</template>

<style lang="scss" scoped>
.continue__name {
  flex-shrink: 0;
  max-width: calc(100% - 2.75rem);
}

.continue__meta {
  display: block;
  min-width: 0;
  margin-inline-start: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.continue__icon {
  flex-shrink: 0;
  color: var(--app-primary-ink);
}

.continue__chevron {
  flex-shrink: 0;
  color: var(--bs-secondary-color);
}
</style>
