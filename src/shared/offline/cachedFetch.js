// A cached copy is returned at once and refreshed behind it, so corrected data shows on the next visit.
export async function cachedFetch(offline, key, fetcher) {
  const refresh = async () => {
    const data = await fetcher()
    await offline.save(key, data)
    return data
  }

  const cached = await offline.get(key)
  if (!cached) return refresh()

  refresh().catch(() => {})
  return cached
}
