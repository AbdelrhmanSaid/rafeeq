<script setup>
import { IconBookmark } from '@tabler/icons-vue'
import BottomSheet from '@/shared/ui/BottomSheet.vue'
import StatePanel from '@/shared/ui/StatePanel.vue'
import SurahList from '@/features/quran/components/SurahList.vue'
import BookmarkList from '@/features/quran/components/BookmarkList.vue'
import { useQuranBookmarks } from '@/features/quran/composables/useQuranBookmarks'

defineProps({
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])
const tab = defineModel('tab', { type: String, default: 'surahs' })

const { bookmarks } = useQuranBookmarks()

const TABS = [
  { id: 'surahs', label: 'السور' },
  { id: 'bookmarks', label: 'الإشارات المرجعية' },
]

function onClick(event) {
  if (event.target.closest('a[href]')) emit('close')
}
</script>

<template>
  <BottomSheet :show="show" placement="start" title="الفهرس" @close="emit('close')">
    <div class="index-panel" @click="onClick">
      <div class="btn-group-toggle mb-3" role="group" aria-label="محتوى الفهرس">
        <button
          v-for="item in TABS"
          :key="item.id"
          type="button"
          class="btn-toggle"
          :class="{ active: tab === item.id }"
          :aria-pressed="tab === item.id"
          @click="tab = item.id"
        >
          {{ item.label }}
        </button>
      </div>

      <SurahList v-if="tab === 'surahs'" />
      <BookmarkList v-else-if="bookmarks.length" />
      <StatePanel
        v-else
        :icon="IconBookmark"
        title="لا توجد إشارات مرجعية"
        message="اضغط مطولًا على أي آية واختر لونًا لحفظها هنا."
      />
    </div>
  </BottomSheet>
</template>

<style lang="scss" scoped>
.index-panel {
  padding: 0.25rem 1.25rem 0;
}
</style>
