import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const offlineStore = new Map()

vi.mock('@/shared/offline/useOfflineData', () => ({
  useOfflineData: () => ({
    get: async (key) => offlineStore.get(key) ?? null,
    save: async (key, value) => offlineStore.set(key, value),
  }),
}))

const { fetchBook, fetchChapter, fetchFavoriteHadiths } = await import('./api')

describe('hadith api', () => {
  beforeEach(() => {
    offlineStore.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          hadiths: [
            { idInBook: 1, arabic: 'إنما\u200f الأعمال\nبالنيات' },
            { idInBook: 2, arabic: 'حديث ثان' },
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
    expect(fetch).not.toHaveBeenCalled()
  })

  it('fetches and normalizes a known chapter', async () => {
    const data = await fetchChapter('bukhari', 1)
    expect(data).toEqual({
      hadiths: [
        { number: 1, text: 'إنما الأعمال بالنيات' },
        { number: 2, text: 'حديث ثان' },
      ],
    })
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/the_9_books\/bukhari\/1\.json$/))
  })

  it('uses custom file names for special chapters like introduction, all, and 35b', async () => {
    await fetchChapter('riyad_assalihin', 0)
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/other_books\/riyad_assalihin\/introduction\.json$/))

    await fetchChapter('nawawi40', 0)
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/forties\/nawawi40\/all\.json$/))

    await fetchChapter('nasai', 52)
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/the_9_books\/nasai\/35b\.json$/))
  })

  it('fetches each chapter once when resolving favorite hadiths', async () => {
    const favorites = await fetchFavoriteHadiths(['bukhari:1:2', 'invalid', 'bukhari:1:1'])
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(favorites.map((item) => item.key)).toEqual(['bukhari:1:2', 'bukhari:1:1'])
    expect(favorites[0]).toMatchObject({
      bookSlug: 'bukhari',
      bookName: 'صحيح البخاري',
      chapterId: 1,
      number: 2,
      text: 'حديث ثان',
    })
  })

  it('fetches and filters a full book for search', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        hadiths: [
          { chapterId: 0, idInBook: 1, arabic: 'مقدمة' },
          { chapterId: 1, idInBook: 2, arabic: 'إنما\u200f الأعمال بالنيات' },
        ],
      }),
    })

    await expect(fetchBook('unknown')).resolves.toBe(null)
    const data = await fetchBook('muslim')
    expect(data).toEqual({
      hadiths: [{ chapter: 1, number: 2, text: 'إنما الأعمال بالنيات' }],
    })
    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/\/the_9_books\/muslim\.json$/))
  })

  it('serves a chapter offline from a cached full book without fetching', async () => {
    offlineStore.set('book-bukhari', {
      hadiths: [
        { chapter: 1, number: 1, text: 'حديث ١' },
        { chapter: 2, number: 8, text: 'حديث ٨' },
      ],
    })

    const data = await fetchChapter('bukhari', 2)
    expect(data).toEqual({ hadiths: [{ number: 8, text: 'حديث ٨' }] })
    expect(fetch).not.toHaveBeenCalled()
  })
})
