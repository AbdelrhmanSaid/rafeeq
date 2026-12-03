import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import QuoteImage from './QuoteImage.vue'

describe('QuoteImage', () => {
  it('renders text, source, note, and optional badge', () => {
    const wrapper = mount(QuoteImage, {
      props: {
        text: 'إنما الأعمال بالنيات',
        source: 'صحيح البخاري',
        note: 'كتاب بدء الوحي · حديث ١',
        badge: 'صحيح',
      },
    })

    expect(wrapper.text()).toContain('إنما الأعمال بالنيات')
    expect(wrapper.text()).toContain('صحيح البخاري')
    expect(wrapper.text()).toContain('كتاب بدء الوحي · حديث ١')
    expect(wrapper.text()).toContain('صحيح')
  })

  it('omits optional metadata and badge when not provided', () => {
    const wrapper = mount(QuoteImage, {
      props: {
        text: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
        source: 'سورة الإخلاص ١',
      },
    })

    expect(wrapper.text()).toContain('قُلْ هُوَ اللَّهُ أَحَدٌ')
    expect(wrapper.text()).toContain('سورة الإخلاص ١')
    expect(wrapper.findAll('p')).toHaveLength(2)
  })
})
