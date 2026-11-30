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
      bookName: 'صحيح البخاري',
      chapterName: 'كتاب بدء الوحى',
      grade: { label: 'صحيح', level: 'sahih' },
      ...props,
    },
  })

describe('HadithCard', () => {
  beforeEach(() => {
    Object.values(toast).forEach((fn) => fn.mockClear())
    exportComponent.mockClear()
    shareComponentImage.mockReset().mockResolvedValue('shared')
    vi.unstubAllGlobals()
  })

  it('emits toggle-favorite when clicking the favorite button', async () => {
    const wrapper = mountCard()
    await wrapper.find('.fav-action').trigger('click')
    expect(wrapper.emitted('toggle-favorite')).toHaveLength(1)
  })

  it('renders the grade badge and chapter with hadith number, and includes them when copying', async () => {
    const writeText = vi.fn().mockResolvedValue()
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    const wrapper = mountCard()

    expect(wrapper.find('.hadith-meta > .chip').text()).toBe('صحيح البخاري')
    expect(wrapper.find('.grade-chip').text()).toBe('صحيح')
    expect(wrapper.find('.chapter-chip').text()).toBe('كتاب بدء الوحى · حديث ١')

    await wrapper.findAll('.dropdown-item')[3].trigger('click')

    expect(writeText).toHaveBeenCalledWith('إنما الأعمال بالنيات\n\n— صحيح البخاري — كتاب بدء الوحى · حديث ١ (صحيح)')
    expect(toast.promise.mock.calls[0][1].success).toBe('تم نسخ الحديث بنجاح')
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

  it('shares as image and reports outcome cleanly', async () => {
    const wrapper = mountCard()

    await wrapper.findAll('.dropdown-item')[1].trigger('click')
    await new Promise((resolve) => setTimeout(resolve))

    expect(shareComponentImage).toHaveBeenCalledWith(
      expect.anything(),
      {
        text: 'إنما الأعمال بالنيات',
        reference: 'صحيح البخاري',
        chapterName: 'كتاب بدء الوحى · حديث ١',
        grade: 'صحيح',
      },
      'hadith',
      { title: 'صحيح البخاري · حديث ١', expectedWidth: 512 },
    )
    expect(toast.dismiss).toHaveBeenCalledWith('loading-id')
    expect(toast.success).toHaveBeenCalledWith('تم مشاركة الصورة بنجاح')
  })

  it('downloads as image via exportComponent', async () => {
    vi.useFakeTimers()
    const wrapper = mountCard()

    await wrapper.findAll('.dropdown-item')[2].trigger('click')
    await vi.advanceTimersByTimeAsync(1000)

    expect(exportComponent).toHaveBeenCalledWith(
      expect.anything(),
      {
        text: 'إنما الأعمال بالنيات',
        reference: 'صحيح البخاري',
        chapterName: 'كتاب بدء الوحى · حديث ١',
        grade: 'صحيح',
      },
      'hadith',
      { expectedWidth: 512 },
    )
    vi.useRealTimers()
  })
})
