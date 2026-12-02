import { describe, expect, it, vi } from 'vitest'
import { API } from '@/shared/constants/api'
import { ayahClip } from './useAyahRecitation'

const store = (rewaya, timings) => ({
  reciter: { id: 7, rewaya },
  surahAudioUrl: (surah) => `https://reciter.test/${String(surah).padStart(3, '0')}.mp3`,
  fetchAyahTimings: vi.fn(() => (timings instanceof Error ? Promise.reject(timings) : Promise.resolve(timings))),
})

// Al-Bayyina 4, ayah 6134 of the Quran.
const ayah = { number: 6134, surah: 98, numberInSurah: 4 }
const timings = [
  { ayah: 0, start_time: 0, end_time: 8319 },
  { ayah: 3, start_time: 53945, end_time: 61200 },
  { ayah: 4, start_time: 61200, end_time: 79850 },
]

describe('ayahClip', () => {
  it("cuts the configured reciter's surah recording to the ayah", async () => {
    const quran = store('حفص عن عاصم', timings)
    expect(await ayahClip(quran, ayah)).toEqual({ src: 'https://reciter.test/098.mp3', start: 61.2, end: 79.85 })
    expect(quran.fetchAyahTimings).toHaveBeenCalledWith(98)
  })

  it('plays the last ayah to the end of the recording when it has no end time', async () => {
    const quran = store('المصحف المجود', [{ ayah: 4, start_time: 61200, end_time: null }])
    expect(await ayahClip(quran, ayah)).toMatchObject({ start: 61.2, end: Infinity })
  })

  it("falls back to Alafasy's ayah file for other rewayat, or without timings", async () => {
    const alafasy = { src: `${API.ayahAudio}/6134.mp3`, start: 0, end: Infinity }
    expect(await ayahClip(store('ورش عن نافع', timings), ayah)).toEqual(alafasy)
    expect(await ayahClip(store('حفص عن عاصم', new Error('offline')), ayah)).toEqual(alafasy)
    expect(await ayahClip(store('حفص عن عاصم', [{ ayah: 1, start_time: 0 }]), ayah)).toEqual(alafasy)
  })
})
