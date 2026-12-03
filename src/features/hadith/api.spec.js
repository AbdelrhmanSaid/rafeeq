import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const offlineStore = new Map()

vi.mock('@/shared/offline/useOfflineData', () => ({
  useOfflineData: () => ({
    get: async (key) => offlineStore.get(key) ?? null,
    save: async (key, value) => offlineStore.set(key, value),
  }),
}))

const { fetchBookSearchIndex, fetchChapter, fetchFavoriteHadiths, fetchHadithsByRefs } = await import('./api')

describe('hadith api', () => {
  beforeEach(() => {
    offlineStore.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          hadiths: [
            { number: 1, text: 'إنما الأعمال بالنيات', grade: { label: 'صحيح', level: 'sahih' } },
            { number: 2, text: 'حديث ثان', grade: { label: 'حسن', level: 'hasan', grader: 'الألباني' } },
          ],
        }),
      })),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('resolves unknown books or chapters to null without a request', async () => {
    await expect(fetchChapter('nope', 1)).resolves.toBe(null)
    await expect(fetchChapter('bukhari', 999)).resolves.toBe(null)
    await expect(fetchChapter('ahmed', 1)).resolves.toBe(null)
    await expect(fetchChapter('riyad_assalihin', 0)).resolves.toBe(null)
    await expect(fetchBookSearchIndex('unknown')).resolves.toBe(null)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('fetches hosted chapter JSON with embedded grades', async () => {
    const data = await fetchChapter('bukhari', 1)
    expect(data).toEqual({
      hadiths: [
        { number: 1, text: 'إنما الأعمال بالنيات', grade: { label: 'صحيح', level: 'sahih' } },
        { number: 2, text: 'حديث ثان', grade: { label: 'حسن', level: 'hasan', grader: 'الألباني' } },
      ],
    })
    expect(fetch).toHaveBeenCalledWith('/data/hadith/bukhari/1.json')
  })

  it('fetches hosted per-book search indexes on demand and caches them', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [[1, 1, 'انما الاعمال بالنيات']],
    })

    const rows = await fetchBookSearchIndex('nawawi')
    expect(rows).toEqual([[1, 1, 'انما الاعمال بالنيات']])
    expect(fetch).toHaveBeenCalledWith('/data/hadith/nawawi/search.json')

    const cached = await fetchBookSearchIndex('nawawi')
    expect(cached).toEqual(rows)
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('fetches each chapter once when resolving refs or favorite hadiths', async () => {
    const favorites = await fetchFavoriteHadiths(['bukhari:1:2', 'invalid', 'bukhari:1:1'])
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(favorites.map((item) => item.key)).toEqual(['bukhari:1:2', 'bukhari:1:1'])
    expect(favorites[0]).toMatchObject({
      bookSlug: 'bukhari',
      bookName: 'صحيح البخاري',
      chapterId: 1,
      number: 2,
      text: 'حديث ثان',
      grade: { label: 'حسن', level: 'hasan', grader: 'الألباني' },
    })

    const refs = await fetchHadithsByRefs([{ bookSlug: 'bukhari', chapter: 1, number: 1 }])
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(refs[0]).toMatchObject({ number: 1, text: 'إنما الأعمال بالنيات' })
  })
})
