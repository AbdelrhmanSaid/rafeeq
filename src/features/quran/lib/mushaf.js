import { shallowRef } from 'vue'
import surahs from '@/features/quran/data/surahs.js'
import { normalizeQuranicText, removeSurahPrefix, toArabicNumerals } from '@/shared/utils/arabic'
import * as madinahIndex from '@/features/quran/data/mushaf-index.js'
import * as oldPrintIndex from '@/features/quran/data/mushaf-index-v1.js'

export const PAGE_COUNT = madinahIndex.PAGE_STARTS.length

// Served with the app: the page layouts and the Complex's V4 page fonts with their tajweed colours.
export const pageDataUrl = (page) => `/data/mushaf/${page}.json`
export const pageFontUrl = (page) => `/fonts/mushaf/p${page}.woff2`
export const pageFontFamily = (page) => `mushaf-p${page}`

// The same pages and lines in Unicode text, drawn by the Complex's Uthmanic Hafs font.
export const uthmaniPageDataUrl = (page) => `/data/mushaf-uthmani/${page}.json`
export const UTHMANI_FONT_FAMILY = 'Uthmanic Hafs'

// The Madinah Mushaf's 1405 AH print, in the Complex's V1 page fonts; some of its pages break elsewhere.
export const oldPrintPageDataUrl = (page) => `/data/mushaf-v1/${page}.json`
export const oldPrintPageFontUrl = (page) => `/fonts/mushaf/v1/p${page}.woff2`
export const oldPrintPageFontFamily = (page) => `mushaf-v1-p${page}`

export const isPage = (page) => Number.isInteger(page) && page >= 1 && page <= PAGE_COUNT
export const clampPage = (page) => Math.min(PAGE_COUNT, Math.max(1, Math.round(Number(page)) || 1))

export const verseKey = (surah, ayah) => `${surah}:${ayah}`

export function parseVerseKey(key) {
  const [surah, ayah] = String(key ?? '')
    .split(':')
    .map(Number)
  return isVerse(surah, ayah) ? { surah, ayah } : null
}

export const isVerse = (surah, ayah) =>
  Number.isInteger(surah) &&
  Number.isInteger(ayah) &&
  surah >= 1 &&
  surah <= surahs.length &&
  ayah >= 1 &&
  ayah <= surahs[surah - 1].numberOfAyahs

const ayahsBefore = surahs.reduce((offsets, surah) => [...offsets, offsets.at(-1) + surah.numberOfAyahs], [0])

export const AYAH_COUNT = ayahsBefore.at(-1)

export const ayahIndex = (surah, ayah) => ayahsBefore[surah - 1] + ayah

export function verseAt(index) {
  const surah = ayahsBefore.findIndex((before) => before >= index)
  return { surah, ayah: index - ayahsBefore[surah - 1] }
}

function pageIndex({ PAGE_STARTS, AYAHS_STARTING }) {
  const lastAyahByPage = AYAHS_STARTING.reduce((ends, count) => [...ends, (ends.at(-1) ?? 0) + count], [])
  const index = { starts: PAGE_STARTS, lastAyahByPage }
  index.lastOpeningOnPage = new Map(surahs.map((_, i) => [pageOfAyah(i + 1, 1, index), i + 1]))
  return index
}

export function pageOfAyah(surah, ayah, index = activeIndex.value) {
  const number = ayahIndex(surah, ayah)
  const { lastAyahByPage } = index
  let low = 0
  let high = lastAyahByPage.length - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (lastAyahByPage[middle] >= number) high = middle
    else low = middle + 1
  }
  return low + 1
}

export const MADINAH_PAGES = pageIndex(madinahIndex)
export const OLD_PRINT_PAGES = pageIndex(oldPrintIndex)

// Page numbers follow the Mushaf being read; the store sets it.
const activeIndex = shallowRef(MADINAH_PAGES)
export const setPageIndex = (index) => {
  activeIndex.value = index
}

export const surahStartPage = (surah) => pageOfAyah(surah, 1)

export const surahOfPage = (page) => activeIndex.value.starts[page - 1][0]
export const juzOfPage = (page) => activeIndex.value.starts[page - 1][1]

// A page belongs to the last surah opening on it, even if the previous one ends at its top (293 is al-Kahf's).
export const readingSurahOfPage = (page) => activeIndex.value.lastOpeningOnPage.get(page) ?? surahOfPage(page)

// "٧ آيات", "١١٠ آية": Arabic counts ending in 3–10 take the plural, the rest the singular.
export const formatAyahCount = (count) => {
  const lastTwo = count % 100
  return `${toArabicNumerals(count)} ${lastTwo >= 3 && lastTwo <= 10 ? 'آيات' : 'آية'}`
}

export const surahName = (surah) => removeSurahPrefix(normalizeQuranicText(surahs[surah - 1].name))

export const plainSurahName = (surah) => surahName(surah).replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')

export function surahPages(surah, index = activeIndex.value) {
  const first = pageOfAyah(surah, 1, index)
  const last = pageOfAyah(surah, surahs[surah - 1].numberOfAyahs, index)
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
}
