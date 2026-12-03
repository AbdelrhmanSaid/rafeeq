import { toValue } from 'vue'
import { toast } from 'vue-sonner'
import QuoteImage from '@/shared/ui/QuoteImage.vue'
import { exportComponent, shareComponentImage } from '@/shared/utils/exportImage'

const DEFAULT_EXPECTED_WIDTH = 512

export function useContentActions({ text, title = 'رفيق', image, label = 'النص', onAction } = {}) {
  function resolveImage() {
    const config = toValue(image)
    if (!config) return null
    const {
      component = QuoteImage,
      filePrefix = 'rafeeq',
      expectedWidth = DEFAULT_EXPECTED_WIDTH,
      props,
      ...rest
    } = config
    return {
      component,
      filePrefix,
      expectedWidth,
      props: props ?? rest,
    }
  }

  function copy() {
    const content = toValue(text)
    const noun = toValue(label)
    onAction?.()

    toast.promise(() => navigator.clipboard.writeText(content), {
      loading: 'جاري النسخ...',
      success: `تم نسخ ${noun} بنجاح`,
      error: `حدث خطأ أثناء نسخ ${noun}`,
    })
  }

  async function share() {
    if (!navigator.share) return copy()

    const content = toValue(text)
    const shareTitle = toValue(title)
    const noun = toValue(label)
    onAction?.()

    try {
      await navigator.share({ title: shareTitle, text: content })
      toast.success(`تم مشاركة ${noun} بنجاح`)
    } catch (error) {
      if (error?.name !== 'AbortError') toast.error(`حدث خطأ أثناء مشاركة ${noun}`)
    }
  }

  function downloadImage() {
    const resolved = resolveImage()
    if (!resolved) return
    onAction?.()

    toast.promise(
      () =>
        exportComponent(resolved.component, resolved.props, resolved.filePrefix, {
          expectedWidth: resolved.expectedWidth,
        }),
      {
        loading: 'جاري التصدير...',
        success: 'تم تنزيل الصورة بنجاح',
        error: 'حدث خطأ أثناء تصدير الصورة',
      },
    )
  }

  async function shareImage() {
    const resolved = resolveImage()
    if (!resolved) return
    const shareTitle = toValue(title)
    onAction?.()

    const loadingId = toast.loading('جاري تجهيز الصورة...')
    try {
      const outcome = await shareComponentImage(resolved.component, resolved.props, resolved.filePrefix, {
        title: shareTitle,
        expectedWidth: resolved.expectedWidth,
      })
      toast.dismiss(loadingId)
      if (outcome === 'shared') toast.success('تم مشاركة الصورة بنجاح')
      else if (outcome === 'downloaded') toast.success('تم تنزيل الصورة بنجاح')
    } catch {
      toast.dismiss(loadingId)
      toast.error('حدث خطأ أثناء مشاركة الصورة')
    }
  }

  return {
    copy,
    share,
    downloadImage,
    shareImage,
  }
}
