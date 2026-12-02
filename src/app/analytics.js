import { isNativeApp, pageUrl } from '@/shared/utils/platform'

const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID

let trackerPromise

const loadTracker = () => {
  if (trackerPromise || !measurementId) return trackerPromise

  trackerPromise = new Promise((resolve) => {
    window.dataLayer = window.dataLayer || []
    window.gtag = function () {
      window.dataLayer.push(arguments)
    }
    window.gtag('js', new Date())
    // The router reports every page view, the first included.
    window.gtag('config', measurementId, {
      send_page_view: false,
      // The app's pages are served from https://localhost, so they're reported under the site's address.
      ...(isNativeApp && { page_location: pageUrl() }),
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
  loadTracker()?.then((gtag) => {
    if (!gtag) return

    gtag('event', 'page_view', {
      page_path: path,
      page_location: pageUrl(path),
    })
  })
}
