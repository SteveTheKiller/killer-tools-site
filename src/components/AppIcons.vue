<script setup lang="ts">
// The Killer apps as icons with their names. An address on this site opens here, and an app's own site in a new tab.
defineProps<{ apps: { name: string, icon: string, url: string }[], label: string }>();
</script>

<template>
  <nav class="app-icons" :aria-label="label">
    <component :is="app.url.startsWith('/') ? 'RouterLink' : 'a'" v-for="app in apps" :key="app.name" v-bind="app.url.startsWith('/') ? { to: app.url } : { href: app.url, target: '_blank', rel: 'noopener' }">
      <img :src="`/brand/${app.icon}`" alt="" width="58" height="58">
      <span dir="ltr">{{ app.name }}</span>
    </component>
  </nav>
</template>

<style scoped>
.app-icons { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px 8px; }
.app-icons a { display: grid; align-content: start; justify-items: center; gap: 4px; padding: 4px 0; border-radius: 6px; color: var(--kt-text, #fff); font-size: 13px; line-height: 1.3; text-align: center; text-decoration: none; transition: background .15s; }
html:not(.dark) .app-icons a { color: var(--kt-text, #111); }
.app-icons a:hover { background: color-mix(in srgb, var(--kt-accent) 10%, transparent); }
.app-icons a:focus-visible { outline: 2px solid var(--kt-accent); }
.app-icons img { width: 58px; height: 58px; object-fit: contain; }
@media (max-width: 1599px), (max-height: 859px) {
  .app-icons { gap: 4px 8px; }
  .app-icons img { width: 48px; height: 48px; }
}
@media (max-width: 892px) {
  .app-icons { gap: 12px 4px; }
  .app-icons a { font-size: 12px; }
}
@media (max-width: 359px) {
  .app-icons a { font-size: 10.5px; }
}
</style>
