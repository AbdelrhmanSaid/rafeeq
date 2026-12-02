import { onScopeDispose, ref, toValue, watch } from 'vue'
import { toast } from 'vue-sonner'
import { API } from '@/shared/constants/api'
import { useQuranStore } from '@/features/quran/store'
import { useRadioStore } from '@/features/radio/store'
import { isHafsRecording } from '@/features/quran/lib/reciters'

// The configured reciter's surah recording, cut to the ayah by its timings (the Basmala, ayah 0, is left out).
// Timings only line up with Hafs recordings, as the Mushaf is Hafs, so other reciters play Alafasy's ayah files.
export async function ayahClip(quranStore, { number, surah, numberInSurah }) {
  if (isHafsRecording(quranStore.reciter)) {
    const timings = await quranStore.fetchAyahTimings(surah).catch(() => [])
    const timing = Array.isArray(timings) ? timings.find((t) => t.ayah === numberInSurah) : null
    if (Number.isFinite(timing?.start_time)) {
      const ends = Number.isFinite(timing.end_time) && timing.end_time > timing.start_time
      return {
        src: quranStore.surahAudioUrl(surah),
        start: timing.start_time / 1000,
        end: ends ? timing.end_time / 1000 : Infinity,
      }
    }
  }
  return { src: `${API.ayahAudio}/${number}.mp3`, start: 0, end: Infinity }
}

// Plays one ayah, `{ number, surah, numberInSurah }`, and stops at its end.
export function useAyahRecitation(ayah) {
  const quranStore = useQuranStore()
  const radioStore = useRadioStore()

  const audio = new Audio()
  audio.preload = 'auto'

  const playing = ref(false)
  const loading = ref(false)

  let clip = null
  let playId = 0
  let frame = 0

  const metadata = (src) =>
    new Promise((resolve, reject) => {
      const listening = new AbortController()
      const settle = (done) => () => {
        listening.abort()
        done()
      }
      audio.addEventListener('loadedmetadata', settle(resolve), { signal: listening.signal })
      audio.addEventListener(
        'error',
        settle(() => reject(new Error(`Failed to load ${src}`))),
        {
          signal: listening.signal,
        },
      )
      audio.src = src
    })

  async function play() {
    const target = toValue(ayah)
    if (!target) return
    const id = ++playId
    if (radioStore.station) radioStore.stop()
    loading.value = true
    try {
      if (!clip) {
        const next = await ayahClip(quranStore, target)
        if (id !== playId) return
        // Stepping within a surah keeps its recording loaded.
        if (audio.src !== next.src || audio.readyState < 1) await metadata(next.src)
        if (id !== playId) return
        clip = next
        audio.currentTime = clip.start
      } else if (audio.ended || audio.currentTime >= clip.end - 0.05) {
        audio.currentTime = clip.start
      }
      await audio.play()
      if (id === playId) playing.value = true
    } catch (error) {
      if (id !== playId) return
      playing.value = false
      clip = null
      if (error?.name !== 'AbortError') toast.error('تعذر تشغيل التلاوة، برجاء المحاولة مرة أخرى')
    } finally {
      if (id === playId) loading.value = false
    }
  }

  function pause() {
    playId++
    loading.value = false
    playing.value = false
    audio.pause()
  }

  const toggle = () => (playing.value || loading.value ? pause() : play())

  const reachedEnd = () => clip && audio.currentTime >= clip.end

  // timeupdate alone comes up to a quarter of a second late, well into the next ayah.
  function watchEnd() {
    frame = 0
    if (!playing.value) return
    if (reachedEnd()) return pause()
    frame = requestAnimationFrame(watchEnd)
  }
  watch(playing, (isPlaying) => {
    if (isPlaying && !frame) frame = requestAnimationFrame(watchEnd)
  })
  // Kept for background tabs, where animation frames stop.
  audio.addEventListener('timeupdate', () => playing.value && reachedEnd() && pause())
  audio.addEventListener('pause', () => (playing.value = false))

  watch([() => toValue(ayah), () => quranStore.currentReciter], () => {
    pause()
    clip = null
  })

  watch(
    () => radioStore.isPlaying,
    (radioPlaying) => radioPlaying && playing.value && pause(),
  )

  onScopeDispose(() => {
    playId++
    cancelAnimationFrame(frame)
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  })

  return { playing, loading, toggle }
}
