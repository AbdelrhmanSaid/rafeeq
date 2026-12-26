<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { IconListCheck } from '@tabler/icons-vue'
import Page from '@/layout/Page.vue'
import Heading from '@/shared/ui/Heading.vue'
import StatePanel from '@/shared/ui/StatePanel.vue'
import WirdDays from '@/features/wird/components/WirdDays.vue'
import WirdToday from '@/features/wird/components/WirdToday.vue'
import { useWirdStore } from '@/features/wird/store'
import { dateLabel } from '@/features/wird/lib/labels'
import { PAGE_COUNT, pageLabel } from '@/features/quran/lib/mushaf'
import { toArabicNumerals } from '@/shared/utils/arabic'

const wird = useWirdStore()
const settings = { name: 'settings-section', params: { tab: 'wird' } }

const khatmaRows = computed(() => [
  { label: 'وصلت إلى', value: pageLabel(wird.page) },
  { label: 'تختم تقريبًا في', value: dateLabel(wird.khatmaDate) },
  ...(wird.khatmas ? [{ label: 'ختمات أتممتها', value: toArabicNumerals(wird.khatmas) }] : []),
])
</script>

<template>
  <Page v-if="wird.hasPlan">
    <Heading class="mb-4" title="وردي" subtitle="«أحبُّ الأعمال إلى الله أدومها وإن قلّ» متفق عليه" />

    <WirdToday />

    <h2 class="list-title mt-4">المداومة</h2>
    <WirdDays class="card p-3" :days="wird.recentDays" />

    <template v-if="wird.khatmaDate">
      <h2 class="list-title mt-4">الختمة</h2>
      <div class="list-group">
        <div class="list-group-item py-3">
          <div class="khatma-progress" :style="{ '--progress': (wird.page - 1) / PAGE_COUNT }"></div>
        </div>
        <div
          v-for="{ label, value } in khatmaRows"
          :key="label"
          class="list-group-item d-flex justify-content-between gap-3 py-3"
        >
          {{ label }}
          <span class="text-body-secondary">{{ value }}</span>
        </div>
      </div>
    </template>

    <div class="mt-4 text-center">
      <RouterLink :to="settings" class="btn btn-soft">تعديل الورد</RouterLink>
    </div>
  </Page>

  <Page v-else class="full-height d-grid align-items-center">
    <StatePanel
      :level="1"
      :icon="IconListCheck"
      title="وردك اليومي"
      message="اختر من القرآن والأذكار ما تداوم عليه كل يوم. قليلٌ دائم خيرٌ من كثيرٍ منقطع."
    >
      <RouterLink :to="settings" class="btn btn-primary">اختر وردك</RouterLink>
    </StatePanel>
  </Page>
</template>

<style lang="scss" scoped>
.khatma-progress {
  height: 0.375rem;
  border-radius: 999px;
  background: var(--app-tint-strong);

  &::before {
    content: '';
    display: block;
    width: calc(var(--progress) * 100%);
    height: 100%;
    border-radius: inherit;
    background: var(--bs-primary);
  }
}
</style>
