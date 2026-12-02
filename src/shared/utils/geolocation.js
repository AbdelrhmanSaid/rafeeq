// The plugin's errors, as the codes GeolocationPositionError uses: 1 denied, 2 unavailable, 3 timed out.
const NATIVE_ERROR_CODES = {
  'OS-PLUG-GLOC-0003': 1,
  'OS-PLUG-GLOC-0007': 2,
  'OS-PLUG-GLOC-0009': 2,
  'OS-PLUG-GLOC-0017': 2,
  'OS-PLUG-GLOC-0010': 3,
}

// In the app, the WebView waits for a fix while the phone's location is off. The plugin asks Android to turn it on
// (the dialog Chrome showed in the TWA) and fails at once if the user says no.
// The mode is checked inline (not through isNativeApp) so the web build drops the plugin chunk entirely.
async function nativePosition(options) {
  const { Geolocation } = await import('@capacitor/geolocation')
  try {
    return await Geolocation.getCurrentPosition(options)
  } catch (error) {
    throw Object.assign(new Error(error?.message ?? 'Location failed'), { code: NATIVE_ERROR_CODES[error?.code] })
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
