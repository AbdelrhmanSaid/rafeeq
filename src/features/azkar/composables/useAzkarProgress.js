import { computed, ref, toValue, watchEffect } from 'vue'
import { useLocalStorage, useNow } from '@vueuse/core'
import { STORAGE_KEYS } from '@/shared/constants/storageKeys'
import { dayKey } from '@/shared/utils/day'

export const useAzkarProgress = (slug, persist = true) => {
  const fresh = () => ({ date: dayKey(), counts: {} })
  const state = persist
    ? useLocalStorage(() => `${STORAGE_KEYS.azkarProgress}:${toValue(slug)}`, fresh())
    : ref(fresh())

  const reset = () => {
    state.value = fresh()
  }

  const now = useNow({ interval: 60_000 })
  watchEffect(() => {
    if (state.value.date !== dayKey(now.value)) reset()
  })

  const counts = computed(() => state.value.counts)

  return { counts, reset }
}
