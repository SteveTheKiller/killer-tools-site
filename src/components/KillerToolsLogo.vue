<script lang="ts" setup>
import stacked from '@/assets/brand/killertools-stacked.svg?raw';
import whole from '@/assets/brand/killertools-whole.svg?raw';
import words from '@/assets/brand/killertools-words.svg?raw';

// The site's logo in one piece: in two lines in the menu, in one line in the low bar, and only the words there on phones.
// It is drawn in the page, not loaded as a picture, so its eight paints are the theme's own. They are in kt-logo.css.
// A shape may be in the page only once: the second one would take its border from the first.
const props = defineProps<{ shape: 'stacked' | 'whole' | 'words' }>();

const drawings = { stacked, whole, words };
</script>

<template>
  <span class="kt-logo" :class="`kt-logo-${props.shape}`" role="img" aria-label="KillerTools" v-html="drawings[props.shape]" />
</template>
