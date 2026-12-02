<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import { useFetch, useMediaControls, useOnline } from '@vueuse/core'
import { toast } from 'vue-sonner'
import { toArabicNumerals, removeBismillah, normalizeQuranicText } from '@/shared/utils/arabic'
import { API } from '@/shared/constants/api'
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
import { useRadioStore } from '@/features/radio/store'

import LoadingState from '@/shared/ui/LoadingState.vue'
import ErrorState from '@/shared/ui/ErrorState.vue'
import OfflineState from '@/shared/ui/OfflineState.vue'
import TafseerSheet from '@/features/quran/components/TafseerSheet.vue'

const online = useOnline()
const radioStore = useRadioStore()

const TOTAL_AYAHS = 6236
const current = ref(Math.floor(Math.random() * TOTAL_AYAHS) + 1)
const endpoint = computed(() => `${API.quranCloud}/ayah/${current.value}/editions/quran-uthmani,ar.alafasy`)

const { isFetching, data, error, execute } = useFetch(endpoint, { refetch: true }).json().get()
const ayah = computed(() => data.value?.data?.[0])
const recitation = computed(() => data.value?.data?.[1])
const { isRecoveringOnReconnect } = useReconnectExecute(online, execute)

const audio = new Audio()
const { playing: isPlaying, currentTime } = useMediaControls(audio, {
  src: () => recitation.value?.audio,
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

const displayText = computed(() => {
  if (!ayah.value?.text) return ''

  if (ayah.value.surah.number !== 1 && ayah.value.numberInSurah === 1) {
    return removeBismillah(ayah.value.text)
  }

  return ayah.value.text.trim()
})

// The ayah number keeps to the line of the ayah's last word.
const ayahWords = computed(() => {
  const text = displayText.value.trim()
  const at = text.lastIndexOf(' ') + 1
  return { head: text.slice(0, at), last: text.slice(at) }
})

const showTafseer = ref(false)
const tafseerAyah = computed(() =>
  showTafseer.value && ayah.value
    ? { number: ayah.value.number, numberInSurah: ayah.value.numberInSurah, text: displayText.value }
    : null,
)

function fetchRandomAyah() {
  current.value = Math.floor(Math.random() * TOTAL_AYAHS) + 1
}

function nextAyah() {
  current.value = current.value >= TOTAL_AYAHS ? 1 : current.value + 1
}

function prevAyah() {
  current.value = current.value <= 1 ? TOTAL_AYAHS : current.value - 1
}

async function toggleAyahPlayback() {
  if (!recitation.value?.audio) return

  // `playing` becomes false while buffering even though the element is not paused.
  if (!audio.paused) {
    audio.pause()
    return
  }

  try {
    if (radioStore.station) radioStore.stop()
    await audio.play()
  } catch {
    toast.error('تعذر تشغيل التلاوة، برجاء المحاولة مرة أخرى')
  }
}
</script>

<template>
  <div class="card ayah-card" :aria-busy="isFetching || isRecoveringOnReconnect">
    <div v-if="error && !isFetching" class="card-body p-5">
      <OfflineState v-if="!online" :retry="execute" />
      <ErrorState v-else message="حدث خطأ أثناء تحميل الآية، برجاء المحاولة مرة أخرى." :retry="execute" />
    </div>

    <template v-else-if="ayah">
      <div class="ayah-toolbar" :class="{ 'is-stale': isFetching }">
        <span class="chip ayah-surah">
          <IconBookmark size="14" aria-hidden="true" />
          <span>{{ normalizeQuranicText(ayah.surah.name) }}</span>
          <span class="ayah-surah__sep" aria-hidden="true">·</span>
          <span>آية {{ toArabicNumerals(ayah.numberInSurah) }}</span>
        </span>
      </div>

      <div class="card-body pt-3" :class="{ 'is-stale': isFetching }">
        <p class="ayah-text font-quran">
          {{ ayahWords.head
          }}<span class="text-nowrap"
            >{{ ayahWords.last }} <span class="ayah-number">{{ toArabicNumerals(ayah.numberInSurah) }}</span></span
          >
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
            :disabled="!recitation?.audio"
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

    <div v-else class="card-body p-5">
      <LoadingState message="جاري تحميل آية..." />
    </div>

    <TafseerSheet
      :ayah="tafseerAyah"
      has-prev
      has-next
      @prev="prevAyah"
      @next="nextAyah"
      @close="showTafseer = false"
    />
  </div>
</template>

<style lang="scss" scoped>
@import '@/features/quran/styles/ayah-number.css';

.ayah-card {
  position: relative;
  overflow: hidden;
  background: radial-gradient(30rem 12rem at 50% -4rem, var(--app-tint), transparent 70%), var(--app-surface);
}

/* The shown ayah stays, dimmed, while the next one loads, so the buttons don't jump from under the finger. */
.is-stale {
  opacity: 0.4;
}

.ayah-toolbar,
.ayah-card .card-body {
  transition: opacity 0.2s ease;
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
