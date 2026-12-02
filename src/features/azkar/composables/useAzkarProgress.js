import { computed, ref, toValue, watchEffect } from 'vue'
import { useLocalStorage, useNow } from '@vueuse/core'
import { STORAGE_KEYS } from '@/shared/constants/storageKeys'

const dayOf = (date) => date.toLocaleDateString('en-CA')

export const useAzkarProgress = (slug, persist = true) => {
  const fresh = () => ({ date: dayOf(new Date()), counts: {} })
  const state = persist
    ? useLocalStorage(() => `${STORAGE_KEYS.azkarProgress}:${toValue(slug)}`, fresh())
    : ref(fresh())

  const reset = () => {
    state.value = fresh()
  }

  // Watched, not read once: the page holds a wake lock and is often left open past midnight.
  const now = useNow({ interval: 60_000 })
  watchEffect(() => {
    if (state.value.date !== dayOf(now.value)) reset()
  })

  const counts = computed(() => state.value.counts)

  return { counts, reset }
}
