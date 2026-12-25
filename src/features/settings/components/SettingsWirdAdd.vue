<script setup>
import { computed, ref } from 'vue'
import { useOnline } from '@vueuse/core'
import { IconPlus, IconSearch } from '@tabler/icons-vue'
import { fetchCategory } from '@/features/azkar/api'
import { useAsyncData } from '@/features/azkar/composables/useAsyncData'
import surahs from '@/features/quran/data/surahs.js'
import { plainSurahName } from '@/features/quran/lib/mushaf'
import { AZKAR } from '@/features/wird/data/items'
import { useSearch } from '@/shared/composables/useSearch'
import ErrorState from '@/shared/ui/ErrorState.vue'
import LoadingState from '@/shared/ui/LoadingState.vue'
import OfflineState from '@/shared/ui/OfflineState.vue'
import { normalize } from '@/shared/utils/arabic'

const emit = defineEmits(['add'])

const SURAHS = surahs.map(({ id }) => ({ id: `surah-${id}`, name: `سورة ${plainSurahName(id)}`, surah: id }))

// Where the dhikrs people repeat every day are found; any other can be typed.
const CATEGORIES = ['tasabeeh', ...AZKAR.map(({ id }) => id), 'forgiveness-repentance']

const online = useOnline()
const { data: categories, error, pending, execute } = useAsyncData(() => Promise.all(CATEGORIES.map(fetchCategory)))

// Some are in more than one category, with small differences in their vowels.
const dhikrs = computed(() => {
  const all = categories.value?.flatMap(({ content }) => content) ?? []
  return [...new Map(all.map(({ text }) => [normalize(text), { name: text, text }])).values()]
})

const search = ref('')
const typed = computed(() => search.value.trim())
// The surahs are too many to scroll past, so they wait for a search.
const items = computed(() => [...AZKAR, ...(typed.value ? SURAHS : []), ...dhikrs.value])
const { filtered } = useSearch(items, ['name'], search)
const isListed = computed(() => filtered.value.some(({ name }) => normalize(name) === normalize(typed.value)))
</script>

<template>
  <div class="add-item d-flex flex-column">
    <div class="px-3 pt-1 pb-2">
      <div class="search-field">
        <IconSearch class="search-field__icon" size="1.15rem" aria-hidden="true" />
        <input
          v-model="search"
          type="text"
          class="form-control search-field__input"
          placeholder="ابحث عن سورة أو ذكر، أو اكتبه"
          aria-label="ابحث عن سورة أو ذكر، أو اكتبه"
        />
      </div>
    </div>

    <ul class="bottom-sheet-list overflow-y-auto">
      <li v-for="item in filtered" :key="item.name">
        <button type="button" class="bottom-sheet-item" @click="emit('add', item)">
          <span class="text-truncate">{{ item.name }}</span>
        </button>
      </li>
      <li v-if="typed && !isListed">
        <button type="button" class="bottom-sheet-item" @click="emit('add', { name: typed, text: typed })">
          <IconPlus size="20" aria-hidden="true" />
          <span class="text-truncate">إضافة ذكر «{{ typed }}»</span>
        </button>
      </li>
    </ul>

    <LoadingState v-if="pending" message="جاري تحميل الأذكار..." />
    <template v-else-if="error">
      <OfflineState v-if="!online" :retry="execute" />
      <ErrorState v-else :retry="execute" />
    </template>
  </div>
</template>

<style scoped>
/* A fixed height, so the sheet doesn't jump as the results change. */
.add-item {
  height: min(70dvh, 36rem);
}
</style>
