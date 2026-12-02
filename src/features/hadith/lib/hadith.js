import books from '@/features/hadith/data/books.js'
import { BOOK_GRADES, GRADE_META } from '@/features/hadith/data/grades.js'
import { normalize } from '@/shared/utils/arabic'
import { countLabel } from '@/shared/utils/countLabel'

export const getBook = (slug) => books.find((book) => book.slug === slug) ?? null

export const getChapter = (bookSlug, chapterId) => {
  const id = Number(chapterId)
  if (!Number.isInteger(id)) return null
  return getBook(bookSlug)?.chapters.find((chapter) => chapter.id === id) ?? null
}

export function getHadithGrade(bookSlug, number) {
  const book = getBook(bookSlug)
  if (!book) return null
  if (book.defaultGrade) return GRADE_META[book.defaultGrade] ?? null
  const num = Number(number)
  if (!Number.isInteger(num) || num < 1) return null
  const code = BOOK_GRADES[book.slug]?.[num - 1]
  return code && code !== '-' ? (GRADE_META[code] ?? null) : null
}

export const hadithKey = (bookSlug, chapterId, number) => `${bookSlug}:${chapterId}:${number}`

export function parseHadithKey(key) {
  const [book, chapterRaw, numberRaw] = String(key ?? '').split(':')
  const chapter = Number(chapterRaw)
  const number = Number(numberRaw)
  if (!getChapter(book, chapter) || !Number.isInteger(number) || number < 1) return null
  return { book, chapter, number }
}

export const cleanHadithText = (text) =>
  String(text ?? '')
    .replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n+\s*/g, ' ')
    .trim()

export const formatHadithCount = (count) =>
  countLabel(count, {
    one: 'حديث واحد',
    two: 'حديثان',
    few: 'أحاديث',
    many: 'حديثاً',
    other: 'حديث',
  })

export function isHadithSearchQuery(query) {
  const normalized = normalize(query)
  return /^\d+$/.test(normalized) || normalized.length >= 2
}

export function indexBookHadiths(hadiths) {
  return hadiths.map((item) => ({
    ...item,
    normalized: normalize(item.text),
  }))
}

export function searchHadiths(indexedHadiths, query) {
  const normalized = normalize(query)
  if (!normalized) return []

  if (/^\d+$/.test(normalized)) {
    const target = Number(normalized)
    return indexedHadiths.filter((item) => item.number === target)
  }

  const tokens = normalized.split(' ').filter(Boolean)
  if (!tokens.length) return []

  return indexedHadiths.filter((item) => tokens.every((token) => item.normalized.includes(token)))
}
