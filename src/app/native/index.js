import { App } from '@capacitor/app'
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { SplashScreen } from '@capacitor/splash-screen'
import { toRgbValue } from '@/shared/utils/css'
import { startLiveUpdates } from '@/app/native/liveUpdate'
import { startWirdReminders } from '@/features/wird/lib/reminders'

const APP_LINK_HOST = 'rafeeq.me'

// MainActivity.WindowColorsPlugin: the bar strips' colours where the WebView can't draw under the bars.
const WindowColors = registerPlugin('WindowColors')
// MainActivity.StatusBarMotionPlugin (from versionCode 11): slides the status bar on the page's timing.
const StatusBarMotion = registerPlugin('StatusBarMotion')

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

  // Back closes an open sheet, then walks the history; at the start it leaves the app without stopping audio.
  App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) history.back()
    else App.minimizeApp()
  })

  const launch = await App.getLaunchUrl().catch(() => null)
  const path = launch && pathOf(launch.url)
  if (path) await router.replace(path).catch(() => {})

  startWirdReminders(router)
}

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

// The bar icons follow the app's theme, not the phone's; the bars take the page's top and background colours.
export function setSystemBarsTheme(mode) {
  SystemBars.setStyle({ style: mode === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {})

  const top = toHex('var(--app-page-top-color)')
  const bottom = toHex(getComputedStyle(document.body).backgroundColor)
  if (top && bottom) WindowColors.set({ top, bottom }).catch(() => {})
}

// The app bar's own transitions (AppBar.vue): out in 0.25s ease-in, back in 0.3s on --app-ease-out.
const STATUS_BAR_MOTION = {
  hide: { duration: 250, easing: [0.42, 0, 1, 1] },
  show: { duration: 300, easing: [0.23, 1, 0.32, 1] },
}

// The reader slides the status bar away with its own bars; app versions without StatusBarMotion fade it.
export function setStatusBarHidden(hidden) {
  if (Capacitor.isPluginAvailable('StatusBarMotion')) {
    StatusBarMotion.setHidden({ hidden, ...STATUS_BAR_MOTION[hidden ? 'hide' : 'show'] }).catch(() => {})
    return
  }

  const options = { bar: SystemBarType.StatusBar }
  ;(hidden ? SystemBars.hide(options) : SystemBars.show(options)).catch(() => {})
}
