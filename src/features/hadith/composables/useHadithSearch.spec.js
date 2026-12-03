import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { flushPromises } from '@vue/test-utils'

const fetchBookSearchIndex = vi.fn()
const fetchHadithsByRefs = vi.fn()

vi.mock('@/features/hadith/api', () => ({
  fetchBookSearchIndex,
  fetchHadithsByRefs,
}))

const { useHadithSearch } = await import('./useHadithSearch')

describe('useHadithSearch', () => {
  beforeEach(() => {
    fetchBookSearchIndex.mockReset()
    fetchHadithsByRefs.mockReset()
    fetchBookSearchIndex.mockImplementation(async (slug) => {
      if (slug === 'bukhari') return [[1, 1, 'انما الاعمال بالنيات']]
      if (slug === 'muslim') return [[1, 10, 'انما الاعمال بالنيات في مسلم']]
      return []
    })
    fetchHadithsByRefs.mockImplementation(async (refs) =>
      refs.map((r) => ({
        bookSlug: r.bookSlug,
        bookName: r.bookSlug,
        chapterId: r.chapter,
        chapterName: `باب ${r.chapter}`,
        number: r.number,
        text: `نص ${r.bookSlug}:${r.number}`,
        grade: { label: 'صحيح', level: 'sahih' },
      })),
    )
  })

  it('searches only the active book by default and expands to all books on opt-in', async () => {
    const query = ref('الاعمال')
    const activeBook = ref('bukhari')

    const scope = effectScope()
    const state = scope.run(() => useHadithSearch(query, activeBook))
    await flushPromises()

    expect(state.scope.value).toBe('book')
    expect(fetchBookSearchIndex).toHaveBeenCalledTimes(1)
    expect(fetchBookSearchIndex).toHaveBeenCalledWith('bukhari')
    expect(state.total.value).toBe(1)
    expect(state.items.value.map((i) => i.bookSlug)).toEqual(['bukhari'])

    state.searchAllBooks()
    await nextTick()
    await flushPromises()

    expect(state.scope.value).toBe('all')
    expect(fetchBookSearchIndex).toHaveBeenCalledWith('muslim')
    expect(state.total.value).toBe(2)
    expect(state.items.value.map((i) => i.bookSlug)).toEqual(['bukhari', 'muslim'])

    // Clearing the query resets scope back to current book.
    query.value = ''
    await nextTick()
    await flushPromises()
    expect(state.scope.value).toBe('book')
    expect(state.items.value).toEqual([])

    scope.stop()
  })
})
