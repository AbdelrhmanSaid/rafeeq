import { describe, expect, it } from 'vitest'
import { daysLabel, progressLabel, reminderLabel } from './labels'

describe('progressLabel', () => {
  it('names the amount before starting and once done', () => {
    const label = (progress, target) => progressLabel({ id: 'quran', progress, target })
    expect(label(0, 2)).toBe('صفحتان')
    expect(label(5, 5)).toBe('٥ صفحات')
    expect(label(7, 5)).toBe('٧ صفحات')
    expect(progressLabel({ id: 'istighfar', text: 'ذكر', progress: 0, target: 100 })).toBe('١٠٠ مرة')
  })

  it('tells how far a started one has got', () => {
    expect(progressLabel({ id: 'quran', progress: 3, target: 20 })).toBe('٣ من ٢٠')
  })

  it('has nothing to say about an item that is only done or not', () => {
    expect(progressLabel({ id: 'morning', progress: 0, target: 1 })).toBe('')
  })
})

describe('daysLabel', () => {
  it('names one day or two from Saturday on, and counts the more', () => {
    expect(daysLabel([5])).toBe('الجمعة')
    expect(daysLabel([4, 6])).toBe('السبت والخميس')
    expect(daysLabel([1, 3, 5])).toBe('٣ أيام في الأسبوع')
  })

  it('takes none of the days, or all of them, for every day', () => {
    expect(daysLabel()).toBe('كل يوم')
    expect(daysLabel([0, 1, 2, 3, 4, 5, 6])).toBe('كل يوم')
  })
})

describe('reminderLabel', () => {
  it('names the prayer, or the time on a 12-hour clock', () => {
    expect(reminderLabel('Fajr')).toBe('بعد الفجر')
    expect(reminderLabel('21:05')).toBe('٩:٠٥ م')
  })
})
