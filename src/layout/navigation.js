import {
  IconSmartHome,
  IconBook,
  IconSparkles,
  IconBroadcast,
  IconCompass,
  IconCoins,
  IconAbacus,
  IconLayoutGrid,
  IconListCheck,
} from '@tabler/icons-vue'
import { useQuranStore } from '@/features/quran/store'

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
    to: () => useQuranStore().lastPageRoute,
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
    name: 'wird',
    label: 'وردي',
    icon: IconListCheck,
    menus: ['more'],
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
