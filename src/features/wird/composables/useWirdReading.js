import { useRouter } from 'vue-router'
import { useWirdStore } from '@/features/wird/store'
import { QURAN } from '@/features/wird/data/items'
import { toArabicNumerals } from '@/shared/utils/arabic'

export function useWirdReading(goToPage) {
  const wird = useWirdStore()
  const router = useRouter()

  // Of two readings on the same page, the one still to finish.
  function readingOn(page) {
    const readings = wird.items.filter(({ pages }) => pages?.includes(page))
    return readings.find(({ done }) => !done) ?? readings[0]
  }

  function noteOn(page) {
    const reading = readingOn(page)
    if (!reading) return ''
    if (reading.done) return `أتممت ${reading.name}`
    return toArabicNumerals(`${reading.name} ${reading.pages.indexOf(page) + 1} من ${reading.pages.length}`)
  }

  // Turning the last page completes the reading too, but the reader may well stop on it.
  function finishOn(page) {
    const reading = readingOn(page)
    if (!reading || reading.done || page !== reading.pages.at(-1)) return null
    return { label: `إتمام ${reading.name}`, isMain: true, onClick: () => wird.complete(reading.id) }
  }

  function statusOn(page) {
    const note = noteOn(page)
    if (note) return finishOn(page) ?? { label: note, onClick: () => router.push({ name: 'wird' }) }

    const quran = wird.items.find(({ id }) => id === QURAN.id)
    if (!quran || quran.done) return null
    return { label: `وردك في صفحة ${toArabicNumerals(wird.page)}`, onClick: () => goToPage(wird.page) }
  }

  return { noteOn, finishOn, statusOn }
}
