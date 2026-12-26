import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { usePrayersStore } from '@/features/prayers/store'
import { useWirdStore } from '@/features/wird/store'
import { askToRemind, reminderTimes, startWirdReminders } from './reminders'

const plugin = vi.hoisted(() => ({
  addListener: vi.fn(),
  cancelAll: vi.fn(async () => {}),
  checkPermissions: vi.fn(async () => ({ display: 'granted' })),
  requestPermissions: vi.fn(),
  createChannel: vi.fn(async () => {}),
  schedule: vi.fn(async () => {}),
}))
const isPluginAvailable = vi.hoisted(() => vi.fn(() => true))

vi.mock('@capacitor/core', () => ({ Capacitor: { isPluginAvailable } }))
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: plugin }))

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 24, 4) })
})

afterEach(() => vi.useRealTimers())

describe('reminderTimes', () => {
  const timingsFor = (date) => ({ Fajr: new Date(date.getFullYear(), date.getMonth(), date.getDate(), 5) })
  const times = (options) => reminderTimes({ reminder: 'Fajr', today: '2026-12-24', timingsFor, ...options })

  it('reminds a little after the prayer, two weeks ahead', () => {
    expect(times()).toHaveLength(14)
    expect(times()[0]).toEqual(new Date(2026, 11, 24, 5, 20))
    expect(times().at(-1)).toEqual(new Date(2027, 0, 6, 5, 20))
  })

  it('starts tomorrow once the item is done or the time has passed', () => {
    const tomorrow = new Date(2026, 11, 25, 5, 20)
    expect(times({ skipToday: true })[0]).toEqual(tomorrow)

    vi.setSystemTime(new Date(2026, 11, 24, 9))
    expect(times()[0]).toEqual(tomorrow)
  })

  it('reminds at a chosen time of day', () => {
    expect(times({ reminder: '21:30' })[0]).toEqual(new Date(2026, 11, 24, 21, 30))
  })

  it('reminds on the days of the item only', () => {
    expect(times({ days: [5] })).toEqual([new Date(2026, 11, 25, 5, 20), new Date(2027, 0, 1, 5, 20)])
  })

  it('leaves out a day with no such prayer time', () => {
    expect(times({ timingsFor: () => ({ Fajr: new Date(NaN) }) })).toEqual([])
  })
})

describe('startWirdReminders', () => {
  const router = { push: vi.fn(async () => {}) }
  const scheduled = () => plugin.schedule.mock.lastCall[0].notifications
  const settle = () => vi.advanceTimersByTimeAsync(500)

  let wird
  let scope

  async function start() {
    scope.run(() => startWirdReminders(router))
    await settle()
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    scope = effectScope()
    wird = useWirdStore()
    wird.setTarget('morning', 1)
    wird.reminders.morning = '06:00'
  })

  afterEach(() => {
    scope.stop()
    localStorage.clear()
  })

  it('replaces the earlier reminders without asking for exact alarms', async () => {
    await start()

    expect(plugin.cancelAll).toHaveBeenCalledOnce()
    expect(scheduled()).toHaveLength(14)
    expect(scheduled().every((notification) => notification.isExactNotification === false)).toBe(true)
  })

  it('schedules nothing once the reminder is turned off', async () => {
    await start()
    wird.reminders.morning = ''
    await settle()

    expect(plugin.cancelAll).toHaveBeenCalledTimes(2)
    expect(plugin.schedule).toHaveBeenCalledOnce()
  })

  it('goes by the usual time of a prayer until the location is known', async () => {
    const usualFajr = new Date(2026, 11, 24, 6)
    wird.reminders.morning = 'Fajr'
    await start()
    expect(scheduled()[0].schedule.at).toEqual(usualFajr)

    Object.assign(usePrayersStore(), { latitude: 30.04, longitude: 31.23 })
    await settle()
    expect(scheduled()[0].schedule.at).not.toEqual(usualFajr)
  })

  it('never asks for the permission itself, and schedules once it is given', async () => {
    plugin.checkPermissions.mockResolvedValueOnce({ display: 'denied' })
    await start()
    expect(plugin.schedule).not.toHaveBeenCalled()
    expect(plugin.requestPermissions).not.toHaveBeenCalled()

    plugin.requestPermissions.mockResolvedValueOnce({ display: 'granted' })
    await askToRemind()
    await settle()
    expect(scheduled()).toHaveLength(14)
  })

  it('schedules on Android 7 too, which has no channels', async () => {
    plugin.createChannel.mockRejectedValueOnce(new Error('unavailable'))
    await start()

    expect(plugin.schedule).toHaveBeenCalledOnce()
  })

  it('gives each item its own reminder, and one to those that share a time', async () => {
    Object.assign(wird.targets, { quran: 5, evening: 1, istighfar: 1 })
    Object.assign(wird.reminders, { quran: '21:00', evening: '21:00' })
    await start()

    expect(new Set(scheduled().map(({ title }) => title))).toEqual(
      new Set(['أذكار الصباح', 'ورد القرآن، أذكار المساء']),
    )
  })

  it('leaves out today once the item is done, and schedules nothing again while it is counted', async () => {
    wird.setTarget('istighfar', 10)
    wird.reminders = { istighfar: '21:00' }
    await start()

    wird.setProgress('istighfar', 5)
    await settle()
    expect(plugin.schedule).toHaveBeenCalledOnce()

    wird.setProgress('istighfar', 10)
    await settle()
    expect(scheduled()).toHaveLength(13)
  })

  it('opens what a tapped reminder is for', async () => {
    await start()
    const [event, onTap] = plugin.addListener.mock.lastCall
    expect(event).toBe('localNotificationActionPerformed')

    onTap({ notification: scheduled()[0] })
    expect(router.push).toHaveBeenLastCalledWith({ name: 'azkar-category', params: { category: 'morning' } })
    onTap({ notification: { extra: { id: null } } })
    expect(router.push).toHaveBeenLastCalledWith({ name: 'wird' })
  })

  it('does nothing in an app version without the plugin', async () => {
    isPluginAvailable.mockReturnValueOnce(false)
    await start()

    expect(plugin.addListener).not.toHaveBeenCalled()
    expect(plugin.cancelAll).not.toHaveBeenCalled()
  })
})
