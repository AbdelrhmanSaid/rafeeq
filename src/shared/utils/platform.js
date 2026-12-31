// Set at build time: `vite build --mode native` makes the Android and iOS apps' web layer.
export const isNativeApp = import.meta.env.MODE === 'native'

// The native shell injects Capacitor before the page's scripts run.
export const isIosApp = isNativeApp && globalThis.Capacitor?.getPlatform() === 'ios'

// The commit this web build came from; live updates compare it with the published bundle.
export const appBuild = typeof __APP_BUILD__ === 'undefined' ? { id: 'dev', version: 0 } : __APP_BUILD__

// The app's own pages are served from localhost, so links meant for others use the site's address.
export const PUBLIC_ORIGIN = 'https://rafeeq.me'

export const pageUrl = (path = location.pathname + location.search + location.hash) =>
  new URL(path, isNativeApp ? PUBLIC_ORIGIN : location.origin).href
