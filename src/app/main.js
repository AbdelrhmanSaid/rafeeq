import 'bootstrap/js/dist/dropdown'

// First, so back closes an open sheet before the router hears of it.
import { installSheetHistory } from '@/shared/ui/sheetHistory'
import '@/shared/styles/base.scss'
import 'vue-sonner/style.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)
installSheetHistory(router)

// Inline, not isNativeApp, so the web build drops the native chunk entirely.
const native = import.meta.env.MODE === 'native' ? import('@/app/native') : null

// The app never stays unmounted: a native step that fails is skipped.
const beforeMount = native ? native.then(({ startNativeApp }) => startNativeApp(router)).catch(() => {}) : null

router
  .isReady()
  .then(() => beforeMount)
  .then(() => {
    app.mount('#app')
    native?.then(({ onAppMounted }) => onAppMounted())
  })
