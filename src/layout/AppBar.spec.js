import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import AppBar from './AppBar.vue'

describe('AppBar', () => {
  it('keeps a title computed from the route out of the bar', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/section', component: { render: () => null }, meta: { title: () => 'القسم' } }],
    })
    router.push('/section')
    await router.isReady()

    const wrapper = mount(AppBar, { global: { plugins: [router] } })

    expect(wrapper.find('.app-bar__title').text()).toBe('')
  })
})
