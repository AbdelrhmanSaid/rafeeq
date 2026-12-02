<script setup>
import { computed, ref, shallowRef, watch, onUnmounted } from 'vue'
import { useMediaControls, useOnline } from '@vueuse/core'
import { toast } from 'vue-sonner'
import { toArabicNumerals, normalizeQuranicText } from '@/shared/utils/arabic'
import { API } from '@/shared/constants/api'
import surahs from '@/features/quran/data/surahs.js'
import { pageOfAyah, verseAt, verseKey } from '@/features/quran/lib/mushaf'
import { loadPageLayout } from '@/features/quran/lib/mushafStorage'
import {
  IconRefresh,
  IconChevronRight,
  IconChevronLeft,
  IconPlayerPlay,
  IconPlayerPause,
  IconBookmark,
  IconBook2,
} from '@tabler/icons-vue'
import { useReconnectExecute } from '@/shared/composables/useReconnectExecute'

import LoadingState from '@/shared/ui/LoadingState.vue'
import ErrorState from '@/shared/ui/ErrorState.vue'
import OfflineState from '@/shared/ui/OfflineState.vue'
import TafseerSheet from '@/features/quran/components/TafseerSheet.vue'

const online = useOnline()

const TOTAL_AYAHS = 6236
const randomAyah = () => Math.floor(Math.random() * TOTAL_AYAHS) + 1

// The ayah's number across the Quran, 1–6236.
const current = ref(randomAyah())

// The text comes from the Mushaf page the ayah is on, the same file the reader shows.
const ayah = shallowRef(null)
const isFetching = ref(false)
const error = ref(false)

let loadId = 0
async function load() {
  const id = ++loadId
  const number = current.value
  const { surah, ayah: numberInSurah } = verseAt(number)
  isFetching.value = true
  error.value = false
  try {
    const page = await loadPageLayout(pageOfAyah(surah, numberInSurah))
    const text = page.verses[verseKey(surah, numberInSurah)]
    if (!text) throw new Error(`Ayah ${surah}:${numberInSurah} is missing from its page`)
    if (id !== loadId) return
    ayah.value = { number, surah, numberInSurah, text: text.replace(/\s+/g, ' ').trim() }
  } catch {
    if (id === loadId) error.value = true
  } finally {
    if (id === loadId) isFetching.value = false
  }
}

watch(current, load, { immediate: true })

const { isRecoveringOnReconnect } = useReconnectExecute(online, () => (error.value ? load() : undefined))

const surahTitle = computed(() => (ayah.value ? normalizeQuranicText(surahs[ayah.value.surah - 1].name) : ''))

const audio = new Audio()
const { playing: isPlaying, currentTime } = useMediaControls(audio, {
  src: () => (ayah.value ? `${API.ayahAudio}/${ayah.value.number}.mp3` : ''),
})

watch(current, () => {
  isPlaying.value = false
  currentTime.value = 0
})

onUnmounted(() => {
  // Composable refs are already stopped during unmount.
  audio.pause()
  audio.currentTime = 0
})

const showTafseer = ref(false)
const tafseerAyah = computed(() => (showTafseer.value ? ayah.value : null))

function fetchRandomAyah() {
  current.value = randomAyah()
}

function nextAyah() {
  current.value = current.value >= TOTAL_AYAHS ? 1 : current.value + 1
}

function prevAyah() {
  current.value = current.value <= 1 ? TOTAL_AYAHS : current.value - 1
}

async function toggleAyahPlayback() {
  if (!ayah.value) return

  // `playing` becomes false while buffering even though the element is not paused.
  if (!audio.paused) {
    audio.pause()
    return
  }

  try {
    await audio.play()
  } catch {
    toast.error('تعذر تشغيل التلاوة، برجاء المحاولة مرة أخرى')
  }
}
</script>

<template>
  <div class="card ayah-card">
    <div v-if="(isFetching && !ayah) || isRecoveringOnReconnect" class="card-body p-5">
      <LoadingState message="جاري تحميل آية..." />
    </div>

    <div v-else-if="error" class="card-body p-5">
      <OfflineState v-if="!online" :retry="load" />
      <ErrorState v-else message="حدث خطأ أثناء تحميل الآية، برجاء المحاولة مرة أخرى." :retry="load" />
    </div>

    <template v-else-if="ayah">
      <div class="ayah-toolbar">
        <span class="chip ayah-surah">
          <IconBookmark size="14" aria-hidden="true" />
          <span>{{ surahTitle }}</span>
          <span class="ayah-surah__sep" aria-hidden="true">·</span>
          <span>آية {{ toArabicNumerals(ayah.numberInSurah) }}</span>
        </span>
      </div>

      <div class="card-body pt-3">
        <p class="ayah-text font-quran">
          {{ ayah.text }} <span class="ayah-number">{{ toArabicNumerals(ayah.numberInSurah) }}</span>
        </p>
      </div>

      <div class="ayah-footer card-footer">
        <div class="ayah-actions">
          <button class="btn btn-flat btn-icon" @click="prevAyah" title="الآية السابقة" aria-label="الآية السابقة">
            <IconChevronRight size="18" />
          </button>

          <button class="btn btn-flat btn-icon" @click="nextAyah" title="الآية التالية" aria-label="الآية التالية">
            <IconChevronLeft size="18" />
          </button>

          <button
            class="btn btn-flat btn-icon"
            @click="toggleAyahPlayback"
            :title="isPlaying ? 'إيقاف التلاوة' : 'تشغيل التلاوة'"
            :aria-label="isPlaying ? 'إيقاف التلاوة' : 'تشغيل التلاوة'"
          >
            <IconPlayerPause v-if="isPlaying" size="18" />
            <IconPlayerPlay v-else size="18" />
          </button>

          <button class="btn btn-flat btn-icon" @click="showTafseer = true" title="التفسير" aria-label="عرض التفسير">
            <IconBook2 size="18" />
          </button>

          <button class="btn btn-flat btn-icon" @click="fetchRandomAyah" title="آية جديدة" aria-label="تحميل آية جديدة">
            <IconRefresh size="18" />
          </button>
        </div>
      </div>
    </template>

    <TafseerSheet :ayah="tafseerAyah" @close="showTafseer = false" />
  </div>
</template>

<style lang="scss" scoped>
@import '@/features/quran/styles/ayah-number.css';

.ayah-card {
  position: relative;
  overflow: hidden;
  background: radial-gradient(30rem 12rem at 50% -4rem, var(--app-tint), transparent 70%), var(--app-surface);
}

.ayah-toolbar {
  display: flex;
  align-items: center;
  padding: 0.85rem 1rem 0;
}

.ayah-footer {
  display: flex;
  justify-content: center;
  padding: 0.4rem 1rem;
  border-top: 1px solid var(--app-hairline);
}

.ayah-surah {
  min-width: 0;
  /* Kitab keeps dense tashkeel from falling back to mismatched system metrics. */
  font-family: 'Thmanyah Serif Text', 'Thmanyah Sans', 'Kitab', serif;
  font-size: 0.85rem;
  line-height: 1.4;
}

.ayah-surah__sep {
  opacity: 0.5;
}

.ayah-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 18rem;

  .btn {
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 50%;
    color: var(--bs-secondary-color);
    transition:
      background-color 0.2s ease,
      color 0.2s ease;

    @media (hover: hover) and (pointer: fine) {
      &:hover:not(:disabled) {
        background-color: var(--app-tint);
      }
    }
  }
}

.ayah-text {
  margin: 0;
  padding-inline: 0.5rem;
  font-size: clamp(1.5rem, 3vw, 2rem);
  line-height: 2;
  text-align: center;
}
</style>
