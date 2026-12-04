<script setup>
import tajweedColors from '@/features/quran/data/tajweed.js'
import BottomSheet from '@/shared/ui/BottomSheet.vue'

defineProps({
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])
</script>

<template>
  <BottomSheet :show="show" title="ألوان التجويد" @close="emit('close')">
    <ul class="bottom-sheet-list pb-3">
      <li
        v-for="color in tajweedColors"
        :key="color.label"
        class="bottom-sheet-item"
        :style="{ '--light': color.light, '--dark': color.dark }"
      >
        <span class="tajweed-dot" aria-hidden="true"></span>
        <span>{{ color.label }}</span>
      </li>
    </ul>
  </BottomSheet>
</template>

<style scoped>
.tajweed-dot {
  flex: none;
  width: 0.875rem;
  height: 0.875rem;
  border-radius: 50%;
  background-color: var(--light);
}

[data-bs-theme='dark'] .tajweed-dot {
  background-color: var(--dark);
}
</style>
