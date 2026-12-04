import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PageSlider from '@/features/quran/components/PageSlider.vue'

describe('PageSlider', () => {
  it('previews the page while dragging and goes there on release', async () => {
    const wrapper = mount(PageSlider, { props: { page: 1 } })
    const input = wrapper.find('input[type="range"]')

    expect(wrapper.find('.page-slider__preview').exists()).toBe(false)

    input.element.value = '50'
    await input.trigger('input')
    expect(wrapper.find('.page-slider__preview').text()).toContain('آل عمران')
    expect(wrapper.emitted('go')).toBeUndefined()

    await input.trigger('change')
    expect(wrapper.emitted('go')).toEqual([[50]])

    await wrapper.setProps({ page: 50 })
    expect(wrapper.find('.page-slider__preview').exists()).toBe(false)
  })

  it('follows the page turned elsewhere', async () => {
    const wrapper = mount(PageSlider, { props: { page: 1 } })
    await wrapper.setProps({ page: 300 })

    expect(wrapper.find('input[type="range"]').element.value).toBe('300')
    expect(wrapper.find('.page-slider__thumb').text()).toBe('٣٠٠')
  })

  it('goes back to the page it is given to return to', async () => {
    const wrapper = mount(PageSlider, { props: { page: 300, returnPage: 100 } })
    await wrapper.find('.page-slider__return').trigger('click')

    expect(wrapper.emitted('go')).toEqual([[100]])
  })
})
