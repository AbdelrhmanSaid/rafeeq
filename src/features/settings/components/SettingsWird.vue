<script setup>
import { computed, ref } from 'vue'
import { IconChevronLeft, IconPlus } from '@tabler/icons-vue'
import BottomSheet from '@/shared/ui/BottomSheet.vue'
import SettingsWirdAdd from '@/features/settings/components/SettingsWirdAdd.vue'
import SettingsWirdItem from '@/features/settings/components/SettingsWirdItem.vue'
import { useWirdStore } from '@/features/wird/store'
import { amountLabel, daysLabel, reminderLabel } from '@/features/wird/lib/labels'

const wird = useWirdStore()

const editingId = ref(null)
const adding = ref(false)
const editing = computed(() => wird.catalog.find(({ id }) => id === editingId.value))

function add(item) {
  adding.value = false
  editingId.value = wird.addItem(item)
}

function remove() {
  wird.removeItem(editingId.value)
  editingId.value = null
}

function summary(item) {
  const target = wird.targets[item.id]
  if (!(target > 0)) return 'غير مضاف'
  const reminder = wird.canNotify && wird.reminders[item.id]
  return [amountLabel(item, target), daysLabel(item.days), reminder && reminderLabel(reminder)]
    .filter(Boolean)
    .join('، ')
}
</script>

<template>
  <div>
    <div class="list-group">
      <button
        v-for="item in wird.catalog"
        :key="item.id"
        type="button"
        class="list-group-item list-group-item-action d-flex align-items-center gap-2 py-3"
        aria-haspopup="dialog"
        @click="editingId = item.id"
      >
        <span class="me-auto fw-medium text-truncate">{{ item.name }}</span>
        <small class="flex-shrink-0 text-body-secondary">{{ summary(item) }}</small>
        <IconChevronLeft class="flex-shrink-0 text-body-secondary" size="1rem" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="list-group-item list-group-item-action d-flex align-items-center gap-2 py-3"
        aria-haspopup="dialog"
        @click="adding = true"
      >
        <span class="me-auto fw-medium">إضافة سورة أو ذكر</span>
        <IconPlus class="flex-shrink-0 text-body-secondary" size="1rem" aria-hidden="true" />
      </button>
    </div>

    <BottomSheet :show="Boolean(editing)" :title="editing?.name" @close="editingId = null">
      <SettingsWirdItem v-if="editing" :item="editing" @remove="remove" />
    </BottomSheet>

    <BottomSheet :show="adding" title="إضافة سورة أو ذكر" @close="adding = false">
      <SettingsWirdAdd @add="add" />
    </BottomSheet>
  </div>
</template>
