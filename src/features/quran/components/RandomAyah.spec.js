import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import RandomAyah from '@/features/quran/components/RandomAyah.vue'
import { loadPageLayout } from '@/features/quran/lib/mushafStorage'

vi.mock('@/features/quran/lib/mushafStorage', () => ({ loadPageLayout: vi.fn() }))

const pages = {
  1: { verses: { '1:1': 'بِسۡمِ ٱللَّهِ', '1:2': 'ٱلۡحَمۡدُ لِلَّهِ' } },
  50: { verses: { '3:1': ' الٓمٓ', '3:2': 'ٱللَّهُ لَآ إِلَـٰهَ  إِلَّا هُوَ' } },
}

// The sheet itself, without its animation and teleport.
const BottomSheet = { props: ['show'], template: '<div v-if="show" class="sheet"><slot /></div>' }

const mountAyah = () => mount(RandomAyah, { global: { stubs: { BottomSheet } } })

describe('RandomAyah', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(loadPageLayout).mockImplementation((page) => Promise.resolve(pages[page]))
    // No tafsir is fetched in these tests.
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('reads the ayah from its Mushaf page and steps to the next one', async () => {
    // Ayah 294 of the Quran is Al Imran's first, on page 50.
    vi.spyOn(Math, 'random').mockReturnValue(293.5 / 6236)
    const wrapper = mountAyah()
    await flushPromises()

    expect(loadPageLayout).toHaveBeenCalledWith(50)
    expect(wrapper.find('.ayah-text').text()).toContain('الٓمٓ')
    expect(wrapper.find('.ayah-surah').text()).toContain('آية ١')

    await wrapper.find('[aria-label="الآية التالية"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('.ayah-text').text()).toContain('ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ')
    wrapper.unmount()
  })

  it('opens the tafsir of the shown ayah alone, without stepping buttons', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(1.5 / 6236)
    const wrapper = mountAyah()
    await flushPromises()

    await wrapper.find('[aria-label="عرض التفسير"]').trigger('click')
    expect(wrapper.find('.sheet').text()).toContain('ٱلۡحَمۡدُ لِلَّهِ')
    expect(wrapper.find('.tafseer__nav').exists()).toBe(false)
    wrapper.unmount()
  })

  it('shows an error when the page cannot be read', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    vi.mocked(loadPageLayout).mockRejectedValue(new Error('offline'))
    const wrapper = mountAyah()
    await flushPromises()

    expect(wrapper.find('.ayah-text').exists()).toBe(false)
    expect(wrapper.text()).toContain('حدث خطأ')
    wrapper.unmount()
  })
})
