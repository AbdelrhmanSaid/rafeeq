import { isNativeApp, PUBLIC_ORIGIN, publicUrl } from '@/shared/utils/platform'

const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID

// The app's pages are served from https://localhost, so they're reported under the site's address.
const origin = () => (isNativeApp ? PUBLIC_ORIGIN : window.location.origin)
const currentUrl = () => (isNativeApp ? publicUrl() : window.location.href)

let trackerPromise

const isBrowser = typeof window !== 'undefined'

const loadTracker = () => {
  if (trackerPromise || !isBrowser || !measurementId) return trackerPromise

  const existingScript = document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${measurementId}"]`)

  if (existingScript && typeof window.gtag === 'function') {
    trackerPromise = Promise.resolve(window.gtag)
    return trackerPromise
  }

  trackerPromise = new Promise((resolve) => {
    window.dataLayer = window.dataLayer || []
    window.gtag = function () {
      window.dataLayer.push(arguments)
    }
    window.gtag('js', new Date())
    // The router reports every page view, the first included.
    window.gtag('config', measurementId, {
      send_page_view: false,
      ...(isNativeApp && { page_location: currentUrl() }),
    })

    const script = document.createElement('script')
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`
    script.async = true
    script.onload = () => resolve(window.gtag)
    script.onerror = () => resolve(undefined)

    document.head.appendChild(script)
  })

  return trackerPromise
}

export const trackPageview = (path) => {
  const tracker = loadTracker()

  tracker?.then((gtag) => {
    if (!gtag) return

    const url = path ? new URL(path, origin()).toString() : currentUrl()

    gtag('event', 'page_view', {
      page_path: path || window.location.pathname,
      page_location: url,
    })
  })
}
