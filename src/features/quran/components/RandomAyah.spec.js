import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import RandomAyah from '@/features/quran/components/RandomAyah.vue'

const ayah = (numberInSurah, text) => ({
  number: numberInSurah,
  numberInSurah,
  text,
  surah: { number: 2, name: 'سورة البقرة' },
})

describe('RandomAyah', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps the shown ayah, dimmed, and its buttons while the next one loads', async () => {
    let answer
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise((resolve) => (answer = resolve))),
    )
    const reply = (data) => answer(new Response(JSON.stringify({ data: [data, { audio: '' }] }), { status: 200 }))
    setActivePinia(createPinia())
    const wrapper = mount(RandomAyah, { global: { stubs: { TafseerSheet: true } } })
    await flushPromises()

    reply(ayah(5, 'أولئك على هدى من ربهم'))
    await flushPromises()
    expect(wrapper.find('.ayah-text').text()).toContain('أولئك على هدى من ربهم')

    await wrapper.find('[aria-label="الآية التالية"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('.ayah-text').text()).toContain('أولئك على هدى من ربهم')
    expect(wrapper.find('.card-body').classes()).toContain('is-stale')
    expect(wrapper.findAll('.ayah-actions button')).toHaveLength(5)

    reply(ayah(6, 'إن الذين كفروا سواء عليهم'))
    await flushPromises()
    expect(wrapper.find('.ayah-text').text()).toContain('إن الذين كفروا سواء عليهم')
    expect(wrapper.find('.card-body').classes()).not.toContain('is-stale')
    wrapper.unmount()
  })

  it('keeps the ayah number on the line of the last word', async () => {
    let answer
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise((resolve) => (answer = resolve))),
    )
    setActivePinia(createPinia())
    const wrapper = mount(RandomAyah, { global: { stubs: { TafseerSheet: true } } })
    await flushPromises()

    answer(new Response(JSON.stringify({ data: [ayah(5, 'أولئك على هدى من ربهم '), { audio: '' }] })))
    await flushPromises()
    const kept = wrapper.find('.ayah-text .text-nowrap')
    expect(kept.text()).toBe('ربهم ٥')
    expect(kept.find('.ayah-number').exists()).toBe(true)
    wrapper.unmount()
  })
})
