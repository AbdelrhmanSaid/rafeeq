import { defineConfig } from 'eslint/config'
import pluginVue from 'eslint-plugin-vue'

export default defineConfig([
  ...pluginVue.configs['flat/essential'],
  {
    rules: {
      'vue/multi-word-component-names': 'off',
      'no-unused-vars': 'error',
    },
  },
  {
    ignores: ['node_modules', 'dist', 'dist-app', 'dev-dist', 'coverage', 'android', 'ios'],
  },
])
