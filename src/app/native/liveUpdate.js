import { LiveUpdate } from '@capawesome/capacitor-live-update'
import { appBuild, PUBLIC_ORIGIN } from '@/shared/utils/platform'

// Published by every web deploy (scripts/build-app-update.js); bundle URLs in it are relative to it.
export const LATEST_URL = `${PUBLIC_ORIGIN}/app-update/latest.json`

// Bundles that were rolled back on this device are never applied again.
const BLOCKED_KEY = 'live-update-blocked'

function readBlocked() {
  try {
    const list = JSON.parse(localStorage.getItem(BLOCKED_KEY))
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function block(bundleId) {
  const list = readBlocked()
  if (!list.includes(bundleId)) localStorage.setItem(BLOCKED_KEY, JSON.stringify([...list, bundleId].slice(-20)))
}

// The published bundle, if this app should take it: a later build, not blocked, and one this native shell can run.
export function pickUpdate(latest, { running, nativeVersion, blocked = [] }) {
  if (!latest || typeof latest.bundleId !== 'string' || typeof latest.url !== 'string') return null
  if (typeof latest.checksum !== 'string' || !Number.isFinite(latest.version)) return null
  if (!(nativeVersion >= (latest.minNativeVersion ?? 0))) return null
  if (latest.version <= running.version || blocked.includes(latest.bundleId)) return null
  return latest
}

async function fetchLatest() {
  const response = await fetch(LATEST_URL, { cache: 'no-store' })
  return response.ok ? response.json() : null
}

// Confirms this bundle started (else the plugin rolls back to the APK's after 10 s), then fetches a newer
// bundle in the background for the next start. The Mushaf fonts aren't in bundles: the APK serves them.
export async function startLiveUpdates() {
  const { rollback, previousBundleId } = await LiveUpdate.ready()
  if (rollback && previousBundleId) block(previousBundleId)

  const [latest, { versionCode }] = await Promise.all([fetchLatest(), LiveUpdate.getVersionCode()])
  const update = pickUpdate(latest, { running: appBuild, nativeVersion: Number(versionCode), blocked: readBlocked() })
  if (!update) return

  const { bundleId: next } = await LiveUpdate.getNextBundle()
  if (next === update.bundleId) return

  const { bundleIds } = await LiveUpdate.getDownloadedBundles()
  if (!bundleIds.includes(update.bundleId)) {
    await LiveUpdate.downloadBundle({
      url: new URL(update.url, LATEST_URL).href,
      bundleId: update.bundleId,
      checksum: update.checksum,
    })
  }
  await LiveUpdate.setNextBundle({ bundleId: update.bundleId })
}
