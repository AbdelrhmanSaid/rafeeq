import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWirdStore } from '@/features/wird/store'
import { useWirdReading } from './useWirdReading'

const push = vi.hoisted(() => vi.fn())
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

const goToPage = vi.fn()

let wird
let noteOn
let finishOn
let statusOn

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 25, 10) })
  setActivePinia(createPinia())
  wird = useWirdStore()
  ;({ noteOn, finishOn, statusOn } = useWirdReading(goToPage))
})

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

describe('useWirdReading', () => {
  it('says which page of the wird the reader is on, and opens the wird from it', () => {
    expect(statusOn(300)).toBe(null)

    wird.setTarget('quran', 2)
    wird.page = 300
    expect(noteOn(300)).toBe('ورد القرآن ١ من ٢')
    expect(noteOn(299)).toBe('')

    statusOn(300).onClick()
    expect(push).toHaveBeenCalledWith({ name: 'wird' })
  })

  it('leads back to the wird from elsewhere, until it is done', () => {
    wird.setTarget('quran', 2)
    wird.page = 300
    expect(statusOn(100).label).toBe('وردك في صفحة ٣٠٠')

    statusOn(100).onClick()
    expect(goToPage).toHaveBeenCalledWith(300)

    wird.complete('quran')
    expect(statusOn(100)).toBe(null)
  })

  it('finishes the wird from its last page', () => {
    wird.setTarget('quran', 2)
    wird.page = 300
    expect(finishOn(300)).toBe(null)
    expect(statusOn(301)).toMatchObject({ label: 'إتمام ورد القرآن', isMain: true })

    finishOn(301).onClick()
    expect(wird.items[0]).toMatchObject({ progress: 2, done: true })
    expect(finishOn(301)).toBe(null)
    expect(noteOn(301)).toBe('أتممت ورد القرآن')
  })

  it('goes by the reading still to finish on a page shared by two', () => {
    Object.assign(wird.targets, { 'quran': 5, 'surah-18': 1 })
    wird.page = 300
    expect(finishOn(304).label).toBe('إتمام ورد القرآن')

    wird.complete('quran')
    expect(finishOn(304).label).toBe('إتمام سورة الكهف')
  })
})
