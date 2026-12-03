<script setup>
import { useTemplateRef } from 'vue'
import { IconSearch, IconX } from '@tabler/icons-vue'

defineProps({
  placeholder: {
    type: String,
    default: 'ابحث',
  },
  label: {
    type: String,
    default: '',
  },
  type: {
    type: String,
    default: 'search',
  },
})

const model = defineModel({ type: String, default: '' })
const input = useTemplateRef('input')

function clear() {
  model.value = ''
  input.value?.focus()
}

function focus(options) {
  input.value?.focus(options)
}

defineExpose({ focus })
</script>

<template>
  <div class="search-field">
    <IconSearch class="search-field__icon" size="1.15rem" aria-hidden="true" />
    <input
      ref="input"
      v-model="model"
      :type="type"
      class="form-control search-field__input"
      :class="{ 'has-clear': model }"
      :placeholder="placeholder"
      :aria-label="label || placeholder"
    />
    <button v-if="model" type="button" class="search-field__clear" aria-label="مسح البحث" @click="clear">
      <IconX size="1rem" aria-hidden="true" />
    </button>
  </div>
</template>

<style lang="scss" scoped>
.search-field__input {
  &::-webkit-search-cancel-button {
    -webkit-appearance: none;
    appearance: none;
  }

  &.has-clear {
    padding-inline-end: 2.75rem;
  }
}

.search-field__clear {
  position: absolute;
  top: 50%;
  inset-inline-end: 0.25rem;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--bs-secondary-color);
  transform: translateY(-50%);

  &::before {
    content: '';
    position: absolute;
    width: 1.375rem;
    height: 1.375rem;
    border-radius: 50%;
    background: color-mix(in srgb, var(--bs-body-color) 12%, transparent);
  }

  svg {
    position: relative;
  }

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      color: var(--bs-body-color);
    }
  }
}
</style>
