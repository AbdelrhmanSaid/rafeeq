import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { get } from 'idb-keyval'
import { useOfflineData } from './useOfflineData'

vi.mock('idb-keyval', () => {
  const store = new Map()
  return {
    get: async (key) => store.get(key),
    set: async (key, value) => void store.set(key, value),
    update: async (key, fn) => void store.set(key, fn(store.get(key))),
    del: async (key) => void store.delete(key),
    keys: async () => [...store.keys()],
  }
})

// The real one imports its own idb-keyval, out of the mock's reach; like it, this one saves from a watcher.
vi.mock('@vueuse/integrations/useIDBKeyval', async () => {
  const { ref, shallowRef, watch } = await import('vue')
  const { get, set } = await import('idb-keyval')
  return {
    useIDBKeyval: (key, initialValue) => {
      const data = ref(initialValue)
      const isFinished = shallowRef(false)
      get(key).then((value) => {
        if (value !== undefined) data.value = value
        isFinished.value = true
      })
      watch(data, (value) => set(key, [...value]), { deep: true })
      return { data, isFinished }
    },
  }
})

const flush = async () => {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
  }
}

describe('useOfflineData', () => {
  it('keeps recording downloads after the component that first asked unmounts', async () => {
    const wrapper = mount(defineComponent({ setup: () => (useOfflineData('scoped'), () => h('div')) }))
    await flush()
    wrapper.unmount()

    await useOfflineData('scoped').save('a', { text: 'a' })
    await flush()

    expect(await get('offline-scoped')).toEqual(['a'])
  })
})
