<script setup>
import { computed, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { IconRestore, IconX } from '@tabler/icons-vue'
import { useZekrVibration } from '@/features/azkar/composables/useZekrVibration'
import { useWirdStore } from '@/features/wird/store'
import { itemRoute } from '@/features/wird/lib/itemRoute'
import { useImmersiveChrome } from '@/layout/chrome'
import { useBackNavigation } from '@/layout/useBackNavigation'
import { useScreenWakeLock } from '@/shared/composables/useScreenWakeLock'
import { toArabicNumerals } from '@/shared/utils/arabic'

const props = defineProps({
  id: { type: String, required: true },
})

const wird = useWirdStore()
const { goBack } = useBackNavigation()
const { toggle: toggleBars } = useImmersiveChrome()
const { vibrateOnFinish } = useZekrVibration()

const item = computed(() => wird.items.find(({ id, text }) => id === props.id && text))
const next = computed(() => wird.items.find(({ text, done }) => text && !done))

if (!item.value) useRouter().replace({ name: 'wird' })

useScreenWakeLock()
onMounted(toggleBars)

function count() {
  if (item.value.done) return
  wird.setProgress(props.id, item.value.progress + 1)
  if (item.value.done) vibrateOnFinish()
}
</script>

<template>
  <main v-if="item" class="dhikr" @click="count">
    <div class="d-flex justify-content-between">
      <button type="button" class="btn btn-flat" aria-label="رجوع" @click.stop="goBack">
        <IconX aria-hidden="true" />
      </button>
      <button
        type="button"
        class="btn btn-flat"
        aria-label="تصفير"
        :disabled="!item.progress"
        @click.stop="wird.setProgress(id, 0)"
      >
        <IconRestore aria-hidden="true" />
      </button>
    </div>

    <h1 class="dhikr__text font-quran">{{ item.text }}</h1>

    <div class="dhikr__ring" role="status" :style="{ '--progress': item.progress / item.target }">
      <span class="dhikr__count">{{ toArabicNumerals(item.progress) }}</span>
      <span class="text-body-secondary">من {{ toArabicNumerals(item.target) }}</span>
    </div>

    <button v-if="!item.done" type="button" class="btn btn-flat text-body-secondary">اضغط في أي مكان للعدّ</button>
    <RouterLink
      v-else-if="next"
      :to="itemRoute(next)"
      replace
      class="btn btn-primary dhikr__done text-truncate"
      @click.stop
    >
      التالي: {{ next.name }}
    </RouterLink>
    <button v-else type="button" class="btn btn-primary dhikr__done" @click.stop="goBack">رجوع إلى وردي</button>
  </main>
</template>

<style lang="scss" scoped>
.dhikr {
  position: fixed;
  inset: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto auto;
  gap: 1.5rem;
  padding: calc(env(safe-area-inset-top, 0px) + 0.5rem) max(1rem, 50% - 20rem)
    calc(env(safe-area-inset-bottom, 0px) + 1.5rem);
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
}

.dhikr__text {
  display: grid;
  align-content: safe center;
  overflow-y: auto;
  margin: 0;
  padding-block: 1.5rem;
  /* A long dhikr fades out where it scrolls. */
  mask-image: linear-gradient(#0000, #000 1.5rem calc(100% - 1.5rem), #0000);
  font-size: 1.5rem;
  font-weight: 400;
  line-height: 2;
  text-align: center;
}

.dhikr__ring {
  position: relative;
  display: grid;
  align-content: center;
  justify-self: center;
  width: min(16rem, 35dvh);
  aspect-ratio: 1;
  text-align: center;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: conic-gradient(var(--bs-primary) calc(var(--progress) * 1turn), var(--app-tint-strong) 0);
    mask: radial-gradient(closest-side, #0000 calc(100% - 0.65rem), #000 calc(100% - 0.6rem));
  }
}

.dhikr__count {
  font-size: 3.5rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}

.dhikr__done {
  /* Late, so that quick taps past the last count don't land on the button. */
  animation: dhikr-done 0.25s 0.6s ease-out backwards;
}

/* Side by side, where the height can't hold both. */
@media (max-height: 30rem) {
  .dhikr {
    grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr) auto;
  }

  .dhikr__ring {
    grid-area: 1 / 2 / -1;
    align-self: center;
    width: 60dvh;
  }
}

@keyframes dhikr-done {
  from {
    opacity: 0;
    visibility: hidden;
  }
}
</style>
