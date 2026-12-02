import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import QiblaView from './QiblaView.vue'

vi.mock('vue-router', () => ({ useRoute: () => ({ query: {} }) }))
vi.mock('@/shared/composables/useIsMobile', () => ({ useIsMobile: () => ref(true) }))
vi.mock('@/shared/utils/geolocation', () => ({
  LOCATION_ERRORS: {},
  getCurrentPosition: () => new Promise(() => {}),
}))

// jsdom has no orientation events.
window.DeviceOrientationEvent ??= class extends Event {}

let wrapper

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.setItem('latitude', '30.0444')
  localStorage.setItem('longitude', '31.2357')
  setActivePinia(createPinia())
  // An iPhone: the permission prompt, which refuses the quiet try on opening, and no absolute event.
  delete window.ondeviceorientationabsolute
  window.DeviceOrientationEvent.requestPermission = async () => 'denied'
})

afterEach(() => {
  wrapper?.unmount()
  vi.useRealTimers()
  localStorage.clear()
  delete window.DeviceOrientationEvent.requestPermission
})

describe('QiblaView', () => {
  it('waits for a first reading from when the compass is allowed, not from when the screen opened', async () => {
    wrapper = mount(QiblaView, { global: { stubs: { Heading: true } } })
    await flushPromises()
    expect(wrapper.text()).toContain('تفعيل البوصلة')

    await vi.advanceTimersByTimeAsync(5000)
    window.DeviceOrientationEvent.requestPermission = async () => 'granted'
    await wrapper.find('.btn-primary').trigger('click')
    await flushPromises()

    expect(wrapper.text()).not.toContain('تعذّرت قراءة البوصلة')

    await vi.advanceTimersByTimeAsync(4000)

    expect(wrapper.text()).toContain('تعذّرت قراءة البوصلة')
  })

  it('says the compass gave no reading a few seconds after opening, where no tap is needed', async () => {
    delete window.DeviceOrientationEvent.requestPermission
    wrapper = mount(QiblaView, { global: { stubs: { Heading: true } } })
    await flushPromises()
    expect(wrapper.text()).not.toContain('تعذّرت قراءة البوصلة')

    await vi.advanceTimersByTimeAsync(4000)

    expect(wrapper.text()).toContain('تعذّرت قراءة البوصلة')
  })
})
