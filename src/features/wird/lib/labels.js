import { countLabel } from '@/shared/utils/countLabel'
import { toArabicNumerals } from '@/shared/utils/arabic'
import { repeatLabel } from '@/features/azkar/lib/repeatLabel'
import { QURAN } from '@/features/wird/data/items'

const PAGES = { one: 'صفحة واحدة', two: 'صفحتان', few: 'صفحات', many: 'صفحة', other: 'صفحة' }

export const WEEK = [
  { day: 6, name: 'السبت', initial: 'س' },
  { day: 0, name: 'الأحد', initial: 'ح' },
  { day: 1, name: 'الاثنين', initial: 'ن' },
  { day: 2, name: 'الثلاثاء', initial: 'ث' },
  { day: 3, name: 'الأربعاء', initial: 'ر' },
  { day: 4, name: 'الخميس', initial: 'خ' },
  { day: 5, name: 'الجمعة', initial: 'ج' },
]

export const PRAYER_REMINDERS = {
  Fajr: 'بعد الفجر',
  Dhuhr: 'بعد الظهر',
  Asr: 'بعد العصر',
  Maghrib: 'بعد المغرب',
  Isha: 'بعد العشاء',
}

const time = new Intl.DateTimeFormat('ar-EG', { timeStyle: 'short' })
const date = new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long' })

export const reminderLabel = (reminder) => PRAYER_REMINDERS[reminder] ?? time.format(new Date(`2000-01-01T${reminder}`))

export const dateLabel = (day) => date.format(day)

// "كل يوم", "الجمعة", "الاثنين والخميس", "٣ أيام في الأسبوع".
export function daysLabel(days = []) {
  const names = WEEK.filter(({ day }) => days.includes(day)).map(({ name }) => name)
  if (!names.length || names.length === 7) return 'كل يوم'
  return names.length > 2 ? `${toArabicNumerals(names.length)} أيام في الأسبوع` : names.join(' و')
}

export function amountLabel({ id, text }, amount) {
  if (id === QURAN.id) return countLabel(amount, PAGES)
  return text ? repeatLabel(amount) : ''
}

// "٥ صفحات" before starting and once done, "٣ من ٥" on the way.
export function progressLabel(item) {
  const { progress, target } = item
  if (progress > 0 && progress < target) return toArabicNumerals(`${progress} من ${target}`)
  return amountLabel(item, Math.max(progress, target))
}
