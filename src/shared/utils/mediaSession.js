import { ref } from 'vue'
import { isIosApp } from '@/shared/utils/platform'

const ARTWORK = [
  { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
  { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
]

// Clear missing actions so handlers from another audio surface cannot leak.
const ACTIONS = ['play', 'pause', 'stop', 'seekbackward', 'seekforward', 'seekto', 'previoustrack', 'nexttrack']

function session() {
  return typeof navigator !== 'undefined' && 'mediaSession' in navigator ? navigator.mediaSession : null
}

// On Android a native media session keeps audio playing in the background and shows the lock-screen controls. iOS's
// WebView has its own, and there the plugin never calls the handlers.
const nativeSession = import.meta.env.MODE === 'native' && !isIosApp ? import('@capgo/capacitor-media-session') : null

// The native side can't reach the app's own https://localhost files, so the artwork goes over as a data URL.
let nativeArtwork = null
function artworkDataUrl() {
  nativeArtwork ??= fetch(ARTWORK[1].src)
    .then((response) => response.blob())
    .then(
      (blob) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result)
          reader.onerror = reject
          reader.readAsDataURL(blob)
        }),
    )
    .catch(() => null)
  return nativeArtwork
}

// One call at a time, so a late metadata update can't land after the session was cleared.
let nativeQueue = Promise.resolve()
function onNative(run) {
  // The module, not the plugin: a promise resolved with a Capacitor plugin calls its missing then().
  nativeQueue = nativeQueue.then(() => nativeSession.then(({ MediaSession }) => run(MediaSession))).catch(() => {})
}

export function setMediaMetadata({ title, artist = '', album = 'رفيق' } = {}) {
  if (nativeSession) {
    onNative(async (s) => {
      const src = await artworkDataUrl()
      await s.setMetadata({ title, artist, album, artwork: src ? [{ src, sizes: '512x512', type: 'image/png' }] : [] })
    })
    return
  }
  const s = session()
  if (!s || typeof MediaMetadata === 'undefined') return
  s.metadata = new MediaMetadata({ title, artist, album, artwork: ARTWORK })
}

export function setMediaHandlers(handlers = {}) {
  if (nativeSession) {
    onNative((s) => Promise.all(ACTIONS.map((action) => s.setActionHandler({ action }, handlers[action] || null))))
    return
  }
  const s = session()
  if (!s) return
  for (const action of ACTIONS) {
    try {
      s.setActionHandler(action, handlers[action] || null)
    } catch {}
  }
}

export const mediaPlaying = ref(false)

export function setMediaPlaybackState(state) {
  mediaPlaying.value = state === 'playing'
  if (nativeSession) {
    onNative((s) => s.setPlaybackState({ playbackState: state }))
    return
  }
  const s = session()
  if (s) s.playbackState = state
}

export function clearMediaSession() {
  mediaPlaying.value = false
  if (nativeSession) {
    setMediaHandlers({})
    setMediaPlaybackState('none')
    return
  }
  const s = session()
  if (!s) return
  s.metadata = null
  setMediaHandlers({})
  s.playbackState = 'none'
}
