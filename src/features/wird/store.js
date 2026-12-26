import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useEventListener, useIntervalFn, useLocalStorage } from '@vueuse/core'
import { STORAGE_KEYS } from '@/shared/constants/storageKeys'
import { PAGE_COUNT, surahPages } from '@/features/quran/lib/mushaf'
import { normalize } from '@/shared/utils/arabic'
import { dateOfDay, dayKey, shiftDay } from '@/shared/utils/day'
import { EXAMPLES, QURAN, isAskedOn, startingTarget } from '@/features/wird/data/items'

const HISTORY_DAYS = 28

export const useWirdStore = defineStore('wird', () => {
  const targets = useLocalStorage(STORAGE_KEYS.wirdTargets, {})
  // Counted across khatmas, so the page to read next and the khatmas completed both follow from it.
  const pagesRead = useLocalStorage(STORAGE_KEYS.wirdPagesRead, 0)
  // By day: the progress of each item, and whether that was the day's whole wird.
  const log = useLocalStorage(STORAGE_KEYS.wirdLog, {})
  // The reader's own list, after the Quran.
  const added = useLocalStorage(STORAGE_KEYS.wirdItems, EXAMPLES)
  const reminders = useLocalStorage(STORAGE_KEYS.wirdReminders, {})
  // Only the Android app sets this, once it knows that the phone allows its notifications.
  const canNotify = ref(false)

  const today = ref(dayKey())
  const syncToday = () => (today.value = dayKey())
  useIntervalFn(syncToday, 60_000)
  useEventListener(document, 'visibilitychange', syncToday)

  const todayProgress = computed(() => log.value[today.value]?.progress ?? {})
  const progressOf = (id) => todayProgress.value[id] ?? 0

  const catalog = computed(() => [QURAN, ...added.value])
  const hasPlan = computed(() => catalog.value.some(({ id }) => targets.value[id] > 0))

  const khatmas = computed(() => Math.floor(pagesRead.value / PAGE_COUNT))
  // The Mushaf starts over after its last page.
  const pageAfter = (read) => ((read + PAGE_COUNT) % PAGE_COUNT) + 1
  const page = computed({
    get: () => pageAfter(pagesRead.value),
    set: (next) => (pagesRead.value = khatmas.value * PAGE_COUNT + next - 1),
  })

  const quranPages = (target, progress) =>
    Array.from({ length: target }, (_, index) => pageAfter(pagesRead.value - progress + index))

  const items = computed(() =>
    catalog.value
      .filter(({ id, days }) => targets.value[id] > 0 && isAskedOn(today.value, days))
      .map((item) => {
        const target = targets.value[item.id]
        const progress = progressOf(item.id)
        const pages = item.id === QURAN.id ? quranPages(target, progress) : item.surah && surahPages(item.surah)
        return { ...item, target, progress, done: progress >= target, pages }
      }),
  )
  const isComplete = computed(() => items.value.length > 0 && items.value.every((item) => item.done))

  function saveProgress(progress) {
    log.value[today.value] = { progress }
    log.value[today.value].full = isComplete.value
  }

  function setProgress(id, value) {
    if (id === QURAN.id) pagesRead.value = Math.max(0, pagesRead.value + value - progressOf(id))
    saveProgress({ ...todayProgress.value, [id]: value })
  }

  function complete(id) {
    const item = items.value.find((item) => item.id === id)
    if (item && !item.done) setProgress(id, item.target)
  }

  // What today asks for has changed, and with it whether today is complete.
  function updateToday() {
    if (log.value[today.value]) saveProgress(todayProgress.value)
  }

  function setTarget(id, target) {
    targets.value[id] = target
    updateToday()
  }

  function setDays(id, days) {
    added.value = added.value.map((item) => (item.id === id ? { ...item, days } : item))
    updateToday()
  }

  // Returns the id of the one already there when they differ only in their vowels.
  function addItem(item) {
    const words = ({ name, text = name }) => normalize(text)
    const same = catalog.value.find((other) => words(other) === words(item))
    const id = same?.id ?? item.id ?? `own-${Date.now()}`
    if (!same) added.value = [...added.value, { ...item, id }]
    if (!targets.value[id]) setTarget(id, startingTarget(item))
    return id
  }

  function removeItem(id) {
    added.value = added.value.filter((item) => item.id !== id)
    delete targets.value[id]
    delete reminders.value[id]
    updateToday()
  }

  // Only the page the wird stands at counts, so browsing elsewhere in the Mushaf leaves it alone.
  function turnPage(turned) {
    if (targets.value[QURAN.id] > 0 && turned === page.value) {
      setProgress(QURAN.id, progressOf(QURAN.id) + 1)
    } else {
      const ended = items.value.filter(({ surah, pages }) => surah && pages.at(-1) === turned)
      ended.forEach(({ id }) => complete(id))
    }
  }

  const khatmaDate = computed(() => {
    const target = targets.value[QURAN.id]
    if (!target) return null
    const leftToday = Math.max(0, target - progressOf(QURAN.id))
    const leftAfterToday = Math.max(0, PAGE_COUNT - page.value + 1 - leftToday)
    return dateOfDay(shiftDay(today.value, Math.ceil(leftAfterToday / target)))
  })

  function stateOf(day) {
    const { progress = {}, full } = log.value[day] ?? {}
    if (full) return 'full'
    return Object.values(progress).some((value) => value > 0) ? 'some' : 'none'
  }

  const recentDays = computed(() =>
    Array.from({ length: HISTORY_DAYS }, (_, index) => {
      const day = shiftDay(today.value, index - HISTORY_DAYS + 1)
      return { day, state: stateOf(day) }
    }),
  )

  return {
    targets,
    log,
    reminders,
    canNotify,
    today,
    catalog,
    hasPlan,
    items,
    isComplete,
    page,
    khatmas,
    khatmaDate,
    recentDays,
    setTarget,
    setDays,
    addItem,
    removeItem,
    setProgress,
    complete,
    turnPage,
  }
})
