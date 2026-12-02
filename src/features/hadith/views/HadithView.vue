<script setup>
import { computed, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { refDebounced, useOnline } from '@vueuse/core'
import { IconBook, IconHeart, IconLoader2, IconSearch, IconX } from '@tabler/icons-vue'

import Page from '@/layout/Page.vue'
import Heading from '@/shared/ui/Heading.vue'
import LoadingState from '@/shared/ui/LoadingState.vue'
import ErrorState from '@/shared/ui/ErrorState.vue'
import OfflineState from '@/shared/ui/OfflineState.vue'
import StatePanel from '@/shared/ui/StatePanel.vue'
import HadithCard from '@/features/hadith/components/HadithCard.vue'

import books from '@/features/hadith/data/books.js'
import { fetchBook, fetchFavoriteHadiths } from '@/features/hadith/api'
import {
  formatHadithCount,
  getChapter,
  getHadithGrade,
  hadithKey,
  indexBookHadiths,
  isHadithSearchQuery,
  searchHadiths,
} from '@/features/hadith/lib/hadith'
import { useFavorites } from '@/shared/composables/useFavorites'
import { useReconnectExecute } from '@/shared/composables/useReconnectExecute'
import { toArabicNumerals } from '@/shared/utils/arabic'
import { STORAGE_KEYS } from '@/shared/constants/storageKeys'

const PAGE_SIZE = 30
const bookIndexCache = new Map()

const route = useRoute()
const online = useOnline()
const nav = useTemplateRef('nav')
const searchInput = useTemplateRef('searchInput')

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
const isSearchingHadiths = computed(() => isHadithSearchQuery(debouncedQuery.value))

const loadedBookSlugs = shallowRef([...bookIndexCache.keys()])
const searchPending = ref(false)
const searchFailedCount = ref(0)
const shownCount = ref(PAGE_SIZE)

let searchRequestId = 0

async function loadAllBooksForSearch() {
  const missing = books.filter((book) => !bookIndexCache.has(book.slug))
  if (!missing.length) {
    loadedBookSlugs.value = books.map((book) => book.slug)
    searchFailedCount.value = 0
    searchPending.value = false
    return
  }

  const requestId = ++searchRequestId
  searchPending.value = true
  searchFailedCount.value = 0

  let failed = 0

  await Promise.all(
    missing.map(async (book) => {
      try {
        const data = await fetchBook(book.slug)
        const indexed = indexBookHadiths(data?.hadiths ?? []).map((item) => ({
          ...item,
          bookSlug: book.slug,
          bookName: book.name,
        }))
        bookIndexCache.set(book.slug, indexed)
        if (requestId === searchRequestId) {
          loadedBookSlugs.value = [...bookIndexCache.keys()]
        }
      } catch {
        failed++
      }
    }),
  )

  if (requestId === searchRequestId) {
    searchFailedCount.value = failed
    searchPending.value = false
  }
}

watch(
  isSearchingHadiths,
  (searching) => {
    shownCount.value = PAGE_SIZE
    if (!searching) {
      searchPending.value = false
      searchFailedCount.value = 0
      return
    }
    loadAllBooksForSearch()
  },
  { immediate: true },
)

watch(debouncedQuery, () => {
  shownCount.value = PAGE_SIZE
})

const searchMatches = computed(() => {
  if (!isSearchingHadiths.value) return []
  const loaded = new Set(loadedBookSlugs.value)
  const results = []
  for (const book of books) {
    if (!loaded.has(book.slug)) continue
    const indexed = bookIndexCache.get(book.slug)
    if (indexed) results.push(...searchHadiths(indexed, debouncedQuery.value))
  }
  return results
})

const visibleMatches = computed(() => searchMatches.value.slice(0, shownCount.value))
const hasMoreMatches = computed(() => searchMatches.value.length > shownCount.value)
const searchHardFailed = computed(
  () => !searchPending.value && searchFailedCount.value === books.length && loadedBookSlugs.value.length === 0,
)

function chapterNameOf(bookSlug, chapterId) {
  return getChapter(bookSlug, chapterId)?.name ?? ''
}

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
  if (isSearchingHadiths.value && searchFailedCount.value > 0) loadAllBooksForSearch()
})

function clearSearch() {
  hadithQuery.value = ''
  searchInput.value?.focus()
}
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

    <div class="search-field mb-3">
      <IconSearch class="search-field__icon" size="1.15rem" aria-hidden="true" />
      <input
        ref="searchInput"
        v-model="hadithQuery"
        type="search"
        class="form-control search-field__input"
        :class="{ 'has-clear': hadithQuery }"
        placeholder="ابحث في جميع الأحاديث أو برقم الحديث"
        aria-label="ابحث في جميع الأحاديث"
      />
      <button v-if="hadithQuery" type="button" class="search-field__clear" aria-label="مسح البحث" @click="clearSearch">
        <IconX size="1rem" aria-hidden="true" />
      </button>
    </div>

    <template v-if="isSearchingHadiths">
      <div v-if="searchPending && !visibleMatches.length" class="status-state">
        <LoadingState message="جاري تجهيز الأحاديث للبحث..." />
      </div>

      <div v-else-if="searchHardFailed" class="status-state">
        <OfflineState v-if="!online" :retry="loadAllBooksForSearch" />
        <ErrorState v-else message="حدث خطأ أثناء تحميل الأحاديث للبحث." :retry="loadAllBooksForSearch" />
      </div>

      <template v-else-if="visibleMatches.length">
        <div class="search-results-head">
          <h2 class="list-title mb-0">{{ formatHadithCount(searchMatches.length) }}</h2>
          <span v-if="searchPending" class="search-progress">
            <IconLoader2 class="is-spinning" :size="15" aria-hidden="true" />
            <span>جاري البحث في بقية الكتب...</span>
          </span>
        </div>

        <HadithCard
          v-for="item in visibleMatches"
          :key="`${item.bookSlug}:${item.chapter}:${item.number}`"
          class="mb-3 hadith-card-lazy"
          :number="item.number"
          :text="item.text"
          :book-name="item.bookName"
          :chapter-name="chapterNameOf(item.bookSlug, item.chapter)"
          :chapter-to="{ name: 'hadith-chapter', params: { book: item.bookSlug, chapter: item.chapter } }"
          :grade="getHadithGrade(item.bookSlug, item.number)"
          :favorite="isFavorite(hadithKey(item.bookSlug, item.chapter, item.number))"
          @toggle-favorite="toggleFavorite(hadithKey(item.bookSlug, item.chapter, item.number))"
        />

        <div v-if="hasMoreMatches" class="d-flex justify-content-center mt-2">
          <button type="button" class="btn btn-soft" @click="shownCount += PAGE_SIZE">عرض المزيد</button>
        </div>
      </template>

      <div v-else class="card p-3">
        <StatePanel
          :icon="IconSearch"
          title="لا توجد نتائج"
          :message="
            searchFailedCount > 0 && !online
              ? 'لم يتم العثور على نتائج في الكتب المحفوظة محلياً. اتصل بالإنترنت للبحث في بقية الكتب.'
              : 'جرّب كلمة أخرى أو رقم حديث آخر.'
          "
        />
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
            <div class="min-w-0 flex-grow-1">
              <div class="fw-medium text-truncate">{{ chapter.name }}</div>
              <div class="text-secondary small">{{ formatHadithCount(chapter.count) }}</div>
            </div>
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
            :grade="getHadithGrade(item.bookSlug, item.number)"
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

.search-results-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.search-progress {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  color: var(--bs-secondary-color);
  font-size: 0.8125rem;
}

.search-field__input {
  &::-webkit-search-cancel-button {
    -webkit-appearance: none;
    appearance: none;
  }

  &.has-clear {
    padding-inline-end: 2.75rem;
  }
}

.search-field__clear {
  position: absolute;
  top: 50%;
  inset-inline-end: 0.25rem;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--bs-secondary-color);
  transform: translateY(-50%);

  &::before {
    content: '';
    position: absolute;
    width: 1.375rem;
    height: 1.375rem;
    border-radius: 50%;
    background: color-mix(in srgb, var(--bs-body-color) 12%, transparent);
  }

  svg {
    position: relative;
  }

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      color: var(--bs-body-color);
    }
  }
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
