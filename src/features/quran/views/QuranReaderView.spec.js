import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import QuranReaderView from '@/features/quran/views/QuranReaderView.vue'
import { useWirdStore } from '@/features/wird/store'
import { chrome } from '@/layout/chrome'
import { pageHeader } from '@/layout/pageHeader'

vi.mock('@/features/quran/lib/mushafStorage', () => ({
  loadPage: vi.fn(() => new Promise(() => {})),
  keepPagesNear: vi.fn(),
}))

vi.mock('@/features/quran/composables/useMushafRecitation', () => ({
  useMushafRecitation: () => ({
    playing: ref(false),
    loading: ref(false),
    playingKey: ref(null),
    surah: ref(null),
    ayah: ref(null),
  }),
}))

const stubs = {
  MushafPage: { props: ['page', 'finish'], template: '<div class="page-stub">{{ page }}</div>' },
  QuranPlayerPill: true,
  AyahActionSheet: true,
  TafseerSheet: true,
}

async function open(path) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/quran/page/:page(\\d+)', name: 'quran-page', component: QuranReaderView },
      { path: '/', component: { template: '<div />' } },
    ],
  })
  await router.push(path)
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(QuranReaderView, { global: { plugins: [router, pinia], stubs }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

const press = (key) => window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }))

describe('QuranReaderView', () => {
  let wrapper

  beforeEach(() => {
    vi.useFakeTimers()
    // jsdom has no font loading.
    Object.defineProperty(document, 'fonts', { value: { load: async () => [] }, configurable: true })
  })

  afterEach(() => {
    wrapper?.unmount()
    vi.useRealTimers()
    localStorage.clear()
  })

  it('turns a page for every arrow press, however quick', async () => {
    let router
    ;({ wrapper, router } = await open('/quran/page/100'))

    for (let i = 0; i < 4; i++) {
      press('ArrowLeft')
      vi.advanceTimersByTime(150)
    }
    vi.advanceTimersByTime(400)
    await flushPromises()

    expect(router.currentRoute.value.params.page).toBe('104')
  })

  it("keeps sliding when a transition inside the page ends, like an ayah's highlight", async () => {
    let router
    ;({ wrapper, router } = await open('/quran/page/100'))
    const track = wrapper.find('.reader__track').element
    const ended = (target, propertyName) =>
      target.dispatchEvent(Object.assign(new Event('transitionend', { bubbles: true }), { propertyName }))

    press('ArrowLeft')
    ended(wrapper.find('.page-stub').element, 'background-color')
    await flushPromises()
    expect(router.currentRoute.value.params.page).toBe('100')

    ended(track, 'transform')
    await flushPromises()
    expect(router.currentRoute.value.params.page).toBe('101')
  })

  it('offers a way back to the page left by a jump, until it is taken', async () => {
    let router
    ;({ wrapper, router } = await open('/quran/page/100'))

    await router.push('/quran/page/300')
    await flushPromises()
    const back = wrapper.find('.page-slider__return')
    expect(back.attributes('aria-label')).toBe('العودة إلى صفحة ١٠٠')

    await back.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.params.page).toBe('100')
    expect(wrapper.find('.page-slider__return').attributes('disabled')).toBeDefined()
  })

  it('keeps no way back after turning a single page', async () => {
    ;({ wrapper } = await open('/quran/page/100'))

    press('ArrowLeft')
    vi.advanceTimersByTime(400)
    await flushPromises()

    expect(wrapper.find('.page-slider__return').attributes('disabled')).toBeDefined()
  })

  it('corrects an address past either end to the page shown', async () => {
    let router
    ;({ wrapper, router } = await open('/quran/page/0'))
    expect(router.currentRoute.value.path).toBe('/quran/page/1')
    wrapper.unmount()
    ;({ wrapper, router } = await open('/quran/page/605'))
    expect(router.currentRoute.value.path).toBe('/quran/page/604')
  })

  it('is the main landmark, headed by the surah being read and the page', async () => {
    ;({ wrapper } = await open('/quran/page/293'))
    expect(wrapper.element.tagName).toBe('MAIN')
    expect(wrapper.find('h1').text()).toContain('الكهف')
    expect(wrapper.find('h1').text()).toContain('٢٩٣')
  })

  it('counts a page of the wird once it is turned, but not a jump or a page turned elsewhere', async () => {
    let router
    ;({ wrapper, router } = await open('/quran/page/100'))
    const wird = useWirdStore()
    wird.setTarget('quran', 5)
    wird.page = 100

    press('ArrowLeft')
    vi.advanceTimersByTime(400)
    await flushPromises()
    expect(wird.items[0].progress).toBe(1)

    await router.push('/quran/page/300')
    await flushPromises()
    press('ArrowLeft')
    vi.advanceTimersByTime(400)
    await flushPromises()
    expect(wird.items[0].progress).toBe(1)
  })

  it('completes the khatma when the last page is turned past', async () => {
    ;({ wrapper } = await open('/quran/page/604'))
    const wird = useWirdStore()
    wird.setTarget('quran', 5)
    wird.page = 604

    press('ArrowLeft')
    press('ArrowLeft')
    await flushPromises()
    expect(wird.khatmas).toBe(1)
    expect(wird.items[0].progress).toBe(1)
  })

  it('offers to finish the wird on its last page, on the page itself while the bars are hidden', async () => {
    ;({ wrapper } = await open('/quran/page/100'))
    const wird = useWirdStore()
    wird.setTarget('quran', 1)
    wird.page = 100
    await flushPromises()
    const finishOnPage = () => wrapper.findAllComponents(stubs.MushafPage)[1].props('finish')
    expect(pageHeader.status.label).toBe('إتمام ورد القرآن')
    expect(finishOnPage()).toBe(null)

    chrome.hidden = true
    await flushPromises()
    expect(finishOnPage().label).toBe('إتمام ورد القرآن')
  })
})
