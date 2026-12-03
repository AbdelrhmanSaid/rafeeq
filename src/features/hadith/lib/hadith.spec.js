import { describe, expect, it } from 'vitest'
import {
  cleanHadithText,
  formatGradeLabel,
  formatHadithCount,
  getBook,
  getChapter,
  hadithKey,
  isHadithSearchQuery,
  parseHadithKey,
  searchIndexRows,
} from './hadith'
import { HADITH_BOOK_SLUGS } from '@/features/hadith/data/bookSlugs'

describe('hadith helpers', () => {
  it('resolves all 7 hosted books and excludes dropped ones', () => {
    expect(HADITH_BOOK_SLUGS).toEqual(['bukhari', 'muslim', 'nawawi', 'tirmidhi', 'abudawud', 'nasai', 'ibnmajah'])
    expect(getBook('bukhari')?.name).toBe('صحيح البخاري')
    expect(getBook('muslim')?.name).toBe('صحيح مسلم')
    expect(getBook('nawawi')?.name).toBe('الأربعون النووية')
    expect(getBook('tirmidhi')?.name).toBe('جامع الترمذي')
    expect(getBook('abudawud')?.name).toBe('سنن أبي داود')
    expect(getBook('nasai')?.name).toBe('سنن النسائي')
    expect(getBook('ibnmajah')?.name).toBe('سنن ابن ماجه')
    expect(getBook('ahmed')).toBe(null)
    expect(getBook('riyad_assalihin')).toBe(null)
    expect(getBook('unknown')).toBe(null)

    expect(getChapter('bukhari', 1)?.name).toBe('كتاب بدء الوحى')
    expect(getChapter('muslim', '1')?.name).toBe('كتاب الإيمان')
    expect(getChapter('nawawi', 1)).toMatchObject({ count: 42, name: 'الأربعون النووية' })
    expect(getChapter('ibnmajah', 0)).toMatchObject({ name: 'كتاب المقدمة' })
    expect(getChapter('bukhari', 999)).toBe(null)
    expect(getChapter('unknown', 1)).toBe(null)
  })

  it('formats scholar-attributed grades and falls back to غير محدد', () => {
    expect(formatGradeLabel({ label: 'صحيح', level: 'sahih' })).toBe('صحيح')
    expect(formatGradeLabel({ label: 'صحيح', level: 'sahih', grader: 'الألباني' })).toBe('صحيح · الألباني')
    expect(formatGradeLabel(null)).toBe('غير محدد')
    expect(formatGradeLabel(undefined)).toBe('غير محدد')
  })

  it('builds and parses valid hadith keys including decimal numbers', () => {
    const key = hadithKey('bukhari', 1, 1)
    expect(key).toBe('bukhari:1:1')
    expect(parseHadithKey(key)).toEqual({ book: 'bukhari', chapter: 1, number: 1 })
    expect(parseHadithKey('bukhari:1:12.5')).toEqual({ book: 'bukhari', chapter: 1, number: 12.5 })
    expect(parseHadithKey('bukhari:999:1')).toBe(null)
    expect(parseHadithKey('bukhari:1:0')).toBe(null)
    expect(parseHadithKey('invalid')).toBe(null)
  })

  it('cleans directional marks and collapses whitespace', () => {
    expect(cleanHadithText('  إنما \u200fالأعمال\n\nبالنيات  ')).toBe('إنما الأعمال بالنيات')
  })

  it('formats Arabic hadith counts', () => {
    expect(formatHadithCount(1)).toBe('حديث واحد')
    expect(formatHadithCount(2)).toBe('حديثان')
    expect(formatHadithCount(7)).toBe('٧ أحاديث')
    expect(formatHadithCount(51)).toBe('٥١ حديثاً')
    expect(formatHadithCount(100)).toBe('١٠٠ حديث')
  })

  it('matches compact search index rows by normalized Arabic words or number', () => {
    const rows = [
      [1, 1, 'انما الاعمال بالنيات وانما لكل امرء ما نوي'],
      [2, 8, 'بني الاسلام علي خمس'],
      [2, 8.5, 'روايه اخري'],
    ]

    expect(isHadithSearchQuery('ا')).toBe(false)
    expect(isHadithSearchQuery('١')).toBe(true)
    expect(isHadithSearchQuery('النية')).toBe(true)

    expect(searchIndexRows(rows, 'الأعمال بالنيات')).toEqual([{ chapter: 1, number: 1 }])
    expect(searchIndexRows(rows, 'الاعمال نوى')).toEqual([{ chapter: 1, number: 1 }])
    expect(searchIndexRows(rows, '٨')).toEqual([
      { chapter: 2, number: 8 },
      { chapter: 2, number: 8.5 },
    ])
    expect(searchIndexRows(rows, '8.5')).toEqual([{ chapter: 2, number: 8.5 }])
    expect(searchIndexRows(rows, 'غير موجود')).toEqual([])
  })
})
