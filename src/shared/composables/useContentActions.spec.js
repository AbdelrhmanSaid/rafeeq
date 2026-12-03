import { beforeEach, describe, expect, it, vi } from 'vitest'
import QuoteImage from '@/shared/ui/QuoteImage.vue'

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  loading: vi.fn(() => 'loading-id'),
  dismiss: vi.fn(),
  promise: vi.fn((fn) => fn()),
}))
vi.mock('vue-sonner', () => ({ toast }))

const exportComponent = vi.hoisted(() => vi.fn().mockResolvedValue(true))
const shareComponentImage = vi.hoisted(() => vi.fn().mockResolvedValue('shared'))
vi.mock('@/shared/utils/exportImage', () => ({ exportComponent, shareComponentImage }))

const { useContentActions } = await import('./useContentActions')

describe('useContentActions', () => {
  beforeEach(() => {
    Object.values(toast).forEach((fn) => fn.mockClear())
    exportComponent.mockReset().mockResolvedValue(true)
    shareComponentImage.mockReset().mockResolvedValue('shared')
    vi.unstubAllGlobals()
  })

  it('copies text captured before onAction runs', async () => {
    const writeText = vi.fn().mockResolvedValue()
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })

    let current = 'نص للتجربة'
    const onAction = vi.fn(() => {
      current = ''
    })
    const { copy } = useContentActions({ text: () => current, label: 'الآية', onAction })

    copy()
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(writeText).toHaveBeenCalledWith('نص للتجربة')
    expect(toast.promise.mock.calls[0][1].success).toBe('تم نسخ الآية بنجاح')
  })

  it('shares text via navigator.share, ignores AbortError, and falls back to copy when unavailable', async () => {
    const shareMock = vi.fn().mockResolvedValue()
    vi.stubGlobal('navigator', { ...navigator, share: shareMock })

    const { share } = useContentActions({ text: 'النص', title: 'عنوان', label: 'الحديث' })
    await share()
    expect(shareMock).toHaveBeenCalledWith({ title: 'عنوان', text: 'النص' })
    expect(toast.success).toHaveBeenCalledWith('تم مشاركة الحديث بنجاح')

    toast.success.mockClear()
    const abort = Object.assign(new Error('canceled'), { name: 'AbortError' })
    shareMock.mockRejectedValueOnce(abort)
    await share()
    expect(toast.error).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()

    const writeText = vi.fn().mockResolvedValue()
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } })
    await share()
    expect(writeText).toHaveBeenCalledWith('النص')
  })

  it('downloads and shares image immediately using QuoteImage without artificial delay', async () => {
    const onAction = vi.fn()
    const { downloadImage, shareImage } = useContentActions({
      text: 'النص',
      title: 'العنوان',
      onAction,
      image: () => ({
        filePrefix: 'ayah',
        props: { text: 'النص', source: 'سورة الفاتحة ١' },
      }),
    })

    downloadImage()
    expect(exportComponent).toHaveBeenCalledWith(QuoteImage, { text: 'النص', source: 'سورة الفاتحة ١' }, 'ayah', {
      expectedWidth: 512,
    })

    await shareImage()
    expect(shareComponentImage).toHaveBeenCalledWith(QuoteImage, { text: 'النص', source: 'سورة الفاتحة ١' }, 'ayah', {
      title: 'العنوان',
      expectedWidth: 512,
    })
    expect(toast.dismiss).toHaveBeenCalledWith('loading-id')
    expect(toast.success).toHaveBeenCalledWith('تم مشاركة الصورة بنجاح')

    toast.success.mockClear()
    shareComponentImage.mockResolvedValueOnce('downloaded')
    await shareImage()
    expect(toast.success).toHaveBeenCalledWith('تم تنزيل الصورة بنجاح')
    expect(onAction).toHaveBeenCalledTimes(3)
  })
})
