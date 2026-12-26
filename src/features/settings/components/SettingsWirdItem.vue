<script setup>
import { computed, defineAsyncComponent } from 'vue'
import { IconTrash } from '@tabler/icons-vue'
import SettingsSection from '@/features/settings/components/SettingsSection.vue'
import SettingsToggle from '@/features/settings/components/SettingsToggle.vue'
import SelectRow from '@/shared/ui/SelectRow.vue'
import { PAGE_COUNT, pageLabel } from '@/features/quran/lib/mushaf'
import { useWirdStore } from '@/features/wird/store'
import { QURAN, startingTarget } from '@/features/wird/data/items'
import { WEEK, dateLabel, daysLabel } from '@/features/wird/lib/labels'
import { normalize, toArabicNumerals } from '@/shared/utils/arabic'

const props = defineProps({
  item: { type: Object, required: true },
})

const emit = defineEmits(['remove'])

const wird = useWirdStore()
const isQuran = computed(() => props.item.id === QURAN.id)
const target = computed(() => wird.targets[props.item.id] ?? 0)

const inWird = computed({
  get: () => target.value > 0,
  set: (added) => wird.setTarget(props.item.id, added ? startingTarget(props.item) : 0),
})

const description = computed(() => {
  if (isQuran.value) return wird.khatmaDate ? `تختم تقريبًا في ${dateLabel(wird.khatmaDate)}` : ''
  return props.item.text ?? ''
})

// An emptied field goes back to its number: the switch is what takes an item out.
function changeTarget({ target: input }) {
  const number = parseInt(normalize(input.value))
  if (number > 0) wird.setTarget(props.item.id, number)
  input.value = toArabicNumerals(target.value)
}

const days = computed(() => props.item.days ?? [])

function toggleDay(day) {
  const others = days.value.filter((other) => other !== day)
  wird.setDays(props.item.id, days.value.includes(day) ? others : [...others, day])
}

// The surah is in the label, so the search finds a page by either.
const pages = Array.from({ length: PAGE_COUNT }, (_, index) => ({ value: index + 1, label: pageLabel(index + 1) }))

// The web has no way to schedule a reminder.
const Reminder =
  import.meta.env.MODE === 'native'
    ? defineAsyncComponent(() => import('@/features/settings/components/SettingsWirdReminder.vue'))
    : null
</script>

<template>
  <div>
    <SettingsToggle v-model="inWird" title="في وردي" :description="description" :label="`${item.name} في وردي`" />

    <SettingsSection v-if="inWird && (isQuran || item.text)">
      <div class="row-group row-group--flush">
        <label class="d-flex align-items-center justify-content-between py-2">
          {{ isQuran ? 'عدد الصفحات' : 'عدد المرات' }}
          <input
            :value="toArabicNumerals(target)"
            type="text"
            class="form-control w-auto text-center"
            size="5"
            inputmode="numeric"
            :maxlength="isQuran ? 3 : 5"
            @focus="$event.target.select()"
            @change="changeTarget"
            @keydown.enter="$event.target.blur()"
          />
        </label>
        <SelectRow v-if="isQuran" v-model="wird.page" label="أقرأ من" :options="pages" />
      </div>
    </SettingsSection>

    <SettingsSection v-if="inWird && !isQuran" title="الأيام" :description="daysLabel(days)">
      <div class="btn-group-toggle days" role="group" aria-label="الأيام">
        <button
          v-for="{ day, name, initial } in WEEK"
          :key="day"
          type="button"
          class="btn-toggle"
          :class="{ active: days.includes(day) }"
          :aria-label="name"
          :aria-pressed="days.includes(day)"
          @click="toggleDay(day)"
        >
          {{ initial }}
        </button>
      </div>
    </SettingsSection>

    <component :is="Reminder" v-if="Reminder && inWird" :item="item" />

    <div v-if="!isQuran" class="text-center">
      <button
        type="button"
        class="btn btn-flat d-inline-flex align-items-center gap-2 text-danger"
        @click="emit('remove')"
      >
        <IconTrash size="1.25rem" aria-hidden="true" />
        <span>حذف من القائمة</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
/* Several can be chosen, so each has to stand out by itself. */
.btn-group-toggle.days .btn-toggle.active {
  background: var(--bs-primary);
  color: var(--app-on-primary);
}
</style>
