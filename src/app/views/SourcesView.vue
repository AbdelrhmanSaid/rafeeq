<script setup>
import Page from '@/layout/Page.vue'
import Heading from '@/shared/ui/Heading.vue'

const sources = [
  { title: 'صفحات المصحف', source: 'Quran Foundation', link: 'https://quran.foundation' },
  { title: 'خطوط المصحف', source: 'مجمع الملك فهد', link: 'https://qurancomplex.gov.sa' },
  { title: 'التفاسير', source: 'AlQuran Cloud', link: 'https://alquran.cloud' },
  { title: 'التلاوات والإذاعات', source: 'MP3Quran', link: 'https://www.mp3quran.net' },
  { title: 'إذاعة القاهرة', source: 'إذاعة القرآن الكريم من القاهرة' },
  { title: 'الأذكار', source: 'azkar-db', link: 'https://github.com/osamayy/azkar-db' },
  { title: 'المواقيت والقبلة', source: 'Adhan', link: 'https://github.com/batoulapps/adhan-js' },
  { title: 'خط الواجهة', source: 'ثمانية', link: 'https://font.thmanyah.com' },
  { title: 'خط النصوص', source: 'Kitab', link: 'https://github.com/nuqayah/kitab-font' },
]
</script>

<template>
  <Page>
    <Heading class="mb-4" title="المصادر" />

    <div class="list-group">
      <component
        :is="item.link ? 'a' : 'div'"
        v-for="item in sources"
        :key="item.title"
        :href="item.link"
        :target="item.link && '_blank'"
        :rel="item.link && 'noopener'"
        class="list-group-item d-flex align-items-center gap-3"
        :class="{ 'list-group-item-action': item.link }"
      >
        <span class="flex-shrink-0 text-body">{{ item.title }}</span>
        <span class="ms-auto text-body-secondary text-truncate">{{ item.source }}</span>
      </component>
    </div>
  </Page>
</template>
