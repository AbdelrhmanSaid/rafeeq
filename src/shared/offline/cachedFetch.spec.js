import { describe, it, expect, vi } from 'vitest'
import { cachedFetch } from './cachedFetch'

function fakeOffline(initial = {}) {
  const store = { ...initial }
  return {
    get: vi.fn(async (k) => store[k]),
    save: vi.fn(async (k, v) => {
      store[k] = v
    }),
  }
}

describe('cachedFetch', () => {
  it('returns the cached value at once, and refreshes it for the next call', async () => {
    const offline = fakeOffline({ 1: { text: 'old' } })
    const fetcher = vi.fn(async () => ({ text: 'corrected' }))

    expect(await cachedFetch(offline, 1, fetcher)).toEqual({ text: 'old' })
    await vi.waitFor(() => expect(offline.save).toHaveBeenCalled())
    expect(await cachedFetch(offline, 1, fetcher)).toEqual({ text: 'corrected' })
  })

  it('keeps the cached value when the refresh fails', async () => {
    const offline = fakeOffline({ 1: { text: 'old' } })
    const fetcher = vi.fn(async () => {
      throw new TypeError('offline')
    })

    expect(await cachedFetch(offline, 1, fetcher)).toEqual({ text: 'old' })
    await Promise.resolve()
    expect(await cachedFetch(offline, 1, fetcher)).toEqual({ text: 'old' })
  })

  it('fetches, caches, and returns on a cache miss', async () => {
    const offline = fakeOffline()
    const fetcher = vi.fn(async () => ({ fresh: true }))

    const result = await cachedFetch(offline, 'k', fetcher)

    expect(result).toEqual({ fresh: true })
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(offline.save).toHaveBeenCalledWith('k', { fresh: true })
  })
})
