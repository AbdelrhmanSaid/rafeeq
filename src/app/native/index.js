import { App } from '@capacitor/app'
import { registerPlugin, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { SplashScreen } from '@capacitor/splash-screen'
import { toRgbValue } from '@/shared/utils/css'
import { startLiveUpdates } from './liveUpdate'

const APP_LINK_HOST = 'rafeeq.me'

// MainActivity.WindowColorsPlugin: the bar strips' colours where the WebView can't draw under the bars.
const WindowColors = registerPlugin('WindowColors')

// A rafeeq.me link or a launcher shortcut opens its page in the app.
function pathOf(url) {
  try {
    const { host, pathname, search, hash } = new URL(url)
    return host === APP_LINK_HOST ? pathname + search + hash : null
  } catch {
    return null
  }
}

// Before the app mounts, so a cold start from a link or shortcut opens on that page.
export async function startNativeApp(router) {
  App.addListener('appUrlOpen', ({ url }) => {
    const path = pathOf(url)
    if (path) router.push(path).catch(() => {})
  })

  // Back walks the history (closing an open sheet first: it holds its own entry); at the start it leaves the app,
  // the way Android's own apps do, without stopping the radio or a recitation.
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) history.back()
    else App.minimizeApp()
  })

  const launch = await App.getLaunchUrl().catch(() => null)
  const path = launch && pathOf(launch.url)
  if (path) await router.replace(path).catch(() => {})
}

// Once the first screen has painted.
export function onAppMounted() {
  requestAnimationFrame(() => SplashScreen.hide().catch(() => {}))
  startLiveUpdates().catch(() => {})
}

// toRgbValue resolves custom properties and color-mix(), and reads both rgb() and color(srgb …) results.
const toHex = (color) => {
  const rgb = toRgbValue(color)
  return rgb
    ? `#${rgb
        .split(', ')
        .map((channel) => Number(channel).toString(16).padStart(2, '0'))
        .join('')}`
    : null
}

// The bar icons follow the app's theme (not the phone's, as Chrome's do), and the bars sit on the app's colours:
// the page's top colour behind the status bar, its background behind the navigation bar.
export function setSystemBarsTheme(mode) {
  SystemBars.setStyle({ style: mode === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {})

  const top = toHex('var(--app-page-top-color)')
  const bottom = toHex(getComputedStyle(document.body).backgroundColor)
  if (top && bottom) WindowColors.set({ top, bottom }).catch(() => {})
}

// The Quran reader hides the status bar with its own bars; the navigation bar stays for back and home.
export function setStatusBarHidden(hidden) {
  const options = { bar: SystemBarType.StatusBar }
  ;(hidden ? SystemBars.hide(options) : SystemBars.show(options)).catch(() => {})
}
