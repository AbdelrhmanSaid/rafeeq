import { describe, expect, it } from 'vitest'
import { pickUpdate } from './liveUpdate'

const latest = {
  bundleId: '200-bbbbbbb',
  version: 200,
  url: '200-bbbbbbb.zip',
  checksum: 'abc',
  minNativeVersion: 6,
  minIosVersion: 2,
}
const running = { id: '100-aaaaaaa', version: 100 }

describe('pickUpdate', () => {
  it('takes a later build the native shell can run', () => {
    expect(pickUpdate(latest, { running, nativeVersion: 6 })).toBe(latest)
  })

  it('skips the build already running, and older ones', () => {
    expect(pickUpdate(latest, { running: { id: latest.bundleId, version: 200 }, nativeVersion: 6 })).toBeNull()
    expect(pickUpdate(latest, { running: { id: '300-ccccccc', version: 300 }, nativeVersion: 6 })).toBeNull()
  })

  it('keeps a bundle that needs newer native code away from an older app', () => {
    expect(pickUpdate({ ...latest, minNativeVersion: 7 }, { running, nativeVersion: 6 })).toBeNull()
    expect(pickUpdate(latest, { running, nativeVersion: NaN })).toBeNull()
  })

  it('checks an iOS app against the iOS minimum', () => {
    expect(pickUpdate(latest, { running, nativeVersion: 2, ios: true })).toBe(latest)
    expect(pickUpdate(latest, { running, nativeVersion: 1, ios: true })).toBeNull()
  })

  it('keeps a bundle without an iOS minimum away from an iOS app', () => {
    expect(pickUpdate({ ...latest, minIosVersion: undefined }, { running, nativeVersion: 2, ios: true })).toBeNull()
  })

  it('never takes a bundle that was rolled back on this device', () => {
    expect(pickUpdate(latest, { running, nativeVersion: 6, blocked: [latest.bundleId] })).toBeNull()
  })

  it('ignores a missing or malformed latest.json', () => {
    expect(pickUpdate(null, { running, nativeVersion: 6 })).toBeNull()
    expect(pickUpdate({ ...latest, checksum: undefined }, { running, nativeVersion: 6 })).toBeNull()
    expect(pickUpdate({ ...latest, version: '200' }, { running, nativeVersion: 6 })).toBeNull()
  })
})
