<script setup lang="ts">
import { picture } from '@/utils/px';

// The Killer apps as one row of icons with their names. An address on this site opens here, and an app's own site in a new tab.
defineProps<{ apps: { name: string, icon: string, url: string }[], label: string }>();
</script>

<template>
  <nav class="app-icons" :aria-label="label" :style="{ '--icons': apps.length }">
    <component :is="app.url.startsWith('/') ? 'RouterLink' : 'a'" v-for="app in apps" :key="app.name" v-bind="app.url.startsWith('/') ? { to: app.url } : { href: app.url, target: '_blank', rel: 'noopener' }">
      <img v-bind="picture(`/brand/${app.icon}`, 44)" alt="">
      <span dir="ltr">{{ app.name }}</span>
    </component>
  </nav>
</template>

<style scoped>
.app-icons { display: grid; grid-template-columns: repeat(var(--icons), minmax(0, 1fr)); gap: 12px 4px; margin: 28px 0 24px; }
.app-icons a { display: grid; justify-items: center; gap: 4px; border-radius: var(--kt-corner); color: inherit; font-size: 12px; text-align: center; text-decoration: none; transition: transform .12s; }
/* The family pop, as on the cards */
.app-icons a:hover { transform: translateY(-3px); }
.app-icons a:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: 2px; }
.app-icons img { width: 44px; height: 44px; object-fit: contain; }
@media (max-width: 640px) {
  .app-icons { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .app-icons a { font-size: 11px; }
}
@media (max-width: 359px) {
  .app-icons a { font-size: 10px; }
}
</style>
