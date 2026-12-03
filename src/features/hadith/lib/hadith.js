import books from '@/features/hadith/data/books.js'
import { countLabel } from '@/shared/utils/countLabel'

export { isHadithSearchQuery, parseNumericQuery, searchIndexRows } from './searchIndex'

export const UNKNOWN_GRADE_LABEL = 'غير محدد'

export const getBook = (slug) => books.find((book) => book.slug === slug) ?? null

export const getChapter = (bookSlug, chapterId) => {
  const id = Number(chapterId)
  if (!Number.isInteger(id)) return null
  return getBook(bookSlug)?.chapters.find((chapter) => chapter.id === id) ?? null
}

export function formatGradeLabel(grade) {
  if (!grade?.label) return UNKNOWN_GRADE_LABEL
  return grade.grader ? `${grade.label} · ${grade.grader}` : grade.label
}

export const hadithKey = (bookSlug, chapterId, number) => `${bookSlug}:${chapterId}:${number}`

export function parseHadithKey(key) {
  const [book, chapterRaw, numberRaw] = String(key ?? '').split(':')
  const chapter = Number(chapterRaw)
  const number = Number(numberRaw)
  if (!getChapter(book, chapter) || !Number.isFinite(number) || number <= 0) return null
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
