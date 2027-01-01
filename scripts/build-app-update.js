// Zips dist-app, minus the Mushaf fonts the apps have, into dist/app-update/ with latest.json: the app's live update.
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { zipSync } from 'fflate'
import { buildInfo } from './build-info.js'

// Raise to a Play release's versionCode when web code starts to need native code that release added.
const MIN_NATIVE_VERSION = 15
// The same for iOS: an App Store release's build number (CURRENT_PROJECT_VERSION).
const MIN_IOS_VERSION = 2

const SOURCE = 'dist-app'
const TARGET = join('dist', 'app-update')
// Packed in the apps and served from there by MainActivity and MainViewController.
const EXCLUDED = ['fonts/mushaf/']

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : [path]
  })
}

const entries = {}
for (const path of files(SOURCE).sort()) {
  const name = relative(SOURCE, path).split(sep).join('/')
  if (EXCLUDED.some((prefix) => name.startsWith(prefix))) continue
  // A fixed date, so the same files always make the same zip and checksum.
  entries[name] = [readFileSync(path), { mtime: new Date('2000-01-01T00:00:00Z') }]
}

if (!entries['index.html']) throw new Error(`${SOURCE}/index.html is missing: run \`vite build --mode native\` first`)

const zip = zipSync(entries, { level: 9 })
const { id, version } = buildInfo()
const latest = {
  bundleId: id,
  version,
  url: `${id}.zip`,
  checksum: createHash('sha256').update(zip).digest('hex'),
  minNativeVersion: MIN_NATIVE_VERSION,
  minIosVersion: MIN_IOS_VERSION,
}

rmSync(TARGET, { recursive: true, force: true })
mkdirSync(TARGET, { recursive: true })
writeFileSync(join(TARGET, latest.url), zip)
writeFileSync(join(TARGET, 'latest.json'), `${JSON.stringify(latest, null, 2)}\n`)

console.log(`app update ${id}: ${(zip.length / 1024 / 1024).toFixed(1)} MB, ${Object.keys(entries).length} files`)
