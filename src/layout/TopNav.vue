<script setup>
import { RouterLink } from 'vue-router'
import { IconChevronRight, IconShare3 } from '@tabler/icons-vue'
import { useRadioStore } from '@/features/radio/store'
import { chrome } from '@/layout/chrome'
import { useActiveNav } from '@/layout/useActiveNav'
import { navigation } from '@/layout/navigation'
import { pageHeader } from '@/layout/pageHeader'
import { useBackNavigation } from '@/layout/useBackNavigation'
import { sharePage } from '@/shared/utils/share'
import Logo from '@/shared/ui/Logo.vue'

const radio = useRadioStore()
const { isActive } = useActiveNav()
const { parent, goBack } = useBackNavigation()
const destinations = navigation.filter((item) => item.menus.includes('primary'))
</script>

<template>
  <header class="top-nav" :class="{ 'is-hidden': chrome.hidden }">
    <div class="top-nav__inner container">
      <button
        type="button"
        class="top-nav__action top-nav__back"
        :class="{ 'is-hidden': !parent }"
        :disabled="!parent"
        :aria-hidden="!parent"
        aria-label="رجوع"
        @click="goBack"
      >
        <IconChevronRight size="1.5rem" aria-hidden="true" />
      </button>

      <RouterLink to="/" class="top-nav__brand" aria-label="رفيق">
        <Logo :size="28" />
      </RouterLink>

      <nav class="top-nav__items" aria-label="التنقل الرئيسي">
        <RouterLink
          v-for="item in destinations"
          :key="item.name"
          :to="item.to?.() ?? { name: item.name }"
          class="top-nav-item"
          :class="{ 'is-active': isActive(item.name) }"
          :aria-current="isActive(item.name) ? 'page' : undefined"
        >
          <span class="top-nav-item__icon">
            <component :is="item.icon" />
            <span v-if="item.name === 'radio' && radio.isPlaying" class="top-nav-item__live" aria-hidden="true"></span>
          </span>
          <span class="top-nav-item__label" :data-label="item.label">{{ item.label }}</span>
          <span v-if="item.name === 'radio' && radio.isPlaying" class="visually-hidden">يعمل الآن</span>
        </RouterLink>
      </nav>

      <div v-if="pageHeader.actions.length" class="top-nav__actions">
        <button v-if="pageHeader.status" type="button" class="btn btn-flat px-1" @click="pageHeader.status.onClick">
          <span class="chip" :class="{ 'chip--primary': pageHeader.status.isMain }">{{ pageHeader.status.label }}</span>
        </button>
        <button
          v-for="action in pageHeader.actions"
          :key="action.label"
          type="button"
          class="top-nav__action"
          :aria-label="action.label"
          @click="action.onClick"
        >
          <component :is="action.icon" size="1.25rem" aria-hidden="true" />
        </button>
      </div>

      <button
        v-if="pageHeader.share"
        type="button"
        class="top-nav__action top-nav__action--end"
        aria-label="مشاركة الصفحة"
        @click="sharePage(pageHeader.title)"
      >
        <IconShare3 size="1.25rem" aria-hidden="true" />
      </button>
    </div>
  </header>
</template>

<style lang="scss" scoped>
.top-nav {
  position: sticky;
  top: 0;
  z-index: 1020;
  padding-top: env(safe-area-inset-top, 0px);
  border-bottom: 1px solid var(--app-hairline);
  background: var(--app-glass);
  /* Lightning CSS mishandles a paired -webkit-backdrop-filter declaration. */
  backdrop-filter: blur(20px) saturate(1.6);
  transition:
    transform 0.3s var(--app-ease-out),
    opacity 0.2s ease;

  &.is-hidden {
    transform: translateY(-100%);
    opacity: 0;
    visibility: hidden;
    transition:
      transform 0.25s ease-in,
      opacity 0.2s ease-in,
      visibility 0s 0.25s;
  }
}

.top-nav__inner {
  display: flex;
  align-items: center;
  gap: 2rem;
  height: var(--topnav-height);
}

.top-nav__action {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  color: var(--bs-body-color);
  transition: background-color 0.15s ease;

  &--end {
    margin-inline: auto 0;
  }

  &.is-hidden {
    visibility: hidden;
  }

  &:active {
    background-color: var(--app-tint);
  }

  &:focus-visible {
    outline: 2px solid var(--app-focus-ring);
    outline-offset: -2px;
  }
}

@media (hover: hover) and (pointer: fine) {
  .top-nav__action:hover {
    background-color: var(--app-surface-hover);
  }
}

.top-nav__actions {
  display: flex;
  gap: 0.25rem;
  margin-inline: auto 0;
}

.top-nav__back {
  margin-inline-end: -1.25rem;
}

.top-nav__brand {
  display: flex;
  flex-shrink: 0;
}

.top-nav__items {
  display: flex;
  align-items: stretch;
  gap: 0.25rem;
  height: 100%;
}

.top-nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-inline: 0.875rem;
  color: color-mix(in srgb, var(--bs-body-color) 68%, var(--bs-body-bg));
  font-weight: 500;
  text-decoration: none;

  &:focus-visible {
    outline: 2px solid var(--app-focus-ring);
    outline-offset: -0.75rem;
    border-radius: var(--bs-border-radius);
  }

  &.is-active {
    color: var(--app-primary-ink);
    font-weight: 700;

    &::after {
      content: '';
      position: absolute;
      inset-inline: 0.875rem;
      bottom: -1px;
      height: 2px;
      border-radius: 2px 2px 0 0;
      background: currentColor;
    }

    .top-nav-item__icon svg {
      stroke-width: 2;
    }
  }
}

@media (hover: hover) and (pointer: fine) {
  .top-nav-item:hover:not(.is-active) {
    color: var(--bs-body-color);
  }
}

[data-bs-theme='dark'] .top-nav-item.is-active {
  color: color-mix(in srgb, var(--bs-primary) 35%, #fff);
}

.top-nav-item__label {
  display: inline-flex;
  flex-direction: column;

  &::after {
    content: attr(data-label);
    height: 0;
    overflow: hidden;
    font-weight: 700;
    visibility: hidden;
    user-select: none;
    pointer-events: none;
  }
}

.top-nav-item__icon {
  position: relative;
  display: grid;
  place-items: center;

  svg {
    width: 1.25rem;
    height: 1.25rem;
  }
}

.top-nav-item__live {
  position: absolute;
  top: -0.1rem;
  inset-inline-end: -0.25rem;
  width: 0.45rem;
  height: 0.45rem;
  border: 1.5px solid var(--bs-body-bg);
  border-radius: 50%;
  background-color: var(--bs-danger);
}
</style>
