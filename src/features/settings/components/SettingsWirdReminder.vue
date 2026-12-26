<script setup>
import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'
import SettingsSection from '@/features/settings/components/SettingsSection.vue'
import SettingsToggle from '@/features/settings/components/SettingsToggle.vue'
import SelectRow from '@/shared/ui/SelectRow.vue'
import { useWirdStore } from '@/features/wird/store'
import { PRAYER_REMINDERS } from '@/features/wird/lib/labels'
import { askToRemind, canRemind, isTimeOfDay } from '@/features/wird/lib/reminders'

const props = defineProps({
  item: { type: Object, required: true },
})

const wird = useWirdStore()

const reminder = computed({
  get: () => wird.reminders[props.item.id] ?? '',
  set: (value) => (wird.reminders[props.item.id] = value),
})

// Apart from the reminder, so that the switch is off while the phone refuses its notifications.
const enabled = ref(wird.canNotify && Boolean(reminder.value))

async function toggle(on) {
  enabled.value = on
  if (!on) {
    reminder.value = ''
  } else if (await askToRemind()) {
    reminder.value ||= props.item.reminder ?? 'Fajr'
  } else {
    enabled.value = false
    toast.error('اسمح بإشعارات رفيق من إعدادات الهاتف ليصلك التذكير')
  }
}

// Any time of day counts as the last option, and choosing it starts from this one.
const FIRST_TIME = '21:00'
const options = [
  ...Object.entries(PRAYER_REMINDERS).map(([value, label]) => ({ value, label })),
  { value: FIRST_TIME, label: 'في ساعة أختارها' },
]
const option = computed({
  get: () => (isTimeOfDay(reminder.value) ? FIRST_TIME : reminder.value),
  set: (value) => (reminder.value = value),
})

// An emptied field goes back to its time: the switch is what turns the reminder off.
function changeTime({ target: input }) {
  reminder.value = input.value || reminder.value
  input.value = reminder.value
}
</script>

<template>
  <div v-if="canRemind()">
    <SettingsToggle
      title="التذكير"
      description="لا يصلك إن أتممته قبل وقته"
      :label="`تذكير ${item.name}`"
      :model-value="enabled"
      @update:model-value="toggle"
    />

    <SettingsSection v-if="enabled && reminder">
      <div class="row-group row-group--flush">
        <SelectRow v-model="option" label="وقت التذكير" :options="options" />
        <label v-if="isTimeOfDay(reminder)" class="d-flex align-items-center justify-content-between py-2">
          الساعة
          <input :value="reminder" type="time" class="form-control w-auto" @change="changeTime" />
        </label>
      </div>
    </SettingsSection>
  </div>
</template>
