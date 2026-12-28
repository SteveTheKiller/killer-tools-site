<script setup lang="ts">
// An error's text with the icon that tells it apart where the accent is red too.
// Where only the icon has room, name says what is wrong.
defineProps<{ name?: string }>();
</script>

<template>
  <span class="error-text" :role="name ? 'img' : undefined" :aria-label="name" :title="name">
    <icon-mdi-alert-circle aria-hidden="true" />
    <span v-if="$slots.default"><slot /></span>
  </span>
</template>

<style>
.error-text { display: flex; gap: 0.45em; font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace; font-size: 0.7rem; color: #e05555; }
/* One line high, so it stays on the first line of a longer text. */
.error-text > svg { flex: none; width: 1.25em; height: 1lh; }
.error-text[role='img'] { display: inline-flex; vertical-align: middle; }
.kt-alert .error-text, .c-input-text .error-text { font: inherit; color: inherit; }
/* Light's error red. App.vue blackens a tool's text in Light, so this has to win over it. */
html:not(.dark) .error-text.error-text.error-text.error-text { color: #b91c1c !important; }
html:not(.dark) .error-text.error-text.error-text.error-text * { color: inherit !important; }
</style>
