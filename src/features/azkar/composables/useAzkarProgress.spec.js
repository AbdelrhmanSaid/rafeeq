import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { useAzkarProgress } from './useAzkarProgress'

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

describe('useAzkarProgress', () => {
  it('starts the counts again when the day changes with the page still open', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 3, 1, 58) })
    const scope = effectScope()
    const { counts } = scope.run(() => useAzkarProgress('morning'))
    counts.value[1] = 3

    vi.advanceTimersByTime(60_000)
    await nextTick()
    expect(counts.value).toEqual({ 1: 3 })

    vi.advanceTimersByTime(2 * 60_000)
    await nextTick()
    expect(counts.value).toEqual({})

    scope.stop()
  })

  it('keeps the counts past midnight, while the night still belongs to the same day', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 3, 0, 30) })
    localStorage.setItem('azkar-progress:sleep', JSON.stringify({ date: '2026-12-02', counts: { 1: 3 } }))
    const scope = effectScope()

    expect(scope.run(() => useAzkarProgress('sleep')).counts.value).toEqual({ 1: 3 })

    scope.stop()
  })

  it('drops a day-old saved count when the page opens', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 2, 9) })
    localStorage.setItem('azkar-progress:morning', JSON.stringify({ date: '2026-12-01', counts: { 1: 3 } }))
    const scope = effectScope()

    expect(scope.run(() => useAzkarProgress('morning')).counts.value).toEqual({})

    scope.stop()
  })
})
