<script setup>
import { computed, onMounted, reactive, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { refDebounced, useOnline } from '@vueuse/core'
import { IconBook, IconHeart, IconLoader2, IconSearch } from '@tabler/icons-vue'

import Page from '@/layout/Page.vue'
import Heading from '@/shared/ui/Heading.vue'
import SearchField from '@/shared/ui/SearchField.vue'
import LoadingState from '@/shared/ui/LoadingState.vue'
import ErrorState from '@/shared/ui/ErrorState.vue'
import OfflineState from '@/shared/ui/OfflineState.vue'
import StatePanel from '@/shared/ui/StatePanel.vue'
import HadithCard from '@/features/hadith/components/HadithCard.vue'

import books from '@/features/hadith/data/books.js'
import { fetchFavoriteHadiths } from '@/features/hadith/api'
import { formatHadithCount, hadithKey } from '@/features/hadith/lib/hadith'
import { useHadithSearch } from '@/features/hadith/composables/useHadithSearch'
import { useFavorites } from '@/shared/composables/useFavorites'
import { useReconnectExecute } from '@/shared/composables/useReconnectExecute'
import { toArabicNumerals } from '@/shared/utils/arabic'
import { STORAGE_KEYS } from '@/shared/constants/storageKeys'

const route = useRoute()
const online = useOnline()
const nav = useTemplateRef('nav')

onMounted(async () => {
  await document.fonts?.ready
  nav.value?.querySelector('.active')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' })
})

const { keys: favoriteKeys, isFavorite, toggleFavorite } = useFavorites(STORAGE_KEYS.hadithFavorites)

const tabs = [
  ...books.map((book) => ({ id: book.slug, title: book.name, icon: IconBook })),
  { id: 'favorites', title: 'المفضلة', icon: IconHeart },
]

const activeTab = computed(() => (tabs.some((tab) => tab.id === route.params.tab) ? route.params.tab : 'bukhari'))
const activeBook = computed(() => books.find((book) => book.slug === activeTab.value) ?? null)

const hadithQuery = ref('')
const debouncedQuery = refDebounced(hadithQuery, 200)
const search = reactive(useHadithSearch(debouncedQuery, () => activeBook.value?.slug ?? null))

const searchPlaceholder = computed(() =>
  activeBook.value && search.scope === 'book'
    ? `ابحث في ${activeBook.value.name} أو برقم الحديث`
    : 'ابحث في جميع الأحاديث أو برقم الحديث',
)

const favoriteItems = ref([])
const favoritesPending = ref(false)
const favoritesError = ref(null)

let favoritesRequestId = 0

async function loadFavorites() {
  const requestId = ++favoritesRequestId
  if (!favoriteKeys.value.length) {
    favoriteItems.value = []
    favoritesError.value = null
    favoritesPending.value = false
    return
  }

  favoritesPending.value = true
  favoritesError.value = null

  try {
    const items = await fetchFavoriteHadiths(favoriteKeys.value)
    if (requestId === favoritesRequestId) favoriteItems.value = items
  } catch (error) {
    if (requestId === favoritesRequestId) favoritesError.value = error
  } finally {
    if (requestId === favoritesRequestId) favoritesPending.value = false
  }
}

watch(
  activeTab,
  (tab) => {
    if (tab === 'favorites') loadFavorites()
  },
  { immediate: true },
)

watch(
  () => favoriteKeys.value.slice(),
  (nextKeys) => {
    if (activeTab.value !== 'favorites') return
    const keySet = new Set(nextKeys)
    const remaining = favoriteItems.value.filter((item) => keySet.has(item.key))
    if (remaining.length === nextKeys.length) {
      favoriteItems.value = remaining
    } else {
      loadFavorites()
    }
  },
)

useReconnectExecute(online, () => {
  if (activeTab.value === 'favorites' && favoritesError.value) loadFavorites()
  if (search.isSearching && search.failedCount > 0) search.retry()
})
</script>

<template>
  <Page>
    <Heading
      class="mb-4"
      subtitle-desktop-only
      title="الأحاديث النبوية"
      subtitle="تصفح وابحث في كتب الحديث الشريف مع بيان درجة الحديث"
      :share="true"
    />

    <SearchField v-model="hadithQuery" class="mb-3" :placeholder="searchPlaceholder" label="ابحث في الأحاديث" />

    <template v-if="search.isSearching">
      <div v-if="search.pending" class="status-state">
        <LoadingState
          :message="
            activeBook && search.scope === 'book'
              ? `جاري البحث في ${activeBook.name}...`
              : 'جاري البحث في جميع الكتب...'
          "
        />
      </div>

      <div v-else-if="search.hardFailed" class="status-state">
        <OfflineState v-if="!online" :retry="search.retry" />
        <ErrorState v-else message="حدث خطأ أثناء تحميل الأحاديث للبحث." :retry="search.retry" />
      </div>

      <template v-else-if="search.items.length">
        <div class="search-results-head">
          <h2 class="list-title mb-0">
            {{ formatHadithCount(search.total) }}
            <span v-if="activeBook && search.scope === 'book'" class="fw-normal text-secondary">
              في {{ activeBook.name }}
            </span>
          </h2>

          <div class="search-results-controls">
            <span v-if="search.searchingRemaining" class="search-progress">
              <IconLoader2 class="is-spinning" :size="15" aria-hidden="true" />
              <span>جاري البحث في بقية الكتب...</span>
            </span>

            <button
              v-else-if="activeBook && search.scope === 'book'"
              type="button"
              class="btn btn-soft btn-sm"
              @click="search.searchAllBooks()"
            >
              البحث في جميع الكتب
            </button>

            <button
              v-else-if="activeBook && search.scope === 'all'"
              type="button"
              class="btn btn-soft btn-sm"
              @click="search.searchCurrentBook()"
            >
              في {{ activeBook.name }} فقط
            </button>
          </div>
        </div>

        <HadithCard
          v-for="item in search.items"
          :key="`${item.bookSlug}:${item.chapterId}:${item.number}`"
          class="mb-3 hadith-card-lazy"
          :number="item.number"
          :text="item.text"
          :book-name="item.bookName"
          :chapter-name="item.chapterName"
          :chapter-to="{ name: 'hadith-chapter', params: { book: item.bookSlug, chapter: item.chapterId } }"
          :grade="item.grade"
          :favorite="isFavorite(hadithKey(item.bookSlug, item.chapterId, item.number))"
          @toggle-favorite="toggleFavorite(hadithKey(item.bookSlug, item.chapterId, item.number))"
        />

        <div v-if="search.hasMore" class="d-flex justify-content-center mt-2">
          <button type="button" class="btn btn-soft" :disabled="search.loadingMore" @click="search.showMore()">
            {{ search.loadingMore ? 'جاري التحميل...' : 'عرض المزيد' }}
          </button>
        </div>
      </template>

      <div v-else class="card p-3">
        <StatePanel
          :icon="IconSearch"
          title="لا توجد نتائج"
          :message="
            search.failedCount > 0 && !online
              ? 'لم يتم العثور على نتائج في الكتب المحفوظة محلياً. اتصل بالإنترنت للبحث في بقية الكتب.'
              : activeBook && search.scope === 'book'
                ? `لم يتم العثور على نتائج في ${activeBook.name}.`
                : 'جرّب كلمة أخرى أو رقم حديث آخر.'
          "
        >
          <button
            v-if="activeBook && search.scope === 'book'"
            type="button"
            class="btn btn-soft"
            @click="search.searchAllBooks()"
          >
            البحث في جميع الكتب
          </button>
        </StatePanel>
      </div>
    </template>

    <template v-else>
      <nav ref="nav" class="tab-pills mb-3" aria-label="كتب الحديث">
        <RouterLink
          v-for="tab in tabs"
          :key="tab.id"
          :to="{ name: 'hadith', params: { tab: tab.id } }"
          replace
          class="tab-pill"
          :class="{ active: activeTab === tab.id }"
          :aria-current="activeTab === tab.id ? 'page' : undefined"
        >
          <component :is="tab.icon" :size="18" aria-hidden="true" />
          <span>{{ tab.title }}</span>
          <span v-if="tab.id === 'favorites' && favoriteKeys.length" class="fav-count">
            {{ toArabicNumerals(favoriteKeys.length) }}
          </span>
        </RouterLink>
      </nav>

      <ul v-if="activeBook" class="list-group">
        <li
          v-for="(chapter, index) in activeBook.chapters"
          :key="chapter.id"
          class="list-group-item list-group-item-action"
        >
          <RouterLink
            :to="{ name: 'hadith-chapter', params: { book: activeBook.slug, chapter: chapter.id } }"
            class="stretched-link text-decoration-none text-reset d-flex align-items-center gap-3 min-w-0"
          >
            <span class="list-index">{{ toArabicNumerals(index + 1) }}</span>
            <span class="fw-medium text-truncate min-w-0 flex-grow-1">{{ chapter.name }}</span>
            <small class="chapter-meta text-body-secondary">{{ formatHadithCount(chapter.count) }}</small>
          </RouterLink>
        </li>
      </ul>

      <template v-else>
        <div v-if="favoritesPending" class="status-state">
          <LoadingState message="جاري تحميل الأحاديث المحفوظة..." />
        </div>

        <div v-else-if="favoritesError" class="status-state">
          <OfflineState v-if="!online" :retry="loadFavorites" />
          <ErrorState v-else message="حدث خطأ أثناء تحميل الأحاديث المحفوظة." :retry="loadFavorites" />
        </div>

        <div v-else-if="!favoriteItems.length" class="card p-3">
          <StatePanel
            :icon="IconHeart"
            title="لا توجد أحاديث محفوظة"
            message="اضغط على أيقونة القلب لحفظ الأحاديث التي ترغب في الرجوع إليها لاحقاً."
          />
        </div>

        <template v-else>
          <HadithCard
            v-for="item in favoriteItems"
            :key="item.key"
            class="mb-3 hadith-card-lazy"
            :number="item.number"
            :text="item.text"
            :book-name="item.bookName"
            :chapter-name="item.chapterName"
            :chapter-to="{ name: 'hadith-chapter', params: { book: item.bookSlug, chapter: item.chapterId } }"
            :grade="item.grade"
            :favorite="isFavorite(item.key)"
            @toggle-favorite="toggleFavorite(item.key)"
          />
        </template>
      </template>
    </template>
  </Page>
</template>

<style lang="scss" scoped>
.fav-count {
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.8;
}

.chapter-meta {
  flex-shrink: 0;
  margin-inline-start: auto;
  white-space: nowrap;
}

.search-results-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
  margin-bottom: 0.75rem;
}

.search-results-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.search-progress {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  color: var(--bs-secondary-color);
  font-size: 0.8125rem;
}

.status-state {
  display: grid;
  place-items: center;
  min-height: 16rem;
}

.hadith-card-lazy {
  content-visibility: auto;
  contain-intrinsic-size: auto 260px;
}

/* Lift open menus out of content-visibility's paint containment. */
.hadith-card-lazy:has(.dropdown-menu.show) {
  content-visibility: visible;
}
</style>
