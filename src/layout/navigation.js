import {
  IconSmartHome,
  IconBook,
  IconSparkles,
  IconBroadcast,
  IconCompass,
  IconCoins,
  IconAbacus,
  IconLayoutGrid,
} from '@tabler/icons-vue'
import { useQuranStore } from '@/features/quran/store'
import { clampPage } from '@/features/quran/lib/mushaf'

export const navigation = [
  {
    name: 'home',
    label: 'الرئيسية',
    icon: IconSmartHome,
    menus: ['primary'],
  },
  {
    name: 'quran',
    label: 'القرآن',
    icon: IconBook,
    menus: ['primary'],
    to: () => ({ name: 'quran-page', params: { page: clampPage(useQuranStore().lastPage) } }),
  },
  {
    name: 'azkar',
    label: 'الأذكار',
    icon: IconSparkles,
    menus: ['primary'],
  },
  {
    name: 'radio',
    label: 'الإذاعة',
    icon: IconBroadcast,
    menus: ['primary'],
  },
  {
    name: 'more',
    label: 'المزيد',
    icon: IconLayoutGrid,
    menus: ['primary'],
  },
  {
    name: 'qibla',
    label: 'اتجاه القبلة',
    icon: IconCompass,
    menus: ['more'],
  },
  {
    name: 'zakat',
    label: 'حاسبة الزكاة',
    icon: IconCoins,
    menus: ['more'],
  },
  {
    name: 'sebha',
    label: 'السبحة الإلكترونية',
    icon: IconAbacus,
    menus: ['more'],
  },
]
