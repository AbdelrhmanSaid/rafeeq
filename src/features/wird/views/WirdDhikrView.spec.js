import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import WirdDhikrView from './WirdDhikrView.vue'
import { useWirdStore } from '@/features/wird/store'
import { chrome } from '@/layout/chrome'

let wird
let wrapper
let router

async function open(id) {
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/wird', name: 'wird', component: { template: '<div />' } },
      { path: '/wird/:id', name: 'wird-dhikr', component: WirdDhikrView, props: true, meta: { parent: 'wird' } },
    ],
  })
  await router.push(`/wird/${id}`)
  wrapper = mount({ template: '<RouterView />' }, { global: { plugins: [router] } })
  await flushPromises()
}

const tap = () => wrapper.find('main').trigger('click')

beforeEach(() => {
  setActivePinia(createPinia())
  wird = useWirdStore()
  wird.setTarget('istighfar', 3)
})

afterEach(() => {
  wrapper.unmount()
  localStorage.clear()
})

describe('WirdDhikrView', () => {
  it('counts a tap anywhere, once, and stops at the target', async () => {
    await open('istighfar')
    expect(chrome.hidden).toBe(true)

    await tap()
    await wrapper.find('main > button').trigger('click')
    expect(wird.items[0].progress).toBe(2)

    await tap()
    await tap()
    expect(wird.items[0]).toMatchObject({ progress: 3, done: true })
  })

  it('offers the next unfinished dhikr, then the way back once none is left', async () => {
    const id = wird.addItem({ name: 'سبحان الله', text: 'سبحان الله' })
    wird.setTarget(id, 1)
    await open('istighfar')
    expect(wrapper.find('.btn-primary').exists()).toBe(false)

    wird.complete('istighfar')
    await flushPromises()
    expect(wrapper.find('.btn-primary').text()).toBe('التالي: سبحان الله')

    await wrapper.find('.btn-primary').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe(id)
    await tap()
    expect(wrapper.find('.btn-primary').text()).toBe('رجوع إلى وردي')
  })

  it('starts over without counting the tap', async () => {
    wird.setProgress('istighfar', 2)
    await open('istighfar')
    await wrapper.find('[aria-label="تصفير"]').trigger('click')

    expect(wird.items[0].progress).toBe(0)
  })

  it.each(['quran', 'nope'])('goes to the wird for what it cannot count (%s)', async (id) => {
    wird.setTarget('quran', 2)
    await open(id)

    expect(router.currentRoute.value.name).toBe('wird')
  })
})
