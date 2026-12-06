import { afterEach, describe, expect, it } from 'vitest'
import { installMushafPalettes, mushafPaletteCss, tajweedTextCss } from './mushafPalettes'

const rule = (css, name) => css.split('\n').find((line) => line.startsWith(`@font-palette-values ${name} `))

describe('mushafPalettes', () => {
  afterEach(() => document.getElementById('mushaf-palettes')?.remove())

  it('names every page font in each palette', () => {
    const css = mushafPaletteCss()
    for (const name of [
      '--mushaf-plain-light',
      '--mushaf-plain-dark',
      '--mushaf-tajweed-light',
      '--mushaf-tajweed-dark',
    ]) {
      const families = rule(css, name)
        .match(/font-family: ([^;]+);/)[1]
        .split(', ')
      expect(families).toHaveLength(604)
      expect(families[0]).toBe('mushaf-p1')
      expect(families.at(-1)).toBe('mushaf-p604')
    }
  })

  it('inks the plain palette and hides the ayah marker fills and tajweed outlines', () => {
    const plain = rule(mushafPaletteCss(), '--mushaf-plain-light')
    expect(plain).toContain('0 #212529, 1 #212529')
    expect(plain).toContain('11 transparent, 12 transparent, 13 #212529, 14 transparent, 15 #212529;')
  })

  it('keeps the tajweed colours of the scheme and inks the letters, ayah numbers and outlines', () => {
    const dark = rule(mushafPaletteCss(), '--mushaf-tajweed-dark')
    expect(dark).toContain('base-palette: 1;')
    expect(dark).toContain('override-colors: 0 #dee2e6, 13 #dee2e6, 14 #dee2e6;')
  })

  it('adds the palettes to the document once', () => {
    installMushafPalettes()
    installMushafPalettes()
    const styles = document.head.querySelectorAll('#mushaf-palettes')
    expect(styles).toHaveLength(1)
    expect(styles[0].textContent).toBe(`${mushafPaletteCss()}\n${tajweedTextCss()}`)
  })

  it("colours the text Mushafs' tajweed letters by scheme", () => {
    const css = tajweedTextCss()
    expect(css).toContain('.mushaf-tajweed-0 { color: #b50000; }')
    expect(css).toContain("[data-bs-theme='dark'] .mushaf-tajweed-0 { color: #e30000; }")
  })
})
