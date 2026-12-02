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

router.isReady().then(() => {
  app.mount('#app')
})
