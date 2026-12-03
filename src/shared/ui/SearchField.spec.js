import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import SearchField from './SearchField.vue'

describe('SearchField', () => {
  it('binds model value, shows clear button only when non-empty, and clears + refocuses on click', async () => {
    const wrapper = mount(SearchField, {
      props: {
        'modelValue': '',
        'placeholder': 'ابحث هنا',
        'label': 'حقل البحث',
        'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
      },
      attachTo: document.body,
    })

    const input = wrapper.find('input')
    expect(input.attributes('placeholder')).toBe('ابحث هنا')
    expect(input.attributes('aria-label')).toBe('حقل البحث')
    expect(wrapper.find('.search-field__clear').exists()).toBe(false)

    await input.setValue('الإيمان')
    expect(wrapper.props('modelValue')).toBe('الإيمان')
    expect(input.classes()).toContain('has-clear')

    const clearBtn = wrapper.find('.search-field__clear')
    expect(clearBtn.exists()).toBe(true)

    await clearBtn.trigger('click')
    expect(wrapper.props('modelValue')).toBe('')
    expect(wrapper.find('.search-field__clear').exists()).toBe(false)
    expect(document.activeElement).toBe(input.element)

    wrapper.unmount()
  })

  it('falls back aria-label to placeholder when label is omitted', () => {
    const wrapper = mount(SearchField, { props: { placeholder: 'ابحث عن باب' } })
    expect(wrapper.find('input').attributes('aria-label')).toBe('ابحث عن باب')
  })
})
