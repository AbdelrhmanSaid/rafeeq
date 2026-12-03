import { normalize } from '@/shared/utils/arabic'

export function parseNumericQuery(query) {
  const digits = String(query ?? '')
    .trim()
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
  return /^\d+(?:\.\d+)?$/.test(digits) ? Number(digits) : null
}

export function isHadithSearchQuery(query) {
  if (parseNumericQuery(query) !== null) return true
  return normalize(query).length >= 2
}

export function searchIndexRows(rows, query) {
  const numeric = parseNumericQuery(query)
  if (numeric !== null) {
    const isInt = Number.isInteger(numeric)
    const matches = []
    for (const [chapter, number] of rows) {
      if (number === numeric || (isInt && Math.floor(number) === numeric)) {
        matches.push({ chapter, number })
      }
    }
    return matches
  }

  const normalized = normalize(query)
  if (!normalized) return []

  const tokens = normalized.split(' ').filter(Boolean)
  if (!tokens.length) return []

  const matches = []
  for (const [chapter, number, text] of rows) {
    if (tokens.every((token) => text.includes(token))) {
      matches.push({ chapter, number })
    }
  }
  return matches
}
