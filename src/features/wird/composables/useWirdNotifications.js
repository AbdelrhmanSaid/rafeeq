import { watch } from 'vue'
import { useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { useWirdStore } from '@/features/wird/store'

// These screens show the tick themselves.
const TICKING_SCREENS = ['home', 'wird', 'wird-dhikr', 'settings-section']

export function useWirdNotifications() {
  const wird = useWirdStore()
  const route = useRoute()

  watch(
    () => wird.khatmas,
    (now, before) => now > before && toast.success('أتممت ختمة القرآن، تقبّل الله منك'),
  )

  watch(
    () => wird.items.filter((item) => item.done),
    (done, before) => {
      const finished = done.find(({ id }) => !before.some((item) => item.id === id))
      if (!finished) return
      if (wird.isComplete) toast.success('أتممت ورد اليوم، تقبّل الله منك')
      else if (!TICKING_SCREENS.includes(route.name)) toast.success(`أتممت ${finished.name}`)
    },
  )
}
