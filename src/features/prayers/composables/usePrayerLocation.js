import { toast } from 'vue-sonner'
import { usePrayersStore } from '@/features/prayers/store'
import { LOCATION_ERRORS } from '@/shared/utils/geolocation'

const errorMessage = (code) => {
  if (code === 1) return `${LOCATION_ERRORS[1]}. يمكنك تفعيله من إعدادات المتصفح.`
  return `${LOCATION_ERRORS[code] ?? 'حدث خطأ أثناء تحديد الموقع'}. يمكنك المحاولة مرة أخرى.`
}

export function usePrayerLocation() {
  const store = usePrayersStore()

  async function detect() {
    const result = await store.detect()

    if (result.ok) {
      toast.success('تم تحديد الموقع بنجاح.')
    } else {
      toast.error(errorMessage(result.code))
    }

    return result
  }

  return { detect }
}
