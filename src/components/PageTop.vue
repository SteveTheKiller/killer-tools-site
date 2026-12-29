<script setup lang="ts">
// The first area of a page about a program: the words on the left, and its window on the right, from the same height.
// The icons stand under the words, or under the window when that is the shorter side.
defineProps<{ iconsUnder: 'words' | 'window' }>();
</script>

<template>
  <section class="page-top" :class="`icons-under-${iconsUnder}`">
    <div class="page-top-words">
      <slot />
    </div>
    <div class="page-top-window">
      <slot name="window" />
    </div>
    <div class="page-top-facts">
      <slot name="facts" />
    </div>
    <div class="page-top-icons">
      <slot name="icons" />
    </div>
  </section>
</template>

<style scoped>
/* The sizes are those of the apps' own front pages: 1124px across, 602px of them for the window, and text as
   small as theirs. The window is never taller than the screen. */
.page-top { display: grid; grid-template-columns: minmax(0, 1fr) min(602px, 55%, calc((100vh / var(--ui-scale) - 180px) * 1.145)); grid-template-rows: auto auto 1fr; gap: 0 44px; }
.icons-under-words { grid-template-areas: 'words window' 'facts window' 'icons window'; }
.icons-under-window { grid-template-areas: 'words window' 'facts window' 'facts icons'; }
.page-top-words { grid-area: words; min-width: 0; }
.page-top-window { grid-area: window; min-width: 0; }
.page-top-facts { grid-area: facts; min-width: 0; }
.page-top-icons { grid-area: icons; align-self: end; min-width: 0; padding-top: 16px; }

.page-top-words :slotted(h1) { margin: 0; }
.page-top-words :slotted(.page-line) { margin: 16px 0 20px; color: var(--kt-text, #fff); font-size: 14px; line-height: 1.6; }
.page-top-words :slotted(.page-get) { width: 400px; min-height: 48px; padding: 10px 14px; font-size: 15px; }
.page-top-words :slotted(.page-small) { margin: 9px 0 0; color: var(--kt-rail-text, #9a9a9a); font-size: 12.5px; line-height: 1.5; }
.page-top-words :slotted(.page-other) { margin: 9px 0 0; font-size: 13px; }
.page-top-facts :slotted(ul) { display: grid; gap: 5px; margin: 18px 0 0; padding: 0; color: var(--kt-text, #fff); font-size: 13px; line-height: 1.6; list-style: none; }
.page-top-facts :slotted(li) { position: relative; padding-inline-start: 18px; }
.page-top-facts :slotted(li)::before { content: '\2022'; position: absolute; inset-inline-start: 2px; color: var(--kt-accent); }
html:not(.dark) .page-top-words :slotted(.page-line), html:not(.dark) .page-top-facts :slotted(ul) { color: var(--kt-text, #111); }
html:not(.dark) .page-top-words :slotted(.page-small) { color: rgba(0, 0, 0, .74); }

/* On a phone everything stands in one column: the words, the window, the facts, the icons. */
@media (max-width: 892px) {
  .page-top, .icons-under-window { grid-template: 'words' 'window' 'facts' 'icons' / minmax(0, 1fr); }
  .page-top-window { width: min(100%, 602px); margin: 22px auto 0; }
  .page-top-facts :slotted(ul) { margin-top: 22px; }
  .page-top-icons { padding-top: 24px; }
}
@media (max-width: 720px) {
  .page-top-words :slotted(.page-get) { width: 100%; }
}
</style>
