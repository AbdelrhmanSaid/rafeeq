import { useOfflineData } from '@/shared/offline/useOfflineData'
import { cachedFetch } from '@/shared/offline/cachedFetch'
import { API } from '@/shared/constants/api'
import { cleanHadithText, getBook, getChapter, parseHadithKey } from '@/features/hadith/lib/hadith'

const hadithOffline = () => useOfflineData('hadith')

export async function fetchChapter(bookSlug, chapterId) {
  const book = getBook(bookSlug)
  const chapter = getChapter(bookSlug, chapterId)
  if (!book || !chapter) return null

  const offline = hadithOffline()
  const cachedChapter = await offline.get(`${book.slug}-${chapter.id}`)
  if (cachedChapter) return cachedChapter

  // Reuse the cached full book when available so every chapter works offline after search.
  const cachedBook = await offline.get(`book-${book.slug}`)
  if (cachedBook?.hadiths) {
    return {
      hadiths: cachedBook.hadiths
        .filter((item) => item.chapter === chapter.id)
        .map(({ number, text }) => ({ number, text })),
    }
  }

  return cachedFetch(offline, `${book.slug}-${chapter.id}`, async () => {
    const file = chapter.file ?? chapter.id
    const response = await fetch(`${API.hadithData}/${book.path}/${file}.json`)
    if (!response.ok) throw new Error('Failed to fetch hadith chapter')
    const data = await response.json()
    const hadiths = (data.hadiths ?? []).map((item) => ({
      number: item.idInBook,
      text: cleanHadithText(item.arabic),
    }))
    return { hadiths }
  })
}

export function fetchBook(bookSlug) {
  const book = getBook(bookSlug)
  if (!book) return Promise.resolve(null)

  const chapterIdByRaw = new Map(book.chapters.map((chapter) => [chapter.rawId ?? chapter.id, chapter.id]))

  return cachedFetch(hadithOffline(), `book-${book.slug}`, async () => {
    const response = await fetch(`${API.hadithBooksData}/${book.path}.json`)
    if (!response.ok) throw new Error('Failed to fetch hadith book')
    const data = await response.json()
    const hadiths = (data.hadiths ?? [])
      .filter((item) => chapterIdByRaw.has(item.chapterId))
      .map((item) => ({
        chapter: chapterIdByRaw.get(item.chapterId),
        number: item.idInBook,
        text: cleanHadithText(item.arabic),
      }))
    return { hadiths }
  })
}

export async function fetchFavoriteHadiths(keys) {
  const parsed = keys.map((key) => ({ key, parsed: parseHadithKey(key) })).filter((entry) => entry.parsed)
  if (!parsed.length) return []

  const chapterPairs = new Map()
  for (const { parsed: p } of parsed) {
    chapterPairs.set(`${p.book}:${p.chapter}`, [p.book, p.chapter])
  }

  const chapterMap = new Map()
  await Promise.all(
    [...chapterPairs.entries()].map(async ([pairKey, [book, chapter]]) => {
      const data = await fetchChapter(book, chapter)
      if (data) chapterMap.set(pairKey, data.hadiths)
    }),
  )

  return parsed
    .map(({ key, parsed: p }) => {
      const hadiths = chapterMap.get(`${p.book}:${p.chapter}`)
      const item = hadiths?.find((h) => h.number === p.number)
      if (!item) return null
      const book = getBook(p.book)
      const chapter = getChapter(p.book, p.chapter)
      return {
        key,
        bookSlug: book.slug,
        bookName: book.name,
        chapterId: chapter.id,
        chapterName: chapter.name,
        number: item.number,
        text: item.text,
      }
    })
    .filter(Boolean)
}
