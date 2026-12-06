// Splits a line of a text Mushaf into parts, each in the colour of its tajweed rule (an index into data/tajweed.js).
export function tajweedParts(text, runs = []) {
  const parts = []
  let at = 0
  for (const [start, length, rule] of runs) {
    if (start > at) parts.push({ text: text.slice(at, start), rule: null })
    parts.push({ text: text.slice(start, start + length), rule })
    at = start + length
  }
  if (at < text.length) parts.push({ text: text.slice(at), rule: null })
  return parts
}
