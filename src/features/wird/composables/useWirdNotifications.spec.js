import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive } from 'vue'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { toast } from 'vue-sonner'
import { useWirdStore } from '@/features/wird/store'
import { useWirdNotifications } from './useWirdNotifications'

const route = reactive({ name: 'home' })

vi.mock('vue-sonner', () => ({ toast: { success: vi.fn() } }))
vi.mock('vue-router', () => ({ useRoute: () => route }))

let wird
let wrapper

beforeEach(() => {
  vi.clearAllMocks()
  setActivePinia(createPinia())
  wird = useWirdStore()
  Object.assign(wird.targets, { quran: 2, morning: 1, evening: 1 })
  wrapper = mount(defineComponent({ setup: () => useWirdNotifications(), render: () => null }))
})

afterEach(() => {
  wrapper.unmount()
  localStorage.clear()
})

const messages = () => toast.success.mock.calls.map(([message]) => message)

describe('useWirdNotifications', () => {
  it('says what was completed on the screens that do not show its tick', async () => {
    route.name = 'home'
    wird.complete('morning')
    await nextTick()
    expect(messages()).toEqual([])

    route.name = 'quran-page'
    wird.complete('quran')
    await nextTick()
    expect(messages()).toEqual(['أتممت ورد القرآن'])
  })

  it('marks the end of the whole wird everywhere, and says nothing when a tick is undone', async () => {
    route.name = 'home'
    for (const id of ['quran', 'morning', 'evening']) wird.complete(id)
    await nextTick()
    expect(messages()).toEqual(['أتممت ورد اليوم، تقبّل الله منك'])

    wird.setProgress('evening', 0)
    await nextTick()
    expect(messages()).toHaveLength(1)
  })

  it('says nothing of an item completed by asking for less of it', async () => {
    route.name = 'settings-section'
    wird.setProgress('quran', 1)
    wird.setTarget('quran', 1)
    await nextTick()

    expect(messages()).toEqual([])
  })

  it('marks a khatma', async () => {
    route.name = 'quran-page'
    wird.setTarget('quran', 5)
    wird.page = 604
    wird.turnPage(604)
    await nextTick()

    expect(messages()).toEqual(['أتممت ختمة القرآن، تقبّل الله منك'])
  })
})
