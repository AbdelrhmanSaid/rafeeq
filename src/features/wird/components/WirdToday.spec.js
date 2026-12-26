import { afterEach, describe, expect, it } from 'vitest'
import { RouterLinkStub, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import WirdToday from './WirdToday.vue'
import { useWirdStore } from '@/features/wird/store'

afterEach(() => localStorage.clear())

describe('WirdToday', () => {
  it.each([3, 8])('gives back the pages read when a tap on the tick is undone (%i of 5)', async (read) => {
    setActivePinia(createPinia())
    const wird = useWirdStore()
    wird.setTarget('quran', 5)
    wird.setProgress('quran', read)
    const wrapper = mount(WirdToday, { global: { stubs: { RouterLink: RouterLinkStub } } })
    const tick = wrapper.find('[aria-label="إتمام ورد القرآن"]')
    const { done } = wird.items[0]

    await tick.setValue(!done)
    expect(wird.items[0].done).toBe(!done)

    await tick.setValue(done)
    expect(wird.items[0].progress).toBe(read)
    expect(wird.page).toBe(read + 1)
  })
})
