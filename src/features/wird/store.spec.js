import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWirdStore } from './store'

// The 25th is a Friday.
const december = (day, hour = 10) => new Date(2026, 11, day, hour)

let wird

const item = (id) => wird.items.find((item) => item.id === id)

function goTo(date) {
  vi.setSystemTime(date)
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  vi.useFakeTimers({ now: december(24) })
  setActivePinia(createPinia())
  wird = useWirdStore()
})

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

describe('wird store', () => {
  it('moves on in the Mushaf with every page read, past the target too', () => {
    wird.setTarget('quran', 2)
    for (const page of [1, 2, 3]) wird.turnPage(page)

    expect(item('quran')).toMatchObject({ progress: 3, done: true })
    expect(wird.page).toBe(4)
  })

  it('knows the pages of the day, across the end of the Mushaf too', () => {
    wird.setTarget('quran', 3)
    wird.page = 603
    wird.turnPage(603)

    expect(item('quran').pages).toEqual([603, 604, 1])
  })

  it('takes back exactly the pages of an undone tick', () => {
    wird.setTarget('quran', 2)
    wird.page = 100
    wird.turnPage(100)

    wird.setProgress('quran', 2)
    expect(wird.page).toBe(102)
    wird.setProgress('quran', 1)
    expect(wird.page).toBe(101)
  })

  it('starts a new day from where the reading stopped, in an app left open too', () => {
    wird.setTarget('quran', 5)
    wird.turnPage(1)
    vi.setSystemTime(december(25))
    vi.advanceTimersByTime(60_000)

    expect(item('quran')).toMatchObject({ target: 5, progress: 0 })
    expect(wird.page).toBe(2)
  })

  it('counts what is done after midnight for the evening before', () => {
    wird.addItem({ id: 'sleep', name: 'أذكار النوم' })
    goTo(december(25, 1))
    wird.complete('sleep')

    expect(wird.recentDays.at(-1)).toEqual({ day: '2026-12-24', state: 'full' })
  })

  it('asks for an item on its own days only', () => {
    wird.setTarget('surah-18', 1)
    expect(wird.items).toEqual([])
    goTo(december(25))
    expect(item('surah-18')).toMatchObject({ done: false })

    wird.setDays('surah-18', [1, 4])
    expect(wird.items).toEqual([])
    wird.setDays('surah-18', [])
    expect(item('surah-18')).toMatchObject({ done: false })
  })

  it('completes today once the only thing left is moved to another day', () => {
    Object.assign(wird.targets, { morning: 1, evening: 1 })
    wird.complete('morning')
    expect(wird.recentDays.at(-1).state).toBe('some')

    wird.setDays('evening', [5])
    expect(wird.recentDays.at(-1).state).toBe('full')
  })

  it('ticks the surahs of the day that end on the page turned', () => {
    const add = (surah) => wird.addItem({ id: `surah-${surah}`, name: `سورة ${surah}`, surah })
    for (const surah of [67, 112, 113]) add(surah)

    wird.turnPage(563)
    expect(wird.items.some(({ done }) => done)).toBe(false)
    wird.turnPage(564)
    expect(wird.items.map(({ done }) => done)).toEqual([true, false, false])
    wird.turnPage(604)
    expect(wird.isComplete).toBe(true)
  })

  it('leaves a surah to its own reading when the Quran wird passes its last page', () => {
    goTo(december(25))
    Object.assign(wird.targets, { 'quran': 1, 'surah-18': 1 })
    wird.page = 304
    wird.turnPage(304)

    expect(item('quran').done).toBe(true)
    expect(item('surah-18').done).toBe(false)
  })

  it('leaves out of the log what is not in the wird', () => {
    wird.setTarget('morning', 1)
    wird.complete('evening')
    wird.turnPage(1)

    expect(wird.log).toEqual({})
    expect(wird.page).toBe(1)
  })

  it('keeps a past day as it was when the wird changes later', () => {
    wird.setTarget('morning', 1)
    wird.complete('morning')
    goTo(december(25))
    wird.setTarget('evening', 1)
    wird.complete('morning')

    expect(wird.recentDays.slice(-2).map(({ state }) => state)).toEqual(['full', 'some'])
  })

  it('completes today once the only thing left is taken out of the wird', () => {
    Object.assign(wird.targets, { quran: 2, morning: 1 })
    wird.complete('morning')
    expect(wird.recentDays.at(-1).state).toBe('some')

    wird.setTarget('quran', 0)
    expect(wird.isComplete).toBe(true)
    expect(wird.recentDays.at(-1).state).toBe('full')
  })

  it('does not count a day whose only tick was undone', () => {
    wird.setTarget('morning', 1)
    wird.setProgress('morning', 1)
    wird.setProgress('morning', 0)

    expect(wird.recentDays.at(-1).state).toBe('none')
  })

  it('expects the khatma on the day its last page falls', () => {
    expect(wird.khatmaDate).toBe(null)

    wird.setTarget('quran', 5)
    wird.page = 595
    expect(wird.khatmaDate.getDate()).toBe(25)

    wird.setProgress('quran', 5)
    expect(wird.khatmaDate.getDate()).toBe(25)
  })

  it('goes on into a new khatma, and keeps the count when the page is changed', () => {
    wird.setTarget('quran', 5)
    wird.page = 602
    wird.setProgress('quran', 5)
    expect([wird.khatmas, wird.page]).toEqual([1, 3])

    wird.page = 50
    expect([wird.khatmas, wird.page]).toEqual([1, 50])
  })

  it('adds a dhikr of the reader’s own once, and removes it with its count and reminder', () => {
    const add = (text) => wird.addItem({ name: text, text })
    const id = add('يا حي يا قيوم')
    expect(add('يا حيُّ يا قيوم')).toBe(id)
    expect(item(id)).toMatchObject({ text: 'يا حي يا قيوم', target: 100 })

    wird.reminders[id] = 'Fajr'
    wird.removeItem(id)
    expect(wird.catalog.some((item) => item.id === id)).toBe(false)
    expect([wird.targets, wird.reminders]).toEqual([{}, {}])
  })
})
