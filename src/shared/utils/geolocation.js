export const LOCATION_ERRORS = {
  1: 'تم رفض إذن الوصول للموقع',
  2: 'الموقع غير متاح حالياً',
  3: 'فشل في تحديد الموقع',
}

// The plugin's errors, as the codes GeolocationPositionError uses: 1 denied, 2 unavailable, 3 timed out.
const NATIVE_ERROR_CODES = {
  'OS-PLUG-GLOC-0002': 2,
  'OS-PLUG-GLOC-0003': 1,
  'OS-PLUG-GLOC-0007': 2,
  'OS-PLUG-GLOC-0008': 1,
  'OS-PLUG-GLOC-0009': 2,
  'OS-PLUG-GLOC-0017': 2,
  'OS-PLUG-GLOC-0010': 3,
}

// The plugin can overrun its own timeout; this counts from the tap, permission dialogs included.
const NATIVE_DEADLINE = 60000

// Low accuracy can wait a minute or more right after location is turned on; high accuracy answers in seconds.
const NATIVE_DEFAULTS = { enableHighAccuracy: true, timeout: 15000 }

const timedOut = () => Object.assign(new Error('Location timed out'), { code: 3 })

// The plugin asks Android to turn location on, where the WebView would wait for a fix, and fails at once on a no.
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
