<script setup>
import { useQuranStore } from '@/features/quran/store.js'
import SettingsToggle from '@/features/settings/components/SettingsToggle.vue'

const quranStore = useQuranStore()
</script>

<template>
  <SettingsToggle
    v-if="quranStore.hasTajweed"
    v-model="quranStore.tajweed"
    title="ألوان التجويد"
    description="تلوين أحكام التجويد في صفحات المصحف"
    label="ألوان التجويد"
  />
</template>
