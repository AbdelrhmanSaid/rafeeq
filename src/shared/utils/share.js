import { toast } from 'vue-sonner'
import { isNativeApp, publicUrl } from '@/shared/utils/platform'

// The Android WebView has no navigator.share, so the app opens the system share sheet natively.
export const canShare = () => isNativeApp || typeof navigator.share === 'function'

// Rejects with an AbortError when the share sheet is dismissed.
export async function share(data) {
  // Inline, not isNativeApp, so the web build drops the plugin chunk entirely.
  if (import.meta.env.MODE !== 'native') return navigator.share(data)

  const { Share } = await import('@capacitor/share')
  try {
    await Share.share(data)
  } catch (error) {
    if (/cancel/i.test(error?.message ?? '')) throw new DOMException('Share canceled', 'AbortError')
    throw error
  }
}

export async function sharePage(title) {
  const data = {
    title,
    text: title,
    // In the app the address is https://localhost/…, which means nothing to whoever receives it.
    url: isNativeApp ? publicUrl() : window.location.href,
  }

  if (canShare()) {
    try {
      await share(data)
    } catch {}
    return
  }

  try {
    await navigator.clipboard.writeText(data.url)
    toast.success('تم نسخ الرابط')
  } catch {
    toast.error('حدث خطأ أثناء نسخ الرابط')
  }
}
