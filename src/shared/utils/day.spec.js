import { describe, expect, it } from 'vitest'
import { dayKey, shiftDay, timeOfDay } from './day'

describe('dayKey', () => {
  it('counts the hours before 2 a.m. for the evening before', () => {
    expect(dayKey(new Date(2026, 11, 25, 1, 59))).toBe('2026-12-24')
    expect(dayKey(new Date(2026, 11, 25, 2, 0))).toBe('2026-12-25')
    expect(dayKey(new Date(2027, 0, 1, 1, 0))).toBe('2026-12-31')
  })
})

describe('timeOfDay', () => {
  it('puts the hours after midnight at the end of the day', () => {
    expect(timeOfDay('2026-12-25', '21:30')).toEqual(new Date(2026, 11, 25, 21, 30))
    expect(timeOfDay('2026-12-25', '01:15')).toEqual(new Date(2026, 11, 26, 1, 15))
  })
})

describe('shiftDay', () => {
  it('crosses months and years both ways', () => {
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDay('2027-03-01', -1)).toBe('2027-02-28')
  })
})
