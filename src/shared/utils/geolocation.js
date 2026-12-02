// The plugin's errors, as the codes GeolocationPositionError uses: 1 denied, 2 unavailable, 3 timed out.
const NATIVE_ERROR_CODES = {
  'OS-PLUG-GLOC-0003': 1,
  'OS-PLUG-GLOC-0007': 2,
  'OS-PLUG-GLOC-0009': 2,
  'OS-PLUG-GLOC-0017': 2,
  'OS-PLUG-GLOC-0010': 3,
}

// The plugin doesn't always keep to its own timeout, so the app gives up after this and the button stops spinning.
// It counts from the tap, so it leaves time for the permission and turn-on-location dialogs too.
const NATIVE_DEADLINE = 60000

// A low-accuracy request has no GPS to fall back on, and right after location is turned on there's no recent
// position for it to use, so it can wait for a minute or more. High accuracy (as the Qibla already asks) answers in
// seconds.
const NATIVE_DEFAULTS = { enableHighAccuracy: true, timeout: 15000 }

const timedOut = () => Object.assign(new Error('Location timed out'), { code: 3 })

// In the app, the WebView waits for a fix while the phone's location is off. The plugin asks Android to turn it on
// (the dialog Chrome showed in the TWA) and fails at once if the user says no.
// The mode is checked inline (not through isNativeApp) so the web build drops the plugin chunk entirely.
async function nativePosition(options) {
  const { Geolocation } = await import('@capacitor/geolocation')
  let deadline
  try {
    return await Promise.race([
      Geolocation.getCurrentPosition({ ...NATIVE_DEFAULTS, ...options }),
      new Promise((_, reject) => {
        deadline = setTimeout(() => reject(timedOut()), NATIVE_DEADLINE)
      }),
    ])
  } catch (error) {
    // Our own deadline; the plugin's codes are strings.
    if (error?.code === 3) throw error
    throw Object.assign(new Error(error?.message ?? 'Location failed'), { code: NATIVE_ERROR_CODES[error?.code] })
  } finally {
    clearTimeout(deadline)
  }
}

export function getCurrentPosition(options = {}) {
  if (import.meta.env.MODE === 'native') return nativePosition(options)

  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported'))
      return
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, options)
  })
}
