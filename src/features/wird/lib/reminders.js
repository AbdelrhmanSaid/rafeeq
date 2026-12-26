import { computed } from 'vue'
import { watchDebounced } from '@vueuse/core'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { usePrayerDay } from '@/features/prayers/composables/usePrayerDay'
import { usePrayersStore } from '@/features/prayers/store'
import { useWirdStore } from '@/features/wird/store'
import { isAskedOn } from '@/features/wird/data/items'
import { itemRoute } from '@/features/wird/lib/itemRoute'
import { dateOfDay, shiftDay, timeOfDay } from '@/shared/utils/day'

const CHANNEL = { id: 'wird', name: 'تذكير الورد' }
const DAYS_AHEAD = 14
const MINUTES_AFTER_PRAYER = 20
// Stand in for the prayers while the location is unknown.
const USUAL_TIMES = { Fajr: '06:00', Dhuhr: '13:00', Asr: '16:30', Maghrib: '19:00', Isha: '21:00' }

// App versions before 14 don't have the plugin.
export const canRemind = () => Capacitor.isPluginAvailable('LocalNotifications')

export async function askToRemind() {
  const wird = useWirdStore()
  const { display } = await LocalNotifications.requestPermissions()
  wird.canNotify = display === 'granted'
  return wird.canNotify
}

// A reminder is a prayer's key, or a time of day as "HH:MM".
export const isTimeOfDay = (reminder) => reminder.includes(':')

export function reminderTimes({ reminder, days, today, skipToday, timingsFor }) {
  const timeOn = (day) => {
    if (isTimeOfDay(reminder)) return timeOfDay(day, reminder)
    const time = new Date(timingsFor(dateOfDay(day))[reminder])
    time.setMinutes(time.getMinutes() + MINUTES_AFTER_PRAYER)
    return time
  }

  return Array.from({ length: DAYS_AHEAD }, (_, index) => shiftDay(today, index))
    .filter((day) => isAskedOn(day, days))
    .filter((day) => !(skipToday && day === today))
    .map(timeOn)
    .filter((time) => time > new Date())
}

// Not awaited: the phone runs the calls in order, and waiting would let another schedule in between.
function schedule(reminders) {
  LocalNotifications.cancelAll()
  if (!reminders.length) return

  // Android 7 has no channels and rejects this.
  LocalNotifications.createChannel(CHANNEL).catch(() => {})
  LocalNotifications.schedule({
    notifications: reminders.map(({ at, items }, index) => ({
      id: index + 1,
      channelId: CHANNEL.id,
      title: items.map(({ name }) => name).join('، '),
      body: 'حان وقت وردك، ولو بالقليل.',
      schedule: { at, allowWhileIdle: true },
      // An exact alarm sends the reader to a system settings screen to allow it.
      isExactNotification: false,
      extra: { id: items.length === 1 ? items[0].id : null },
    })),
  })
}

// Set two weeks ahead and renewed on every visit, so they stop by themselves for someone who has left.
export function startWirdReminders(router) {
  if (!canRemind()) return

  const wird = useWirdStore()
  const prayers = usePrayersStore()
  const { hasCoords, timingsFor } = usePrayerDay(
    new Date(),
    () => prayers.latitude,
    () => prayers.longitude,
  )

  LocalNotifications.checkPermissions().then(({ display }) => (wird.canNotify = display === 'granted'))
  LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const item = wird.catalog.find(({ id }) => id === notification.extra?.id)
    router.push(item ? itemRoute(item, wird.page) : { name: 'wird' }).catch(() => {})
  })

  // As text, so that counting a dhikr doesn't schedule everything again at every tap.
  const doneIds = computed(() =>
    wird.items
      .filter(({ done }) => done)
      .map(({ id }) => id)
      .join(),
  )

  function timesOf(item) {
    const chosen = wird.canNotify && wird.targets[item.id] > 0 && wird.reminders[item.id]
    if (!chosen) return []
    const reminder = hasCoords.value ? chosen : (USUAL_TIMES[chosen] ?? chosen)
    const skipToday = doneIds.value.split(',').includes(item.id)
    return reminderTimes({ reminder, days: item.days, today: wird.today, skipToday, timingsFor })
  }

  // One notification for the items that share a time, not several at once.
  const reminders = computed(() => {
    const itemsAt = new Map()
    for (const item of wird.catalog) {
      for (const at of timesOf(item)) itemsAt.set(+at, [...(itemsAt.get(+at) ?? []), item])
    }
    return [...itemsAt].map(([at, items]) => ({ at: new Date(at), items }))
  })

  watchDebounced(reminders, schedule, { debounce: 500, immediate: true })
}
