import { computed, onScopeDispose, ref, shallowRef, toValue, watch } from 'vue'
import { HADITH_BOOK_SLUGS } from '@/features/hadith/data/bookSlugs'
import { fetchBookSearchIndex, fetchHadithsByRefs } from '@/features/hadith/api'
import { isHadithSearchQuery, searchIndexRows } from '@/features/hadith/lib/searchIndex'

const PAGE_SIZE = 30

export function useHadithSearch(querySource, activeBookSlugSource) {
  const scope = ref('book')
  const matches = shallowRef([])
  const visibleItems = shallowRef([])
  const shownCount = ref(PAGE_SIZE)
  const pending = ref(false)
  const hydrating = ref(false)
  const failedCount = ref(0)

  const query = computed(() => String(toValue(querySource) ?? ''))
  const activeBookSlug = computed(() => toValue(activeBookSlugSource) ?? null)
  const isSearching = computed(() => isHadithSearchQuery(query.value))

  const effectiveScope = computed(() => (activeBookSlug.value && scope.value === 'book' ? 'book' : 'all'))
  const targetSlugs = computed(() =>
    effectiveScope.value === 'book' && activeBookSlug.value ? [activeBookSlug.value] : HADITH_BOOK_SLUGS,
  )

  let worker = null
  let searchRequestId = 0
  let hydrateRequestId = 0

  function ensureWorker() {
    if (worker || typeof Worker === 'undefined') return worker
    worker = new Worker(new URL('../lib/search.worker.js', import.meta.url), { type: 'module' })
    worker.addEventListener('message', handleWorkerMessage)
    worker.addEventListener('error', () => {
      const requestId = searchRequestId
      worker?.terminate()
      worker = null
      if (isSearching.value && requestId === searchRequestId) {
        runInThread(requestId, query.value, targetSlugs.value)
      }
    })
    return worker
  }

  async function hydrateSlice(refs, requestId) {
    const slice = refs.slice(0, shownCount.value)
    if (!slice.length) {
      visibleItems.value = []
      hydrating.value = false
      return
    }

    const token = ++hydrateRequestId
    hydrating.value = true
    try {
      const items = await fetchHadithsByRefs(slice)
      if (token === hydrateRequestId && requestId === searchRequestId) {
        visibleItems.value = items
      }
    } catch {
      if (token === hydrateRequestId && requestId === searchRequestId) {
        failedCount.value = Math.max(failedCount.value, 1)
      }
    } finally {
      if (token === hydrateRequestId) hydrating.value = false
    }
  }

  function handleWorkerMessage(event) {
    const { id, matches: nextMatches, failedSlugs, done } = event.data ?? {}
    if (id !== searchRequestId) return

    matches.value = nextMatches ?? []
    failedCount.value = failedSlugs?.length ?? 0
    if (done) pending.value = false
    hydrateSlice(matches.value, id)
  }

  async function runInThread(requestId, searchQuery, slugs) {
    const matchesBySlug = new Map()
    let failed = 0

    await Promise.all(
      slugs.map(async (slug) => {
        try {
          const rows = await fetchBookSearchIndex(slug)
          if (requestId !== searchRequestId) return
          const hits = searchIndexRows(rows ?? [], searchQuery).map(({ chapter, number }) => ({
            bookSlug: slug,
            chapter,
            number,
          }))
          matchesBySlug.set(slug, hits)
        } catch {
          failed++
        }
      }),
    )

    if (requestId !== searchRequestId) return

    const ordered = []
    for (const slug of slugs) {
      const list = matchesBySlug.get(slug)
      if (list) ordered.push(...list)
    }

    matches.value = ordered
    failedCount.value = failed
    pending.value = false
    await hydrateSlice(ordered, requestId)
  }

  function execute() {
    if (!isSearching.value) {
      searchRequestId++
      hydrateRequestId++
      matches.value = []
      visibleItems.value = []
      failedCount.value = 0
      pending.value = false
      hydrating.value = false
      return
    }

    const requestId = ++searchRequestId
    const slugs = targetSlugs.value
    const currentQuery = query.value

    shownCount.value = PAGE_SIZE
    matches.value = []
    visibleItems.value = []
    failedCount.value = 0
    pending.value = true

    const searchWorker = ensureWorker()
    if (searchWorker) {
      searchWorker.postMessage({ id: requestId, query: currentQuery, slugs })
    } else {
      runInThread(requestId, currentQuery, slugs)
    }
  }

  function searchAllBooks() {
    scope.value = 'all'
  }

  function searchCurrentBook() {
    scope.value = 'book'
  }

  function showMore() {
    shownCount.value += PAGE_SIZE
    hydrateSlice(matches.value, searchRequestId)
  }

  watch(isSearching, (searching) => {
    if (!searching) scope.value = 'book'
  })

  watch([query, targetSlugs], execute, { immediate: true })

  onScopeDispose(() => {
    worker?.terminate()
    worker = null
  })

  const total = computed(() => matches.value.length)
  const hasMore = computed(() => matches.value.length > shownCount.value)
  const hardFailed = computed(
    () =>
      !pending.value &&
      !hydrating.value &&
      failedCount.value >= targetSlugs.value.length &&
      visibleItems.value.length === 0,
  )

  return {
    scope: effectiveScope,
    isSearching,
    items: visibleItems,
    total,
    hasMore,
    pending: computed(() => pending.value || (hydrating.value && visibleItems.value.length === 0)),
    loadingMore: computed(() => hydrating.value && visibleItems.value.length > 0),
    searchingRemaining: computed(() => pending.value && visibleItems.value.length > 0),
    failedCount,
    hardFailed,
    searchAllBooks,
    searchCurrentBook,
    showMore,
    retry: execute,
  }
}
