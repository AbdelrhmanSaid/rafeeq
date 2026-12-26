import { surahStartPage } from '@/features/quran/lib/mushaf'
import { QURAN } from '@/features/wird/data/items'

export function itemRoute({ id, text, surah }, wirdPage) {
  if (id === QURAN.id) return { name: 'quran-page', params: { page: wirdPage } }
  if (surah) return { name: 'quran-page', params: { page: surahStartPage(surah) } }
  if (text) return { name: 'wird-dhikr', params: { id } }
  return { name: 'azkar-category', params: { category: id } }
}
