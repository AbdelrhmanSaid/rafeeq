import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SettingsWird from './SettingsWird.vue'
import { useWirdStore } from '@/features/wird/store'

const fetchCategory = vi.hoisted(() =>
  vi.fn(async () => ({ content: [{ text: 'سُبْحَانَ اللَّهِ' }, { text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ' }] })),
)
vi.mock('@/features/azkar/api', () => ({ fetchCategory }))

let wird
let wrapper

const rows = () => wrapper.findAll('.list-group-item').map((row) => row.text())
const sheet = () => document.querySelector('.sheet-root:not(.sheet-leave-active) .sheet')
const field = () => sheet().querySelector('input[type="text"]')

async function click(text) {
  ;[...document.querySelectorAll('button')].find((button) => button.textContent.includes(text)).click()
  await flushPromises()
}

async function flip() {
  sheet().querySelector('.form-check-input').click()
  await flushPromises()
}

async function type(text) {
  field().value = text
  field().dispatchEvent(new Event('input'))
  field().dispatchEvent(new Event('change'))
  await flushPromises()
}

beforeEach(() => {
  setActivePinia(createPinia())
  wird = useWirdStore()
  wrapper = mount(SettingsWird, { attachTo: document.body })
})

afterEach(() => {
  wrapper.unmount()
  localStorage.clear()
})

describe('SettingsWird', () => {
  it('lists the Quran and a few examples, with how much of each is asked for', async () => {
    Object.assign(wird.targets, { 'quran': 5, 'surah-18': 1, 'morning': 1, 'istighfar': 70 })
    await flushPromises()

    expect(rows()).toEqual([
      'ورد القرآن٥ صفحات، كل يوم',
      'سورة الكهفالجمعة',
      'أذكار الصباحكل يوم',
      'أذكار المساءغير مضاف',
      'الاستغفار٧٠ مرة، كل يوم',
      'إضافة سورة أو ذكر',
    ])
  })

  it('adds an item with an amount to type, and takes it out again', async () => {
    await click('ورد القرآن')
    expect(field()).toBe(null)

    await flip()
    expect(field().value).toBe('٢')
    await type('13')
    expect(wird.targets.quran).toBe(13)
    expect(field().value).toBe('١٣')

    await flip()
    expect(wird.hasPlan).toBe(false)
  })

  it('keeps the amount when its field is left empty', async () => {
    wird.setTarget('quran', 5)
    await click('ورد القرآن')
    await type('')

    expect(wird.targets.quran).toBe(5)
    expect(field().value).toBe('٥')
  })

  it('adds a dhikr found without its vowels, and opens it to set its count', async () => {
    await click('إضافة سورة أو ذكر')
    await type('حسبنا')
    await click('الْوَكِيلُ')

    expect(field().value).toBe('١٠٠')
    expect(rows().at(-2)).toContain('حَسْبُنَا اللَّهُ')
  })

  it('offers to try again when the azkar cannot be loaded', async () => {
    fetchCategory.mockRejectedValueOnce(new Error('offline'))
    await click('إضافة سورة أو ذكر')
    expect(sheet().textContent).not.toContain('الْوَكِيلُ')

    await click('إعادة المحاولة')
    expect(sheet().textContent).toContain('الْوَكِيلُ')
  })

  it('adds a dhikr of the reader’s own, and deletes it', async () => {
    await click('إضافة سورة أو ذكر')
    await type('يا حي يا قيوم')
    await click('إضافة ذكر «')
    expect(rows().at(-2)).toContain('يا حي يا قيوم')

    await click('حذف من القائمة')
    expect(sheet()).toBe(null)
    expect(rows().at(-2)).not.toContain('يا حي يا قيوم')
  })

  it('deletes an example, and finds it again as it was rather than as a dhikr to type', async () => {
    await click('سورة الكهف')
    await click('حذف من القائمة')
    expect(rows().join()).not.toContain('سورة الكهف')

    await click('إضافة سورة أو ذكر')
    await type('سوره الكهف')
    expect(sheet().textContent).not.toContain('إضافة ذكر «')
    await click('سورة الكهف')
    expect(rows().at(-2)).toBe('سورة الكهفكل يوم')
  })

  it('keeps an item to the days chosen for it', async () => {
    const toggle = async (day) => {
      sheet().querySelector(`[aria-label="${day}"]`).click()
      await flushPromises()
    }
    wird.setTarget('morning', 1)
    await click('أذكار الصباح')
    await toggle('الخميس')
    await toggle('الاثنين')
    expect(rows()[2]).toBe('أذكار الصباحالاثنين والخميس')

    await toggle('الخميس')
    await toggle('الاثنين')
    expect(rows()[2]).toBe('أذكار الصباحكل يوم')
  })

  it('keeps the Quran in the list, and to every day', async () => {
    wird.setTarget('quran', 5)
    await click('ورد القرآن')
    expect(sheet().textContent).not.toContain('حذف')
    expect(sheet().textContent).not.toContain('الأيام')
  })
})
