<script setup>
import { RouterLink } from 'vue-router'
import { IconChevronLeft } from '@tabler/icons-vue'
import WirdDays from '@/features/wird/components/WirdDays.vue'
import WirdToday from '@/features/wird/components/WirdToday.vue'
import { useWirdStore } from '@/features/wird/store'

const wird = useWirdStore()
</script>

<template>
  <div v-if="wird.hasPlan">
    <WirdToday />
    <WirdDays class="mt-3" :days="wird.recentDays.slice(-7)" />
  </div>

  <div v-else class="list-group">
    <RouterLink
      :to="{ name: 'settings-section', params: { tab: 'wird' } }"
      class="list-group-item list-group-item-action d-flex align-items-center gap-2 py-3"
    >
      <span class="fw-medium">ابدأ وردك اليومي</span>
      <small class="text-body-secondary">قرآن وأذكار</small>
      <IconChevronLeft class="ms-auto text-body-secondary" size="1rem" aria-hidden="true" />
    </RouterLink>
  </div>
</template>
