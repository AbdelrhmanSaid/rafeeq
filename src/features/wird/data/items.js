import { dateOfDay } from '@/shared/utils/day'

export const QURAN = { id: 'quran', name: 'ورد القرآن' }

// Their ids are the azkar categories they open. `reminder` is the time suggested for them.
export const AZKAR = [
  { id: 'morning', name: 'أذكار الصباح', reminder: 'Fajr' },
  { id: 'evening', name: 'أذكار المساء', reminder: 'Asr' },
  { id: 'sleep', name: 'أذكار النوم', reminder: '22:00' },
  { id: 'prayer', name: 'أذكار الصلاة' },
]

const [MORNING, EVENING] = AZKAR

// Days are numbered as in Date's getDay.
export const EXAMPLES = [
  { id: 'surah-18', name: 'سورة الكهف', surah: 18, days: [5] },
  MORNING,
  EVENING,
  { id: 'istighfar', name: 'الاستغفار', text: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ' },
]

// What an item asks for in a day until it's changed: pages of the Quran, repeats of a dhikr, once for the rest.
export function startingTarget({ id, text }) {
  if (id === QURAN.id) return 2
  return text ? 100 : 1
}

// An item without days of its own is for every day.
export const isAskedOn = (day, days = []) => !days.length || days.includes(dateOfDay(day).getDay())
