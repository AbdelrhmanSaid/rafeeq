<script setup>
import { RouterView, useRoute } from 'vue-router'
import AppBar from '@/layout/AppBar.vue'
import TopNav from '@/layout/TopNav.vue'
import TabBar from '@/layout/TabBar.vue'
import Footer from '@/layout/Footer.vue'
import { chrome } from '@/layout/chrome'
import InstallBanner from '@/app/pwa/InstallBanner.vue'
import { computed, onMounted, watch } from 'vue'
import { until, useOnline } from '@vueuse/core'
import { Toaster, toast } from 'vue-sonner'
import { useThemeStore } from '@/app/stores/theme'
import { useAppStore } from '@/app/stores/app'
import { useRadioNotifications } from '@/features/radio/composables/useRadioNotifications'
import { useWirdNotifications } from '@/features/wird/composables/useWirdNotifications'
import { registerSW } from 'virtual:pwa-register'
import { dropOldCaches, hasMushafDownloads } from '@/features/quran/lib/mushafStorage'
import { isNativeApp } from '@/shared/utils/platform'
import { mediaPlaying } from '@/shared/utils/mediaSession'

const themeStore = useThemeStore()
const appStore = useAppStore()

useRadioNotifications()
useWirdNotifications()

const route = useRoute()

const online = useOnline()

watch(online, (isOnline) => {
  if (isOnline) {
    toast.success('عاد الاتصال بالإنترنت', { id: 'network', duration: 3000 })
  } else {
    toast('لا يوجد اتصال بالإنترنت', { id: 'network', duration: 5000 })
  }
})
const isEmbedRoute = computed(() => route.path.startsWith('/embed'))

const toastOffset = { bottom: 'calc(var(--navbar-height) + env(safe-area-inset-bottom, 0px) + 24px)' }
const mobileToastOffset = { bottom: 'calc(var(--navbar-height) + 16px)' }
watch(isEmbedRoute, (embed) => document.body.classList.toggle('is-embed', embed), { immediate: true })

let hasReloadedForUpdate = false

// Starting the downloads store re-downloads any offline surah whose pages were evicted.
onMounted(() => {
  dropOldCaches()
  if (isEmbedRoute.value || !hasMushafDownloads()) return
  import('@/features/downloads/store').then(({ useDownloadStore }) => useDownloadStore()).catch(() => {})
})

// The app has no service worker: live updates replace this prompt.
const updateSW = isNativeApp
  ? null
  : registerSW({
      onNeedRefresh() {
        if (isEmbedRoute.value || appStore.autoUpdateServiceWorker) {
          if (hasReloadedForUpdate) return
          hasReloadedForUpdate = true
          until(mediaPlaying)
            .toBe(false)
            .then(() => updateSW(true))
          return
        }

        toast('يتوفر تحديث جديد للتطبيق.', {
          action: {
            label: 'تحديث الآن',
            onClick: () => updateSW(true),
          },
          duration: Infinity,
        })
      },
    })
</script>

<template>
  <div :class="['app-shell', { 'main-content-embed': isEmbedRoute }]">
    <TopNav class="d-none d-lg-block" v-if="!isEmbedRoute" />
    <AppBar class="d-lg-none" v-if="!isEmbedRoute && route.name !== 'home'" />

    <div class="main-content">
      <!-- Built again for each azkar category, as a reminder can lead from one straight to another. -->
      <RouterView :key="route.params.category" />
    </div>

    <Footer class="d-none d-lg-block" v-if="!isEmbedRoute && !chrome.overlay" />

    <TabBar class="d-lg-none" v-if="!isEmbedRoute" />

    <InstallBanner v-if="!isEmbedRoute" />
  </div>

  <Toaster
    :class="{ 'is-hidden': chrome.hidden }"
    container-aria-label="الإشعارات"
    :theme="themeStore.mode"
    position="bottom-center"
    :offset="isEmbedRoute ? undefined : toastOffset"
    :mobile-offset="isEmbedRoute ? undefined : mobileToastOffset"
    :swipe-directions="['left', 'right', 'bottom']"
    :toast-options="{
      style: {
        gap: '20px',
        fontFamily: 'Thmanyah Sans, sans-serif',
      },
    }"
  />
</template>

<style lang="scss" scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
  /*! rtl:begin:ignore */
  padding-left: env(safe-area-inset-left, 0px);
  padding-right: env(safe-area-inset-right, 0px);
  /*! rtl:end:ignore */
}

.main-content {
  flex-grow: 1;
  padding-bottom: calc(var(--navbar-height) + env(safe-area-inset-bottom));
}

.main-content-embed .main-content {
  min-height: 100vh;
  min-height: 100dvh;
  padding-bottom: unset;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
