import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalize } from '../src/shared/utils/arabic.js'
import { CHAPTER_NAMES } from './hadith-chapter-names.js'

// Pinned to a verified commit on branch 1 of fawazahmed0/hadith-api (Unlicense).
const SOURCE_REPO = 'fawazahmed0/hadith-api'
const SOURCE_COMMIT = 'df57907be35291c91ad6a6691180e22ca9920784'
const SOURCE_BASE = `https://cdn.jsdelivr.net/gh/${SOURCE_REPO}@${SOURCE_COMMIT}`

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const PUBLIC_HADITH_DIR = join(ROOT, 'public', 'data', 'hadith')
const BOOKS_DATA_PATH = join(ROOT, 'src', 'features', 'hadith', 'data', 'books.js')
const BOOK_SLUGS_PATH = join(ROOT, 'src', 'features', 'hadith', 'data', 'bookSlugs.js')

const BOOKS = [
  {
    slug: 'bukhari',
    edition: 'ara-bukhari',
    name: 'صحيح البخاري',
    author: 'الإمام محمد بن إسماعيل البخاري',
    defaultGrade: { label: 'صحيح', level: 'sahih' },
  },
  {
    slug: 'muslim',
    edition: 'ara-muslim',
    name: 'صحيح مسلم',
    author: 'الإمام مسلم بن الحجاج',
    defaultGrade: { label: 'صحيح', level: 'sahih' },
  },
  {
    slug: 'nawawi',
    edition: 'ara-nawawi',
    name: 'الأربعون النووية',
    author: 'الإمام يحيى بن شرف النووي',
  },
  {
    slug: 'tirmidhi',
    edition: 'ara-tirmidhi',
    name: 'جامع الترمذي',
    author: 'الإمام أبو عيسى محمد بن عيسى الترمذي',
    grader: { source: 'Al-Albani', label: 'الألباني' },
  },
  {
    slug: 'abudawud',
    edition: 'ara-abudawud',
    name: 'سنن أبي داود',
    author: 'الإمام سليمان بن الأشعث السجستاني',
    grader: { source: 'Al-Albani', label: 'الألباني' },
  },
  {
    slug: 'nasai',
    edition: 'ara-nasai',
    name: 'سنن النسائي',
    author: 'الإمام أحمد بن شعيب النسائي',
    grader: { source: 'Al-Albani', label: 'الألباني' },
  },
  {
    slug: 'ibnmajah',
    edition: 'ara-ibnmajah',
    name: 'سنن ابن ماجه',
    author: 'الإمام محمد بن يزيد ابن ماجه',
    grader: { source: 'Al-Albani', label: 'الألباني' },
    includeSectionZero: true,
  },
]

// Explicit mapping of all Al-Albani grade labels from fawazahmed0/hadith-api.
const GRADE_MAP = {
  'Sahih': { label: 'صحيح', level: 'sahih' },
  'Sahih Hadith': { label: 'صحيح', level: 'sahih' },
  'Sahih Isnaad': { label: 'صحيح الإسناد', level: 'sahih' },
  'Sahih Lighairihi': { label: 'صحيح لغيره', level: 'sahih' },
  'Sahih Mutawatir': { label: 'صحيح متواتر', level: 'sahih' },
  'Sahih Matn': { label: 'صحيح المتن', level: 'sahih' },
  'Sahih Muquf': { label: 'صحيح موقوف', level: 'sahih' },
  'Sahih Maqtu': { label: 'صحيح مقطوع', level: 'sahih' },
  'Sahih Isnaad Mauquf': { label: 'صحيح الإسناد موقوف', level: 'sahih' },
  'Sahih Isnaad Maqtu': { label: 'صحيح الإسناد مقطوع', level: 'sahih' },
  'Sahih Isnaad Mursal': { label: 'صحيح الإسناد مرسل', level: 'sahih' },
  'Hasan': { label: 'حسن', level: 'hasan' },
  'Hasan Sahih': { label: 'حسن صحيح', level: 'hasan' },
  'Hasan Isnaad': { label: 'حسن الإسناد', level: 'hasan' },
  'Hasan Sahih Isnaad': { label: 'حسن صحيح الإسناد', level: 'hasan' },
  'Hasan Maqtu': { label: 'حسن مقطوع', level: 'hasan' },
  'Daif': { label: 'ضعيف', level: 'daif' },
  'Daif Isnaad': { label: 'ضعيف الإسناد', level: 'daif' },
  'Sanad Daif': { label: 'ضعيف الإسناد', level: 'daif' },
  'Very Daif': { label: 'ضعيف جداً', level: 'daif' },
  'Very Daif Isnaad': { label: 'ضعيف الإسناد جداً', level: 'daif' },
  'Daif Maqtu': { label: 'ضعيف مقطوع', level: 'daif' },
  'Daif Isnaad Maqtu': { label: 'ضعيف الإسناد مقطوع', level: 'daif' },
  'Daif Muquf': { label: 'ضعيف موقوف', level: 'daif' },
  'Daif Munkar': { label: 'ضعيف منكر', level: 'daif' },
  'Munkar Daif': { label: 'منكر ضعيف', level: 'daif' },
  'Munkar': { label: 'منكر', level: 'daif' },
  'Shadh': { label: 'شاذ', level: 'daif' },
  'Maqtu': { label: 'مقطوع', level: 'daif' },
  'Mursal': { label: 'مرسل', level: 'daif' },
  'Isnaad Malool': { label: 'إسناده معلول', level: 'daif' },
  'Mawdu': { label: 'موضوع', level: 'mawdu' },
}

const cleanText = (text) =>
  String(text ?? '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n+\s*/g, ' ')
    .trim()

function buildRangeResolver(sectionDetails, includeSectionZero = false) {
  const ranges = []
  for (const [key, detail] of Object.entries(sectionDetails ?? {})) {
    const id = Number(key)
    if (!Number.isInteger(id)) continue
    if (id === 0 && !includeSectionZero) continue
    const first = Number(detail?.hadithnumber_first)
    const last = Number(detail?.hadithnumber_last)
    if (first > 0 && last >= first) ranges.push({ id, first, last })
  }
  ranges.sort((a, b) => a.first - b.first)

  return (hadithNumber) => {
    let previous = null
    for (const range of ranges) {
      if (hadithNumber >= range.first && hadithNumber <= range.last) return range.id
      if (range.first <= hadithNumber) previous = range.id
    }
    return previous
  }
}

function resolveGrade(book, hadith) {
  if (book.defaultGrade) return { ...book.defaultGrade }
  if (!book.grader) return null

  const entry = hadith.grades?.find((item) => item.name === book.grader.source)
  const raw = entry?.grade?.trim()
  if (!raw || raw === '-') return null

  const mapped = GRADE_MAP[raw]
  if (!mapped) {
    throw new Error(`Unmapped grade "${raw}" for ${book.slug} hadith #${hadith.hadithnumber}`)
  }

  return {
    label: mapped.label,
    level: mapped.level,
    grader: book.grader.label,
  }
}

async function fetchEdition(edition) {
  const url = `${SOURCE_BASE}/editions/${edition}.min.json`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to fetch ${url} (${response.status})`)
  return response.json()
}

async function main() {
  const editions = await Promise.all(BOOKS.map((book) => fetchEdition(book.edition)))

  rmSync(PUBLIC_HADITH_DIR, { recursive: true, force: true })
  mkdirSync(PUBLIC_HADITH_DIR, { recursive: true })

  const booksMetadata = []
  let totalSearchBytes = 0
  let totalChapterBytes = 0

  for (let i = 0; i < BOOKS.length; i++) {
    const book = BOOKS[i]
    const data = editions[i]
    const names = CHAPTER_NAMES[book.slug]
    if (!names) throw new Error(`Missing Arabic chapter names for ${book.slug}`)

    const findChapterByNumber = buildRangeResolver(data.metadata?.section_details, book.includeSectionZero)

    const byChapter = new Map()
    let skippedUnassigned = 0

    for (const raw of data.hadiths ?? []) {
      const text = cleanText(raw.text)
      if (!text) continue

      const number = raw.hadithnumber
      const refBook = raw.reference?.book
      const refHadith = raw.reference?.hadith

      let chapterId = null
      if (Number.isInteger(refBook) && refBook > 0) {
        chapterId = refBook
      } else if (refBook === 0 && book.includeSectionZero && Number.isInteger(refHadith) && refHadith > 0) {
        chapterId = 0
      } else if (refBook === 0 && Number.isInteger(refHadith) && refHadith > 0) {
        // Explicit section 0 hadith in a book whose section 0 is excluded (e.g. Muslim's partial introduction).
        skippedUnassigned++
        continue
      } else {
        chapterId = findChapterByNumber(number)
      }

      if (chapterId === null || !names[chapterId]) {
        skippedUnassigned++
        continue
      }

      const grade = resolveGrade(book, raw)
      if (!byChapter.has(chapterId)) byChapter.set(chapterId, [])
      byChapter.get(chapterId).push({ number, text, grade })
    }

    const bookDir = join(PUBLIC_HADITH_DIR, book.slug)
    mkdirSync(bookDir, { recursive: true })

    const chapterIds = [...byChapter.keys()].sort((a, b) => a - b)
    const chapters = []
    const searchRows = []
    let total = 0

    for (const chapterId of chapterIds) {
      const hadiths = byChapter.get(chapterId)
      const chapterJson = JSON.stringify({ hadiths })
      writeFileSync(join(bookDir, `${chapterId}.json`), chapterJson)
      totalChapterBytes += Buffer.byteLength(chapterJson)

      chapters.push({
        id: chapterId,
        name: names[chapterId],
        count: hadiths.length,
      })
      total += hadiths.length

      for (const item of hadiths) {
        searchRows.push([chapterId, item.number, normalize(item.text)])
      }
    }

    const searchJson = JSON.stringify(searchRows)
    writeFileSync(join(bookDir, 'search.json'), searchJson)
    totalSearchBytes += Buffer.byteLength(searchJson)

    booksMetadata.push({
      slug: book.slug,
      name: book.name,
      author: book.author,
      total,
      chapters,
    })

    console.log(
      `${book.slug.padEnd(9)} | chapters=${String(chapters.length).padStart(2)} | hadiths=${String(total).padStart(5)} | search=${(Buffer.byteLength(searchJson) / 1024).toFixed(0).padStart(4)} KB | skipped=${skippedUnassigned}`,
    )
  }

  writeFileSync(
    BOOK_SLUGS_PATH,
    `// Generated by scripts/build-hadith-data.mjs from ${SOURCE_REPO}@${SOURCE_COMMIT}.\nexport const HADITH_BOOK_SLUGS = ${JSON.stringify(BOOKS.map((book) => book.slug))}\n`,
  )

  writeFileSync(
    BOOKS_DATA_PATH,
    `// Generated by scripts/build-hadith-data.mjs from ${SOURCE_REPO}@${SOURCE_COMMIT}.\nexport default ${JSON.stringify(booksMetadata, null, 2)}\n`,
  )

  console.log(
    `\nTotal chapter JSON: ${(totalChapterBytes / 1024 / 1024).toFixed(2)} MB | Total search JSON: ${(totalSearchBytes / 1024 / 1024).toFixed(2)} MB`,
  )
}

await main()
