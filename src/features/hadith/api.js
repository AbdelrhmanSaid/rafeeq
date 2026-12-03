import { useOfflineData } from '@/shared/offline/useOfflineData'
import { cachedFetch } from '@/shared/offline/cachedFetch'
import { getBook, getChapter, parseHadithKey } from '@/features/hadith/lib/hadith'

export const HADITH_DATA_BASE = '/data/hadith'

const hadithOffline = () => useOfflineData('hadith')

export function chapterUrl(bookSlug, chapterId) {
  return `${HADITH_DATA_BASE}/${bookSlug}/${chapterId}.json`
}

export function bookSearchUrl(bookSlug) {
  return `${HADITH_DATA_BASE}/${bookSlug}/search.json`
}

export async function fetchChapter(bookSlug, chapterId) {
  const book = getBook(bookSlug)
  const chapter = getChapter(bookSlug, chapterId)
  if (!book || !chapter) return null

  return cachedFetch(hadithOffline(), `${book.slug}-${chapter.id}`, async () => {
    const response = await fetch(chapterUrl(book.slug, chapter.id))
    if (!response.ok) throw new Error('Failed to fetch hadith chapter')
    const data = await response.json()
    return {
      hadiths: (data.hadiths ?? []).map((item) => ({
        number: item.number,
        text: item.text,
        grade: item.grade ?? null,
      })),
    }
  })
}

export function fetchBookSearchIndex(bookSlug) {
  const book = getBook(bookSlug)
  if (!book) return Promise.resolve(null)

  return cachedFetch(hadithOffline(), `search-${book.slug}`, async () => {
    const response = await fetch(bookSearchUrl(book.slug))
    if (!response.ok) throw new Error('Failed to fetch hadith search index')
    return response.json()
  })
}

export async function fetchHadithsByRefs(refs) {
  if (!refs.length) return []

  const chapterPairs = new Map()
  for (const ref of refs) {
    chapterPairs.set(`${ref.bookSlug}:${ref.chapter}`, [ref.bookSlug, ref.chapter])
  }

  const chapterMap = new Map()
  await Promise.all(
    [...chapterPairs.entries()].map(async ([pairKey, [bookSlug, chapterId]]) => {
      const data = await fetchChapter(bookSlug, chapterId)
      if (!data) return
      const byNumber = new Map()
      for (const item of data.hadiths) byNumber.set(item.number, item)
      chapterMap.set(pairKey, byNumber)
    }),
  )

  return refs
    .map((ref) => {
      const item = chapterMap.get(`${ref.bookSlug}:${ref.chapter}`)?.get(ref.number)
      if (!item) return null
      const book = getBook(ref.bookSlug)
      const chapter = getChapter(ref.bookSlug, ref.chapter)
      if (!book || !chapter) return null
      return {
        bookSlug: book.slug,
        bookName: book.name,
        chapterId: chapter.id,
        chapterName: chapter.name,
        number: item.number,
        text: item.text,
        grade: item.grade ?? null,
      }
    })
    .filter(Boolean)
}

export async function fetchFavoriteHadiths(keys) {
  const parsed = keys.map((key) => ({ key, parsed: parseHadithKey(key) })).filter((entry) => entry.parsed)
  if (!parsed.length) return []

  const items = await fetchHadithsByRefs(
    parsed.map(({ parsed: p }) => ({ bookSlug: p.book, chapter: p.chapter, number: p.number })),
  )
  const itemByKey = new Map(items.map((item) => [`${item.bookSlug}:${item.chapterId}:${item.number}`, item]))

  return parsed
    .map(({ key }) => {
      const item = itemByKey.get(key)
      return item ? { key, ...item } : null
    })
    .filter(Boolean)
}
