import { execSync } from 'node:child_process'

// Builds of one commit share an id, so the app never downloads the bundle it already runs. Newer means a later commit.
export function buildInfo() {
  try {
    const [time, hash] = execSync('git log -1 --format=%ct-%h', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .trim()
      .split('-')
    return { id: `${time}-${hash}`, version: Number(time) }
  } catch {
    const time = Math.floor(Date.now() / 1000)
    return { id: String(time), version: time }
  }
}
