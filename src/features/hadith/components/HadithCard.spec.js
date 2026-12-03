import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import HadithCard from '@/features/hadith/components/HadithCard.vue'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  loading: vi.fn(() => 'loading-id'),
  dismiss: vi.fn(),
  promise: vi.fn((fn) => fn()),
}))
vi.mock('vue-sonner', () => ({ toast }))

vi.mock('@/shared/composables/useIsMobile', async () => {
  const { ref } = await import('vue')
  return { useIsMobile: () => ref(false) }
})

const exportComponent = vi.hoisted(() => vi.fn().mockResolvedValue(true))
const shareComponentImage = vi.hoisted(() => vi.fn().mockResolvedValue('shared'))
vi.mock('@/shared/utils/exportImage', () => ({ exportComponent, shareComponentImage }))

const mountCard = (props = {}) =>
  mount(HadithCard, {
    props: {
      number: 1,
      text: 'إنما الأعمال بالنيات',
      bookName: 'سنن أبي داود',
      chapterName: 'كتاب الطهارة',
      grade: { label: 'صحيح', level: 'sahih', grader: 'الألباني' },
      ...props,
    },
  })

describe('HadithCard', () => {
  beforeEach(() => {
    Object.values(toast).forEach((fn) => fn.mockClear())
    exportComponent.mockReset().mockResolvedValue(true)
    shareComponentImage.mockReset().mockResolvedValue('shared')
    vi.unstubAllGlobals()
  })

  it('emits toggle-favorite when clicking the favorite button', async () => {
    const wrapper = mountCard()
    await wrapper.find('.fav-action').trigger('click')
    expect(wrapper.emitted('toggle-favorite')).toHaveLength(1)
  })

  it('renders scholar-attributed grade badge and includes it when copying', async () => {
    const writeText = vi.fn().mockResolvedValue()
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    const wrapper = mountCard()

    expect(wrapper.find('.hadith-meta > .chip').text()).toBe('سنن أبي داود')
    expect(wrapper.find('.grade-chip').text()).toBe('صحيح · الألباني')
    expect(wrapper.find('.grade-chip').classes()).toContain('grade-chip--sahih')
    expect(wrapper.find('.chapter-chip').text()).toBe('كتاب الطهارة · حديث ١')

    await wrapper.findAll('.dropdown-item')[3].trigger('click')

    expect(writeText).toHaveBeenCalledWith(
      'إنما الأعمال بالنيات\n\n— سنن أبي داود — كتاب الطهارة · حديث ١ (صحيح · الألباني)',
    )
    expect(toast.promise.mock.calls[0][1].success).toBe('تم نسخ الحديث بنجاح')
  })

  it('shows غير محدد when no grade is provided and omits it from exported badge', async () => {
    const wrapper = mountCard({ grade: null, bookName: 'الأربعون النووية', chapterName: 'الأربعون النووية' })

    expect(wrapper.find('.grade-chip').text()).toBe('غير محدد')
    expect(wrapper.find('.grade-chip').classes()).toContain('grade-chip--unknown')

    await wrapper.findAll('.dropdown-item')[2].trigger('click')
    expect(exportComponent).toHaveBeenCalledWith(
      expect.anything(),
      {
        text: 'إنما الأعمال بالنيات',
        source: 'الأربعون النووية · حديث ١',
        note: '',
        badge: '',
      },
      'hadith',
      { expectedWidth: 512 },
    )
  })

  it('shares text and ignores share sheet dismissal', async () => {
    const abort = Object.assign(new Error('canceled'), { name: 'AbortError' })
    vi.stubGlobal('navigator', { ...navigator, share: vi.fn().mockRejectedValue(abort) })
    const wrapper = mountCard()

    await wrapper.findAll('.dropdown-item')[0].trigger('click')
    await new Promise((resolve) => setTimeout(resolve))

    expect(toast.error).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('shares and downloads as QuoteImage without artificial delay', async () => {
    const wrapper = mountCard()

    await wrapper.findAll('.dropdown-item')[1].trigger('click')
    await new Promise((resolve) => setTimeout(resolve))

    expect(shareComponentImage).toHaveBeenCalledWith(
      expect.anything(),
      {
        text: 'إنما الأعمال بالنيات',
        source: 'سنن أبي داود',
        note: 'كتاب الطهارة · حديث ١',
        badge: 'صحيح · الألباني',
      },
      'hadith',
      { title: 'سنن أبي داود · حديث ١', expectedWidth: 512 },
    )
    expect(toast.dismiss).toHaveBeenCalledWith('loading-id')
    expect(toast.success).toHaveBeenCalledWith('تم مشاركة الصورة بنجاح')

    await wrapper.findAll('.dropdown-item')[2].trigger('click')
    expect(exportComponent).toHaveBeenCalledWith(
      expect.anything(),
      {
        text: 'إنما الأعمال بالنيات',
        source: 'سنن أبي داود',
        note: 'كتاب الطهارة · حديث ١',
        badge: 'صحيح · الألباني',
      },
      'hadith',
      { expectedWidth: 512 },
    )
  })
})
