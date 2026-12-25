<script setup>
import { RouterLink } from 'vue-router'
import { IconChevronLeft } from '@tabler/icons-vue'
import { useWirdStore } from '@/features/wird/store'
import { itemRoute } from '@/features/wird/lib/itemRoute'
import { progressLabel } from '@/features/wird/lib/labels'

const wird = useWirdStore()

// What each item stood at before its last tap, so that a second tap gives it back.
const beforeTap = {}

function toggle({ id, done, progress, target }) {
  const before = beforeTap[id] ?? 0
  beforeTap[id] = progress
  if (done) wird.setProgress(id, before < target ? before : 0)
  else wird.setProgress(id, Math.max(before, target))
}
</script>

<template>
  <div class="list-group">
    <div
      v-for="item in wird.items"
      :key="item.id"
      class="list-group-item list-group-item-action d-flex align-items-center p-0 pe-3"
    >
      <label class="position-relative z-2 d-flex p-3">
        <input
          type="checkbox"
          class="form-check-input rounded-circle m-0"
          :checked="item.done"
          :aria-label="`إتمام ${item.name}`"
          @change="toggle(item)"
        />
      </label>

      <RouterLink
        :to="itemRoute(item, wird.page)"
        class="stretched-link text-decoration-none text-reset d-flex align-items-baseline gap-2 min-w-0 flex-grow-1"
      >
        <span class="fw-medium text-truncate" :class="{ 'text-body-secondary': item.done }">{{ item.name }}</span>
        <small class="flex-shrink-0 text-body-secondary">{{ progressLabel(item) }}</small>
      </RouterLink>
      <IconChevronLeft class="flex-shrink-0 ms-2 text-body-secondary" size="1rem" aria-hidden="true" />
    </div>

    <p v-if="!wird.items.length" class="list-group-item mb-0 text-body-secondary">لا شيء في وردك اليوم.</p>
  </div>
</template>

<style lang="scss" scoped>
.form-check-input {
  width: 1.5rem;
  height: 1.5rem;

  &:not(:checked) {
    border-color: color-mix(in srgb, var(--bs-body-color) 50%, transparent);
  }

  &:focus-visible {
    outline: 2px solid var(--app-focus-ring);
    outline-offset: 2px;
  }
}
</style>
