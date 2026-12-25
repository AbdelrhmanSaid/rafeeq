<script setup>
import { computed } from 'vue'
import { dateOfDay } from '@/shared/utils/day'

// Whole weeks ending today, so every column is one weekday.
const props = defineProps({
  days: { type: Array, required: true },
})

const STATES = { full: 'ورد كامل', some: 'بعض الورد', none: 'بلا ورد' }

const weekday = new Intl.DateTimeFormat('ar', { weekday: 'narrow' })
const fullDate = new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })

const columns = computed(() => props.days.slice(0, 7).map(({ day }) => weekday.format(dateOfDay(day))))
const cells = computed(() =>
  props.days.map(({ day, state }) => ({ day, state, label: `${fullDate.format(dateOfDay(day))}: ${STATES[state]}` })),
)
</script>

<template>
  <div class="wird-days">
    <span v-for="(column, index) in columns" :key="index" class="wird-days__weekday" aria-hidden="true">
      {{ column }}
    </span>
    <span
      v-for="{ day, state, label } in cells"
      :key="day"
      class="wird-days__day"
      :class="`is-${state}`"
      role="img"
      :aria-label="label"
    ></span>
  </div>
</template>

<style lang="scss" scoped>
.wird-days {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  justify-items: center;
  gap: 0.625rem 0.25rem;
}

.wird-days__weekday {
  color: var(--bs-secondary-color);
  font-size: 0.75rem;
  line-height: 1;
}

.wird-days__day {
  width: 1.25rem;
  height: 1.25rem;
  border: 1.5px solid color-mix(in srgb, var(--bs-body-color) 25%, transparent);
  border-radius: 50%;

  &.is-some {
    border-color: transparent;
    background: color-mix(in srgb, var(--bs-primary) 45%, var(--app-surface));
  }

  &.is-full {
    border-color: transparent;
    background: var(--bs-primary);
  }

  &:last-child {
    outline: 1.5px solid color-mix(in srgb, var(--bs-body-color) 40%, transparent);
    outline-offset: 2px;
  }
}
</style>
