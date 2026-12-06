import { computed, reactive } from 'vue'
import { useLocalStorage } from '@vueuse/core'
import surahs from '@/features/quran/data/surahs.js'
import {
  MADINAH_PAGES,
  oldPrintPageDataUrl,
  oldPrintPageFontFamily,
  oldPrintPageFontUrl,
  PAGE_COUNT,
  pageDataUrl,
  pageFontFamily,
  pageFontUrl,
  surahPages,
  UTHMANI_FONT_FAMILY,
  uthmaniPageDataUrl,
} from '@/features/quran/lib/mushaf'
import { isNativeApp } from '@/shared/utils/platform'
import { OLD_PRINT_SCRIPT, UTHMANI_SCRIPT } from '@/features/quran/data/mushafScripts.js'

// Layout and font share one cache so a stored page always opens offline; rename it only if the files change.
const CACHE_NAME = 'mushaf-v4'
// Migration: mushaf-v1 held V2 fonts and layouts that don't match V4, mushaf-v2 V4 fonts without tajweed colours,
// and mushaf-v3 a page 506 font that draws part of a word in the tajweed outline colour.
const OLD_CACHES = ['mushaf-v1', 'mushaf-v2', 'mushaf-v3']

// The Android app packs every page, so nothing is downloaded or cached there.
const packaged = isNativeApp

const hasCacheStorage = () => !packaged && typeof caches !== 'undefined'
const openCache = () => (hasCacheStorage() ? caches.open(CACHE_NAME).catch(() => null) : Promise.resolve(null))

export const dropOldCaches = () =>
  hasCacheStorage() ? Promise.all(OLD_CACHES.map((name) => caches.delete(name).catch(() => {}))) : Promise.resolve()

export const storedPages = reactive(new Set(packaged ? Array.from({ length: PAGE_COUNT }, (_, i) => i + 1) : []))

let scanned = null

export function scanStoredPages() {
  scanned ??= (async () => {
    const cache = await openCache()
    if (!cache) return
    const urls = new Set((await cache.keys()).map((request) => request.url))
    const absolute = (url) => new URL(url, location.origin).href
    for (let page = 1; page <= PAGE_COUNT; page++) {
      if (urls.has(absolute(pageDataUrl(page))) && urls.has(absolute(pageFontUrl(page)))) storedPages.add(page)
    }
    recordReadSurahs(storedPages)
  })()
  return scanned
}

// Validated before caching so a captive portal's page or a cut-off download is never stored for good.
const checkLayout = (buffer) => {
  const data = JSON.parse(new TextDecoder().decode(buffer))
  if (!Array.isArray(data?.lines) || typeof data.verses !== 'object') throw new Error('Not a Mushaf page')
  return data
}

const checkFont = (buffer) => {
  if (new TextDecoder().decode(buffer.slice(0, 4)) !== 'wOF2') throw new Error('Not a WOFF2 font')
  return buffer
}

// `saved`: a full disk only costs the offline copy, but the page then mustn't count as downloaded.
async function fetchStored(url, check, signal) {
  const cache = await openCache()
  const stored = await cache?.match(url)
  if (stored) {
    try {
      return { value: check(await stored.arrayBuffer()), saved: true }
    } catch {
      await cache.delete(url)
    }
  }

  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`)
  const buffer = await response.arrayBuffer()
  const value = check(buffer)
  signal?.throwIfAborted()
  if (packaged) return { value, saved: true }
  const saved = cache
    ? await cache.put(url, new Response(buffer, { headers: response.headers })).then(
        () => true,
        () => false,
      )
    : false
  return { value, saved }
}

const fetchLayout = (page, signal) => fetchStored(pageDataUrl(page), checkLayout, signal)
const fetchFont = (page, signal) => fetchStored(pageFontUrl(page), checkFont, signal)

const loaded = new Map()

function loadGlyphPage(key, page, { dataUrl, fontUrl, fontFamily, counts }) {
  if (!loaded.has(key)) {
    const entry = { page, dropped: false, face: null }
    entry.promise = (async () => {
      const [data, font] = await Promise.all([fetchStored(dataUrl, checkLayout), fetchStored(fontUrl, checkFont)])
      const face = new FontFace(fontFamily, font.value)
      try {
        await face.load()
      } catch (error) {
        const cache = await openCache()
        await cache?.delete(fontUrl)
        throw error
      }
      if (counts && data.saved && font.saved && !packaged) {
        storedPages.add(page)
        recordReadSurahs([page])
      }
      if (!entry.dropped) {
        entry.face = face
        document.fonts.add(face)
      }
      return { data: data.value, fontFamily }
    })()
    entry.promise.catch(() => loaded.get(key) === entry && loaded.delete(key))
    loaded.set(key, entry)
  }
  return loaded.get(key).promise
}

export const loadPage = (page) =>
  loadGlyphPage(page, page, {
    dataUrl: pageDataUrl(page),
    fontUrl: pageFontUrl(page),
    fontFamily: pageFontFamily(page),
    counts: true,
  })

// Downloads hold the Madinah pages only, so an old print page read offline doesn't count as downloaded.
export const loadOldPrintPage = (page) =>
  loadGlyphPage(`old:${page}`, page, {
    dataUrl: oldPrintPageDataUrl(page),
    fontUrl: oldPrintPageFontUrl(page),
    fontFamily: oldPrintPageFontFamily(page),
    counts: false,
  })

const uthmaniLoaded = new Map()

// One font draws every Uthmani page, so only the page's layout is fetched.
export function loadUthmaniPage(page) {
  if (!uthmaniLoaded.has(page)) {
    const promise = Promise.all([
      fetchStored(uthmaniPageDataUrl(page), checkLayout),
      document.fonts.load(`1em '${UTHMANI_FONT_FAMILY}'`),
    ]).then(([data]) => ({ data: data.value, fontFamily: UTHMANI_FONT_FAMILY }))
    promise.catch(() => uthmaniLoaded.get(page) === promise && uthmaniLoaded.delete(page))
    uthmaniLoaded.set(page, promise)
  }
  return uthmaniLoaded.get(page)
}

const loaders = { [UTHMANI_SCRIPT]: loadUthmaniPage, [OLD_PRINT_SCRIPT]: loadOldPrintPage }

export const loadMushafPage = (script, page) => (loaders[script] ?? loadPage)(page)

// Fonts are about 80 KB each, so only pages near the reader stay registered.
export function keepPagesNear(page, distance = 4) {
  for (const [key, entry] of loaded) {
    if (Math.abs(entry.page - page) <= distance) continue
    entry.dropped = true
    if (entry.face) document.fonts.delete(entry.face)
    loaded.delete(key)
  }
  for (const other of uthmaniLoaded.keys()) {
    if (Math.abs(other - page) > distance) uthmaniLoaded.delete(other)
  }
}

// Pages stored by an unfinished surah download (taken back on cancel); never pages kept from reading.
const unfinished = new Set()

async function downloadPages(pages, signal) {
  for (const page of pages) {
    signal?.throwIfAborted()
    if (storedPages.has(page)) continue
    // Marked before fetching so a page with only one file stored is taken back too.
    unfinished.add(page)
    // allSettled: an abort mustn't leave one file still writing after the page is taken back.
    const results = await Promise.allSettled([fetchLayout(page, signal), fetchFont(page, signal)])
    const failed = results.find((result) => result.status === 'rejected')
    if (failed) throw failed.reason
    if (!results.every((result) => result.value.saved)) throw new Error(`Could not store page ${page}`)
    storedPages.add(page)
  }
}

async function removePages(pages) {
  const cache = await openCache()
  for (const page of pages) {
    await cache?.delete(pageDataUrl(page))
    await cache?.delete(pageFontUrl(page))
    storedPages.delete(page)
  }
}

// Kept out of settings backups: it describes this device's storage.
const downloaded = useLocalStorage('mushaf-downloaded-surahs', [])
const downloadedSet = computed(() => new Set(downloaded.value))

let surahsByPage = null
function surahsOnPage(page) {
  if (!surahsByPage) {
    surahsByPage = new Map()
    for (const { id } of surahs) {
      for (const p of surahPages(id, MADINAH_PAGES)) surahsByPage.set(p, [...(surahsByPage.get(p) ?? []), id])
    }
  }
  return surahsByPage.get(page) ?? []
}

function recordReadSurahs(pages) {
  const complete = new Set()
  for (const page of pages) {
    for (const surah of surahsOnPage(page)) {
      if (!downloadedSet.value.has(surah) && surahPages(surah, MADINAH_PAGES).every((p) => storedPages.has(p)))
        complete.add(surah)
    }
  }
  if (complete.size) downloaded.value = [...downloaded.value, ...complete]
}

const isSurahDownloaded = (surah) =>
  packaged ||
  (downloadedSet.value.has(surah) && surahPages(surah, MADINAH_PAGES).every((page) => storedPages.has(page)))

export const hasMushafDownloads = () => !packaged && downloaded.value.length > 0

export const mushafDownloads = {
  missing: () => downloaded.value.filter((surah) => !isSurahDownloaded(surah)),
  downloadedCount: computed(() => surahs.filter((s) => isSurahDownloaded(s.id)).length),
  isDownloaded: (key) => isSurahDownloaded(Number(key)),
  async download(key, { signal } = {}) {
    const surah = Number(key)
    const pages = surahPages(surah, MADINAH_PAGES)
    await downloadPages(pages, signal)
    signal?.throwIfAborted()
    if (!downloadedSet.value.has(surah)) downloaded.value = [...downloaded.value, surah]
    for (const page of pages) unfinished.delete(page)
  },
  async discard(key) {
    const pages = surahPages(Number(key), MADINAH_PAGES).filter((page) => unfinished.has(page))
    const kept = new Set(downloaded.value.flatMap((id) => surahPages(id, MADINAH_PAGES)))
    for (const page of pages) unfinished.delete(page)
    await removePages(pages.filter((page) => !kept.has(page)))
  },
  async remove(key) {
    const surah = Number(key)
    downloaded.value = downloaded.value.filter((id) => id !== surah)
    const kept = new Set(downloaded.value.flatMap((id) => surahPages(id, MADINAH_PAGES)))
    await removePages(surahPages(surah, MADINAH_PAGES).filter((page) => !kept.has(page)))
  },
  async removeAll() {
    downloaded.value = []
    unfinished.clear()
    if (hasCacheStorage()) await caches.delete(CACHE_NAME)
    storedPages.clear()
  },
}
