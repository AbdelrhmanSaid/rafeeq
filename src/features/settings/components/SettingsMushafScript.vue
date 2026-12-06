<script setup>
import mushafScripts from '@/features/quran/data/mushafScripts.js'
import { useQuranStore } from '@/features/quran/store.js'
import SettingsSection from '@/features/settings/components/SettingsSection.vue'
import SelectRow from '@/shared/ui/SelectRow.vue'

const quranStore = useQuranStore()
</script>

<template>
  <SettingsSection title="رسم المصحف" description="اختر الخط الذي تُعرض به صفحات المصحف">
    <div class="row-group row-group--flush">
      <SelectRow v-model="quranStore.mushafScript" label="المصحف" :options="mushafScripts" />
    </div>
  </SettingsSection>
</template>
