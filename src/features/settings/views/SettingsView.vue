<script setup>
import { computed, provide } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  IconChevronLeft,
  IconPalette,
  IconClockHour4,
  IconBook2,
  IconSparkles,
  IconDeviceMobile,
  IconCloudDownload,
  IconListCheck,
} from '@tabler/icons-vue'

import Page from '@/layout/Page.vue'
import Heading from '@/shared/ui/Heading.vue'
import { SETTINGS_PAGE_TITLE, SETTINGS_SECTION_LABELS } from '@/features/settings/lib/sections'

import SettingsTheme from '@/features/settings/components/SettingsTheme.vue'
import SettingsFontSize from '@/features/settings/components/SettingsFontSize.vue'
import SettingsPrayerTimes from '@/features/settings/components/SettingsPrayerTimes.vue'
import SettingsReciter from '@/features/settings/components/SettingsReciter.vue'
import SettingsTafseer from '@/features/settings/components/SettingsTafseer.vue'
import SettingsReaderBackground from '@/features/settings/components/SettingsReaderBackground.vue'
import SettingsTajweed from '@/features/settings/components/SettingsTajweed.vue'
import SettingsDownloadAssets from '@/features/settings/components/SettingsDownloadAssets.vue'
import SettingsAutoUpdate from '@/features/settings/components/SettingsAutoUpdate.vue'
import SettingsImportExport from '@/features/settings/components/SettingsImportExport.vue'
import SettingsZekrMoveNext from '@/features/settings/components/SettingsZekrMoveNext.vue'
import SettingsZekrProgress from '@/features/settings/components/SettingsZekrProgress.vue'
import SettingsZekrLeaveConfirmation from '@/features/settings/components/SettingsZekrLeaveConfirmation.vue'
import SettingsZekrVibration from '@/features/settings/components/SettingsZekrVibration.vue'
import SettingsWird from '@/features/settings/components/SettingsWird.vue'
import { isNativeApp } from '@/shared/utils/platform'

const tabs = [
  {
    id: 'appearance',
    label: SETTINGS_SECTION_LABELS.appearance,
    icon: IconPalette,
    sections: [SettingsTheme, SettingsFontSize],
  },
  {
    id: 'prayer',
    label: SETTINGS_SECTION_LABELS.prayer,
    icon: IconClockHour4,
    sections: [SettingsPrayerTimes],
  },
  {
    id: 'quran',
    label: SETTINGS_SECTION_LABELS.quran,
    icon: IconBook2,
    sections: [SettingsReaderBackground, SettingsTajweed, SettingsReciter, SettingsTafseer],
  },
  {
    id: 'azkar',
    label: SETTINGS_SECTION_LABELS.azkar,
    icon: IconSparkles,
    sections: [SettingsZekrMoveNext, SettingsZekrProgress, SettingsZekrLeaveConfirmation, SettingsZekrVibration],
  },
  {
    id: 'wird',
    label: SETTINGS_SECTION_LABELS.wird,
    icon: IconListCheck,
    sections: [SettingsWird],
    ungrouped: true,
  },
  {
    id: 'app',
    label: SETTINGS_SECTION_LABELS.app,
    icon: IconDeviceMobile,
    // The app updates itself through live updates, not the service worker this setting controls.
    sections: isNativeApp ? [SettingsImportExport] : [SettingsAutoUpdate, SettingsImportExport],
  },
  {
    id: 'downloads',
    label: SETTINGS_SECTION_LABELS.downloads,
    icon: IconCloudDownload,
    sections: [SettingsDownloadAssets],
    ungrouped: true,
    // The app ships the Mushaf and the Azkar with it, so there's nothing to download.
    webOnly: true,
  },
].filter((tab) => !(isNativeApp && tab.webOnly))

const route = useRoute()
const activeTab = computed(() => tabs.find((tab) => tab.id === route.params.tab) ?? null)

provide(
  SETTINGS_PAGE_TITLE,
  computed(() => activeTab.value?.label ?? null),
)
</script>

<template>
  <Page v-if="activeTab">
    <Heading class="mb-4" :title="activeTab.label" />

    <div :class="{ 'settings-group': !activeTab.ungrouped }">
      <component v-for="(section, index) in activeTab.sections" :key="index" :is="section" />
    </div>
  </Page>

  <Page v-else>
    <Heading class="mb-4" subtitle-desktop-only title="الإعدادات" subtitle="تعديل الإعدادات المختلفة للتطبيق" />

    <nav class="settings-list" aria-label="أقسام الإعدادات">
      <RouterLink
        v-for="tab in tabs"
        :key="tab.id"
        :to="{ name: 'settings-section', params: { tab: tab.id } }"
        class="settings-row"
      >
        <span class="icon-tile settings-row__icon"><component :is="tab.icon" aria-hidden="true" /></span>
        <span class="settings-row__label">{{ tab.label }}</span>
        <IconChevronLeft class="settings-row__chevron" aria-hidden="true" />
      </RouterLink>
    </nav>
  </Page>
</template>

<style lang="scss" scoped>
.settings-list,
.settings-group {
  overflow: hidden;
  border: 1px solid var(--app-hairline);
  border-radius: var(--bs-border-radius-lg);
  background: var(--app-surface);
  box-shadow: var(--app-shadow-card);
}

.settings-group > :deep(* + *) {
  border-top: 1px solid var(--app-hairline);
}

/* px chrome, so a large text size goes to the label. */
.settings-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 3.5rem;
  padding: 0.625rem 16px;
  color: var(--bs-body-color);
  text-decoration: none;

  & + & {
    border-top: 1px solid var(--app-hairline);
  }

  &:active {
    background: var(--app-surface-active);
  }

  &:focus-visible {
    outline: 2px solid var(--app-focus-ring);
    outline-offset: -2px;
  }
}

@media (hover: hover) and (pointer: fine) {
  .settings-row:hover {
    background: var(--app-surface-hover);
  }
}

.settings-row__icon {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  color: var(--app-primary-ink);

  svg {
    width: 1.2rem;
    height: 1.2rem;
  }
}

[data-bs-theme='dark'] .settings-row__icon {
  color: color-mix(in srgb, var(--bs-primary) 35%, #fff);
}

.settings-row__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.settings-row__chevron {
  flex-shrink: 0;
  width: 1.125rem;
  height: 1.125rem;
  color: var(--bs-secondary-color);
}

[dir='ltr'] .settings-row__chevron {
  transform: scaleX(-1);
}
</style>
