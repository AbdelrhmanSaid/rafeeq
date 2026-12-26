import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import AzkarCategoryView from './AzkarCategoryView.vue'
import { useWirdStore } from '@/features/wird/store'

vi.mock('@/features/azkar/api', () => ({
  fetchCategory: async () => ({ meta: { name: 'أذكار الصباح' }, content: [{ text: 'ذكر' }] }),
}))

const stubs = { ZekrCard: { template: `<button class="zekr" @click="$emit('update:count', 1)" />` } }

async function open(path) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/azkar/:category', component: AzkarCategoryView }],
  })
  await router.push(path)
  const wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [router], stubs } })
  await flushPromises()
  return wrapper
}

afterEach(() => localStorage.clear())

describe('AzkarCategoryView', () => {
  it('ticks its item of the wird as its last zekr is counted, but not by only being opened', async () => {
    setActivePinia(createPinia())
    const wird = useWirdStore()
    wird.setTarget('morning', 1)

    const wrapper = await open('/azkar/morning')
    await wrapper.find('.zekr').trigger('click')
    expect(wird.items[0].done).toBe(true)
    wrapper.unmount()

    wird.setProgress('morning', 0)
    const again = await open('/azkar/morning')
    expect(wird.items[0].done).toBe(false)
    again.unmount()
  })
})
