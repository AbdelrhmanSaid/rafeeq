import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import TabBar from '@/layout/TabBar.vue'
import { navigation } from '@/layout/navigation'

describe('TabBar', () => {
  it('keeps its links from being dragged on a long press', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        ...navigation.map(({ name }) => ({ path: `/${name}`, name, component: { render: () => null } })),
        { path: '/quran/page/:page', name: 'quran-page', component: { render: () => null } },
      ],
    })
    const wrapper = mount(TabBar, { global: { plugins: [createPinia(), router] } })
    const links = wrapper.findAll('a')

    expect(links.length).toBeGreaterThan(0)
    links.forEach((link) => expect(link.attributes('draggable')).toBe('false'))
  })
})
