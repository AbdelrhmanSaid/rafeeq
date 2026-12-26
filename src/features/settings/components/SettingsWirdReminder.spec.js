import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { toast } from 'vue-sonner'
import SettingsWirdReminder from './SettingsWirdReminder.vue'
import { useWirdStore } from '@/features/wird/store'

const requestPermissions = vi.hoisted(() => vi.fn())

vi.mock('@capacitor/core', () => ({ Capacitor: { isPluginAvailable: () => true } }))
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { requestPermissions } }))
vi.mock('vue-sonner', () => ({ toast: { error: vi.fn() } }))
vi.mock('@/shared/composables/useIsMobile', () => ({ useIsMobile: () => ref(true) }))

const EVENING = { id: 'evening', name: 'أذكار المساء', reminder: 'Asr' }
const ISTIGHFAR = { id: 'istighfar', name: 'الاستغفار' }

let wird
let wrapper

const open = (item) => (wrapper = mount(SettingsWirdReminder, { props: { item }, attachTo: document.body }))
const toggle = () => wrapper.find('.form-check-input')

async function flip() {
  toggle().element.click()
  await flushPromises()
}

async function choose(text) {
  await wrapper.find('.select-row__button').trigger('click')
  ;[...document.querySelectorAll('[role="radio"]')].find((option) => option.textContent.includes(text)).click()
  await flushPromises()
}

beforeEach(() => {
  setActivePinia(createPinia())
  wird = useWirdStore()
  requestPermissions.mockResolvedValue({ display: 'granted' })
})

afterEach(() => {
  wrapper.unmount()
  localStorage.clear()
})

describe('SettingsWirdReminder', () => {
  it('is off at first, turns on at the item’s own time, and off again', async () => {
    open(EVENING)
    expect(toggle().element.checked).toBe(false)

    await flip()
    expect(wird.reminders.evening).toBe('Asr')
    expect(wrapper.text()).toContain('بعد العصر')

    await flip()
    expect(wird.reminders.evening).toBe('')
    expect(wrapper.find('.select-row').exists()).toBe(false)
  })

  it('starts after Fajr for an item without a time of its own, and takes any other', async () => {
    open(ISTIGHFAR)
    await flip()
    expect(wird.reminders.istighfar).toBe('Fajr')

    await choose('بعد المغرب')
    expect(wird.reminders.istighfar).toBe('Maghrib')

    await choose('في ساعة أختارها')
    expect(wird.reminders.istighfar).toBe('21:00')
    await wrapper.find('input[type="time"]').setValue('17:30')
    expect(wird.reminders.istighfar).toBe('17:30')
  })

  it('keeps its time when the field is emptied', async () => {
    wird.canNotify = true
    wird.reminders.istighfar = '17:30'
    open(ISTIGHFAR)
    const field = wrapper.find('input[type="time"]')
    await field.setValue('')

    expect(wird.reminders.istighfar).toBe('17:30')
    expect(field.element.value).toBe('17:30')
  })

  it('is off while the phone does not allow it, and comes back with its time', async () => {
    wird.reminders.istighfar = '17:30'
    open(ISTIGHFAR)
    expect(toggle().element.checked).toBe(false)
    expect(wrapper.find('.select-row').exists()).toBe(false)

    await flip()
    expect(wird.reminders.istighfar).toBe('17:30')
    expect(wrapper.find('input[type="time"]').element.value).toBe('17:30')
  })

  it('goes back off when the phone refuses its notifications', async () => {
    requestPermissions.mockResolvedValue({ display: 'denied' })
    open(EVENING)
    await flip()

    expect(toggle().element.checked).toBe(false)
    expect(wird.reminders).toEqual({})
    expect(toast.error).toHaveBeenCalledOnce()
  })
})
