import { onBeforeUnmount, onMounted, reactive, watch } from 'vue'

export const chrome = reactive({
  overlay: false,
  hidden: false,
})

// Inline, not isNativeApp, so the web build drops the native chunk entirely.
const setStatusBarHidden =
  import.meta.env.MODE === 'native'
    ? (hidden) => import('@/app/native').then((native) => native.setStatusBarHidden(hidden))
    : null

export function useImmersiveChrome() {
  // In the app the phone's status bar hides and shows with the bars.
  const stopStatusBar = setStatusBarHidden ? watch(() => chrome.hidden, setStatusBarHidden) : null

  onMounted(() => {
    chrome.overlay = true
    chrome.hidden = false
    document.documentElement.classList.add('is-immersive')
  })

  onBeforeUnmount(() => {
    stopStatusBar?.()
    if (chrome.hidden) setStatusBarHidden?.(false)
    chrome.overlay = false
    chrome.hidden = false
    document.documentElement.classList.remove('is-immersive')
  })

  return {
    toggle: () => (chrome.hidden = !chrome.hidden),
  }
}
