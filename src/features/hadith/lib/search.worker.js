import { get, set } from 'idb-keyval'
import { searchIndexRows } from './searchIndex'

const indexCache = new Map()
let activeRequestId = 0

async function loadIndex(slug) {
  if (indexCache.has(slug)) return indexCache.get(slug)

  const idbKey = `hadith.search-${slug}`
  try {
    const cached = await get(idbKey)
    if (Array.isArray(cached)) {
      indexCache.set(slug, cached)
      return cached
    }
  } catch {
    // IndexedDB can fail in private/restricted contexts; fall back to network fetch.
  }

  const response = await fetch(`/data/hadith/${slug}/search.json`)
  if (!response.ok) throw new Error(`Failed to fetch hadith search index for ${slug}`)
  const rows = await response.json()
  indexCache.set(slug, rows)
  set(idbKey, rows).catch(() => {})
  return rows
}

self.addEventListener('message', async (event) => {
  const { id, query, slugs } = event.data ?? {}
  if (!id || !Array.isArray(slugs)) return
  activeRequestId = id

  const matchesBySlug = new Map()
  const failedSlugs = []

  const orderedMatches = () => {
    const matches = []
    for (const slug of slugs) {
      const list = matchesBySlug.get(slug)
      if (list) matches.push(...list)
    }
    return matches
  }

  await Promise.all(
    slugs.map(async (slug) => {
      try {
        const rows = await loadIndex(slug)
        if (id !== activeRequestId) return
        const hits = searchIndexRows(rows, query).map(({ chapter, number }) => ({
          bookSlug: slug,
          chapter,
          number,
        }))
        matchesBySlug.set(slug, hits)
        if (slugs.length > 1) {
          self.postMessage({ id, matches: orderedMatches(), failedSlugs: [...failedSlugs], done: false })
        }
      } catch {
        failedSlugs.push(slug)
      }
    }),
  )

  if (id !== activeRequestId) return
  self.postMessage({ id, matches: orderedMatches(), failedSlugs, done: true })
})
