import { computed, toValue } from 'vue'
import { formatDate } from '@vueuse/core'
import { usePrayersStore } from '@/features/prayers/store'
import { calculatePrayerTimes } from '@/features/prayers/lib/prayerTimes'
import { isCoordinate } from '@/features/prayers/lib/coordinates'

const dayBefore = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1)

// The times of the day whose prayers are running. Isha can fall after midnight (Helsinki in June), and until it
// does that day is still yesterday.
export function usePrayerDay(now, latitude, longitude) {
  const store = usePrayersStore()

  const hasCoords = computed(() => isCoordinate(toValue(latitude)) && isCoordinate(toValue(longitude)))

  const timingsFor = (date) =>
    calculatePrayerTimes({
      latitude: toValue(latitude),
      longitude: toValue(longitude),
      date,
      ...store.calculationSettings,
    })

  // A local-date string only changes at midnight, so the times are recomputed once a day.
  const today = computed(() => formatDate(toValue(now), 'YYYY-MM-DD'))
  const todayDate = computed(() => new Date(`${today.value}T00:00:00`))

  const lastIsha = computed(() =>
    hasCoords.value ? new Date(timingsFor(dayBefore(todayDate.value)).Isha).getTime() : null,
  )
  const beforeLastIsha = computed(() => toValue(now).getTime() < lastIsha.value)
  const date = computed(() => (beforeLastIsha.value ? dayBefore(todayDate.value) : todayDate.value))

  const timings = computed(() => (hasCoords.value ? timingsFor(date.value) : null))

  return { hasCoords, todayDate, date, timings, timingsFor }
}
