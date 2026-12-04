<script setup>
import { reactive } from 'vue'
import SearchableFavoritesList from '@/shared/ui/SearchableFavoritesList.vue'
import AyahSearchResults from '@/features/quran/components/AyahSearchResults.vue'
import surahs from '@/features/quran/data/surahs.js'
import { useAyahSearch } from '@/features/quran/composables/useAyahSearch'
import { formatAyahCount, surahName, surahStartPage } from '@/features/quran/lib/mushaf'
import { toArabicNumerals } from '@/shared/utils/arabic'
import { STORAGE_KEYS } from '@/shared/constants/storageKeys'

const search = defineModel('search', { type: String, default: '' })
const shown = defineModel('shown', { type: Number })
const ayat = reactive(useAyahSearch(search, shown))
</script>

<template>
  <SearchableFavoritesList
    v-model:search="search"
    :items="surahs"
    item-key="id"
    :favorites-key="STORAGE_KEYS.quranFavorites"
    placeholder="ابحث عن سورة أو آية"
    label="ابحث عن سورة أو آية"
    :item-label="(item) => surahName(item.id)"
    :hide-empty="ayat.isLoading || ayat.failed || ayat.total > 0"
  >
    <template #before-list="{ search: text }">
      <slot name="before-list" :search="text" />
    </template>

    <template #after-list>
      <AyahSearchResults :results="ayat" />
    </template>

    <template #favorites-title>
      <h2 class="list-title">السور المفضلة</h2>
    </template>

    <template #all-title>
      <h2 class="list-title">كل السور</h2>
    </template>

    <template #default="{ item }">
      <RouterLink
        :to="{ name: 'quran-page', params: { page: surahStartPage(item.id) } }"
        class="stretched-link text-decoration-none text-reset d-flex align-items-center gap-3 min-w-0 flex-grow-1"
      >
        <span class="list-index">{{ toArabicNumerals(item.id) }}</span>
        <span class="surah-name fw-medium text-truncate">{{ surahName(item.id) }}</span>
        <small class="surah-meta text-body-secondary">
          <span>{{ item.isMeccan ? 'مكية' : 'مدنية' }}</span>
          <span class="surah-meta__dot" aria-hidden="true"></span>
          <span>{{ formatAyahCount(item.numberOfAyahs) }}</span>
        </small>
      </RouterLink>
    </template>
  </SearchableFavoritesList>
</template>

<style lang="scss" scoped>
.surah-name {
  flex-shrink: 0;
  max-width: calc(100% - 2.75rem);
}

.surah-meta {
  display: block;
  min-width: 0;
  margin-inline-start: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* A drawn dot, since a "·" beside Arabic numerals reads as the digit zero (٠). */
.surah-meta__dot {
  display: inline-block;
  width: 3px;
  height: 3px;
  margin-inline: 0.375rem;
  border-radius: 50%;
  background: currentColor;
  vertical-align: middle;
}
</style>
