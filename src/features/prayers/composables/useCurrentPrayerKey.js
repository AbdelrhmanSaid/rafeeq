import { computed } from 'vue'
import { useNow } from '@vueuse/core'
import { usePrayersStore } from '@/features/prayers/store'
import { usePrayerDay } from '@/features/prayers/composables/usePrayerDay'
import { getNextPrayerKey, getPreviousPrayerKey } from '@/features/prayers/lib/prayerPhase'

// Before Fajr it is still the previous night's Isha.
export function useCurrentPrayerKey() {
  const store = usePrayersStore()
  const now = useNow({ interval: 60_000 })
  const { timings } = usePrayerDay(
    now,
    () => store.latitude,
    () => store.longitude,
  )

  return computed(() => {
    const next = getNextPrayerKey(now.value.getTime(), timings.value)
    return next ? getPreviousPrayerKey(next) : null
  })
}
