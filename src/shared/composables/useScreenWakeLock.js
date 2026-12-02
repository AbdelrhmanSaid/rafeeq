import { onMounted, onUnmounted } from 'vue'
import { useWakeLock } from '@vueuse/core'

// The Android WebView has no Screen Wake Lock API, so the app keeps the screen on natively.
const keepAwake = import.meta.env.MODE === 'native' ? () => import('@capacitor-community/keep-awake') : null

export function useScreenWakeLock() {
  if (keepAwake) {
    // Through the module: a promise resolved with a Capacitor plugin calls the plugin's missing then().
    onMounted(() =>
      keepAwake()
        .then(({ KeepAwake }) => KeepAwake.keepAwake())
        .catch(() => {}),
    )
    onUnmounted(() =>
      keepAwake()
        .then(({ KeepAwake }) => KeepAwake.allowSleep())
        .catch(() => {}),
    )
    return
  }

  const wakeLock = useWakeLock()

  onMounted(() => {
    if (wakeLock.isSupported.value) wakeLock.request('screen').catch(() => {})
  })
  onUnmounted(() => wakeLock.release().catch(() => {}))
}
