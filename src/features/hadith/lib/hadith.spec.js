import { describe, expect, it } from 'vitest'
import {
  cleanHadithText,
  formatHadithCount,
  getBook,
  getChapter,
  getHadithGrade,
  hadithKey,
  indexBookHadiths,
  isHadithSearchQuery,
  parseHadithKey,
  searchHadiths,
} from './hadith'

describe('hadith helpers', () => {
  it('resolves all 9 books and their chapters', () => {
    expect(getBook('bukhari')?.name).toBe('صحيح البخاري')
    expect(getBook('muslim')?.name).toBe('صحيح مسلم')
    expect(getBook('riyad_assalihin')?.name).toBe('رياض الصالحين')
    expect(getBook('nawawi40')?.name).toBe('الأربعون النووية')
    expect(getBook('tirmidhi')?.name).toBe('جامع الترمذي')
    expect(getBook('abudawud')?.name).toBe('سنن أبي داود')
    expect(getBook('nasai')?.name).toBe('سنن النسائي')
    expect(getBook('ibnmajah')?.name).toBe('سنن ابن ماجه')
    expect(getBook('ahmed')?.name).toBe('مسند الإمام أحمد بن حنبل')
    expect(getBook('unknown')).toBe(null)

    expect(getChapter('bukhari', 1)?.name).toBe('كتاب بدء الوحى')
    expect(getChapter('muslim', '1')?.name).toBe('كتاب الإيمان')
    expect(getChapter('riyad_assalihin', 0)).toMatchObject({ file: 'introduction', name: 'كتاب المقدمات' })
    expect(getChapter('nawawi40', 0)).toMatchObject({ file: 'all', count: 42 })
    expect(getChapter('nasai', 52)).toMatchObject({ file: '35b', rawId: 35.2, name: 'كتاب المزارعة' })
    expect(getChapter('ibnmajah', 0)).toMatchObject({ file: 'introduction', name: 'كتاب المقدمة' })
    expect(getChapter('ahmed', 1)).toBeTruthy()
    expect(getChapter('bukhari', 999)).toBe(null)
    expect(getChapter('unknown', 1)).toBe(null)
  })

  it('resolves authenticity grades across books', () => {
    expect(getHadithGrade('bukhari', 1)).toEqual({ label: 'صحيح', level: 'sahih' })
    expect(getHadithGrade('muslim', 1)).toEqual({ label: 'صحيح', level: 'sahih' })
    expect(getHadithGrade('tirmidhi', 1)).toEqual({ label: 'صحيح', level: 'sahih' })
    expect(getHadithGrade('abudawud', 3)).toEqual({ label: 'ضعيف', level: 'daif' })
    expect(getHadithGrade('nasai', 1)).toEqual({ label: 'صحيح', level: 'sahih' })
    expect(getHadithGrade('ibnmajah', 1)).toEqual({ label: 'صحيح', level: 'sahih' })
    expect(getHadithGrade('nawawi40', 1)).toEqual({ label: 'صحيح', level: 'sahih' })
    expect(getHadithGrade('nawawi40', 12)).toEqual({ label: 'حسن', level: 'hasan' })
    expect(getHadithGrade('nawawi40', 41)).toEqual({ label: 'ضعيف', level: 'daif' })
    expect(getHadithGrade('riyad_assalihin', 1)).toEqual({ label: 'صحيح', level: 'sahih' })
    expect(getHadithGrade('riyad_assalihin', 1795)).toEqual({ label: 'حسن', level: 'hasan' })
    expect(getHadithGrade('ahmed', 1)).toBe(null)
    expect(getHadithGrade('unknown', 1)).toBe(null)
  })

  it('builds and parses valid hadith keys', () => {
    const key = hadithKey('bukhari', 1, 1)
    expect(key).toBe('bukhari:1:1')
    expect(parseHadithKey(key)).toEqual({ book: 'bukhari', chapter: 1, number: 1 })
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

  it('matches hadiths by normalized Arabic words or number', () => {
    const indexed = indexBookHadiths([
      { chapter: 1, number: 1, text: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى' },
      { chapter: 2, number: 8, text: 'بُنِيَ الإِسْلاَمُ عَلَى خَمْسٍ' },
    ])

    expect(isHadithSearchQuery('ا')).toBe(false)
    expect(isHadithSearchQuery('١')).toBe(true)
    expect(isHadithSearchQuery('النية')).toBe(true)

    expect(searchHadiths(indexed, 'الأعمال بالنيات').map((item) => item.number)).toEqual([1])
    expect(searchHadiths(indexed, 'الاعمال نوى').map((item) => item.number)).toEqual([1])
    expect(searchHadiths(indexed, '٨').map((item) => item.number)).toEqual([8])
    expect(searchHadiths(indexed, 'غير موجود')).toEqual([])
  })
})
