import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export function useBackNavigation() {
  const route = useRoute()
  const router = useRouter()

  const parent = computed(() => route.meta.parent)

  function goBack() {
    // A deep link has no entry to go back to; its parent replaces it, so the phone's back button doesn't return here.
    if (window.history.state?.back) {
      router.back()
    } else {
      router.replace({ name: parent.value })
    }
  }

  return { parent, goBack }
}
