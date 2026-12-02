import { describe, expect, it } from 'vitest'
import { clearMediaSession, mediaPlaying, setMediaPlaybackState } from './mediaSession'

describe('mediaPlaying', () => {
  it('is true only while playback is reported as playing', () => {
    setMediaPlaybackState('playing')
    expect(mediaPlaying.value).toBe(true)

    setMediaPlaybackState('paused')
    expect(mediaPlaying.value).toBe(false)
  })

  it('is false once the session is cleared', () => {
    setMediaPlaybackState('playing')
    clearMediaSession()

    expect(mediaPlaying.value).toBe(false)
  })
})
