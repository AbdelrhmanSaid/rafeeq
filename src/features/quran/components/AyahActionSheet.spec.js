import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import AyahActionSheet from './AyahActionSheet.vue'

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

const mountSheet = () =>
  mount(AyahActionSheet, {
    props: {
      ayah: { surah: 1, ayah: 1, text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
      surahName: 'الفاتحة',
      online: true,
    },
    global: {
      stubs: {
        BottomSheet: {
          props: ['show', 'title'],
          template: '<div v-if="show"><slot /></div>',
        },
      },
    },
  })

describe('AyahActionSheet', () => {
  beforeEach(() => {
    Object.values(toast).forEach((fn) => fn.mockClear())
    exportComponent.mockReset().mockResolvedValue(true)
    shareComponentImage.mockReset().mockResolvedValue('shared')
    vi.unstubAllGlobals()
  })

  it('copies, shares, and exports an ayah as an image via shared actions', async () => {
    const writeText = vi.fn().mockResolvedValue()
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    const wrapper = mountSheet()

    const items = wrapper.findAll('.bottom-sheet-item')
    const byText = (label) => items.find((item) => item.text().trim() === label)

    await byText('نسخ').trigger('click')
    expect(writeText).toHaveBeenCalledWith('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\n[الفاتحة ١]')
    expect(wrapper.emitted('close')).toHaveLength(1)

    await byText('مشاركة كصورة').trigger('click')
    await new Promise((resolve) => setTimeout(resolve))
    expect(shareComponentImage).toHaveBeenCalledWith(
      expect.anything(),
      { text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', source: 'الفاتحة ١' },
      'ayah',
      { title: 'الفاتحة ١', expectedWidth: 512 },
    )

    await byText('تنزيل كصورة').trigger('click')
    expect(exportComponent).toHaveBeenCalledWith(
      expect.anything(),
      { text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', source: 'الفاتحة ١' },
      'ayah',
      { expectedWidth: 512 },
    )
  })
})
