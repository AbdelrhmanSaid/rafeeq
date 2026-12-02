import { STORAGE_KEYS } from '@/shared/constants/storageKeys'

const SETTINGS_BACKUP_APP = 'rafeeq'
const SETTINGS_BACKUP_VERSION = 1

const DYNAMIC_KEY_PREFIXES = [`${STORAGE_KEYS.azkarProgress}:`]
const MANAGED_KEYS = new Set(Object.values(STORAGE_KEYS))

function isManagedStorageKey(key) {
  return MANAGED_KEYS.has(key) || DYNAMIC_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))
}

export function listSettingsStorageKeys() {
  return Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
    .filter(Boolean)
    .filter(isManagedStorageKey)
    .sort()
}

export function serializeSettingsBackup() {
  const backup = {
    app: SETTINGS_BACKUP_APP,
    version: SETTINGS_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    settings: Object.fromEntries(listSettingsStorageKeys().map((key) => [key, localStorage.getItem(key)])),
  }

  return `${JSON.stringify(backup, null, 2)}\n`
}

export function parseSettingsBackup(fileContents) {
  const backup = JSON.parse(fileContents)

  if (
    backup?.app !== SETTINGS_BACKUP_APP ||
    backup?.version !== SETTINGS_BACKUP_VERSION ||
    !backup.settings ||
    typeof backup.settings !== 'object' ||
    Array.isArray(backup.settings)
  ) {
    throw new Error('INVALID_BACKUP')
  }

  const entries = Object.entries(backup.settings)

  if (entries.some(([key, value]) => !isManagedStorageKey(key) || typeof value !== 'string')) {
    throw new Error('INVALID_BACKUP')
  }

  return entries
}

export function restoreSettingsBackup(fileContents) {
  const entries = parseSettingsBackup(fileContents)

  for (const key of listSettingsStorageKeys()) {
    localStorage.removeItem(key)
  }

  for (const [key, value] of entries) {
    localStorage.setItem(key, value)
  }

  return { importedCount: entries.length }
}
