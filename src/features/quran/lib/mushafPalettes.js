import { PAGE_COUNT, pageFontFamily } from '@/features/quran/lib/mushaf'
import tajweedColors from '@/features/quran/data/tajweed.js'

// Inks are Bootstrap's body colours, which a font palette can't read from a custom property.
const SCHEMES = [
  { scheme: 'light', ink: '#212529', basePalette: 0 },
  { scheme: 'dark', ink: '#dee2e6', basePalette: 1 },
]

// The page fonts draw letters in palette entry 0, the ayah number in 13, the ayah marker's fills in 11 and 12,
// and tajweed outlines around some marks in 14.
const PALETTE_SIZE = 16
const INK_ENTRIES = [0, 13, 14]
const PLAIN_HIDDEN_ENTRIES = [11, 12, 14]

const STYLE_ID = 'mushaf-palettes'

const colors = (entries, colorOf) => entries.map((entry) => `${entry} ${colorOf(entry)}`).join(', ')

export function mushafPaletteCss() {
  const families = Array.from({ length: PAGE_COUNT }, (_, i) => pageFontFamily(i + 1)).join(', ')
  const allEntries = Array.from({ length: PALETTE_SIZE }, (_, entry) => entry)

  return SCHEMES.flatMap(({ scheme, ink, basePalette }) => [
    `@font-palette-values --mushaf-tajweed-${scheme} { font-family: ${families}; base-palette: ${basePalette}; ` +
      `override-colors: ${colors(INK_ENTRIES, () => ink)}; }`,
    `@font-palette-values --mushaf-plain-${scheme} { font-family: ${families}; ` +
      `override-colors: ${colors(allEntries, (entry) => (PLAIN_HIDDEN_ENTRIES.includes(entry) ? 'transparent' : ink))}; }`,
  ]).join('\n')
}

// The text Mushafs colour their tajweed letters with the page fonts' colours.
export const tajweedTextCss = () =>
  tajweedColors
    .flatMap(({ light, dark }, rule) => [
      `.mushaf-tajweed-${rule} { color: ${light}; }`,
      `[data-bs-theme='dark'] .mushaf-tajweed-${rule} { color: ${dark}; }`,
    ])
    .join('\n')

// Added at runtime: Lightning CSS drops a font-family list from @font-palette-values when it minifies.
export function installMushafPalettes() {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `${mushafPaletteCss()}\n${tajweedTextCss()}`
  document.head.append(style)
}
