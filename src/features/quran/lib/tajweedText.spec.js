import { describe, expect, it } from 'vitest'
import { tajweedParts } from './tajweedText'

describe('tajweedParts', () => {
  it('colours only the letters a rule covers', () => {
    expect(
      tajweedParts('وَٱلۡفَجۡرِ ١', [
        [2, 1, 7],
        [7, 2, 6],
      ]),
    ).toEqual([
      { text: 'وَ', rule: null },
      { text: 'ٱ', rule: 7 },
      { text: 'لۡفَ', rule: null },
      { text: 'جۡ', rule: 6 },
      { text: 'رِ ١', rule: null },
    ])
  })

  it('keeps a line without rules whole', () => {
    expect(tajweedParts('وَلَيَالٍ عَشۡرٖ ٢')).toEqual([{ text: 'وَلَيَالٍ عَشۡرٖ ٢', rule: null }])
  })
})
