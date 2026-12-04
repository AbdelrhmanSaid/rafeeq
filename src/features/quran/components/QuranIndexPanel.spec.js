import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import QuranIndexPanel from '@/features/quran/components/QuranIndexPanel.vue'
import { resetBookmarksForTests } from '@/features/quran/composables/useQuranBookmarks'

const BottomSheet = { props: ['show'], template: '<div v-if="show"><slot /></div>' }
const SurahList = { template: '<a href="/quran/page/2" class="surah">البقرة</a>' }

function mountPanel(props) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/quran/page/:page', name: 'quran-page', component: { template: '<div />' } }],
  })
  return mount(QuranIndexPanel, {
    props: { show: true, ...props },
    global: { plugins: [router], stubs: { BottomSheet, SurahList } },
  })
}

describe('QuranIndexPanel', () => {
  beforeEach(() => {
    localStorage.clear()
    resetBookmarksForTests()
  })

  it('closes when a link in it is followed', async () => {
    const wrapper = mountPanel({ tab: 'surahs' })
    await wrapper.find('.surah').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('stays open when switching tabs', async () => {
    const wrapper = mountPanel({ tab: 'surahs' })
    await wrapper.findAll('.btn-toggle')[1].trigger('click')

    expect(wrapper.emitted('update:tab')).toEqual([['bookmarks']])
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('shows an empty state with no bookmarks', () => {
    const wrapper = mountPanel({ tab: 'bookmarks' })

    expect(wrapper.text()).toContain('لا توجد إشارات مرجعية')
  })
})
