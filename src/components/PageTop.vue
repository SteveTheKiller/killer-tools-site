<script setup lang="ts">
import { picture } from '@/utils/px';

// The first area of a page about a program, laid out like the apps' own sites: the name over both columns,
// the words, the buttons and the facts on the left, the program's window on the right, and a row of icons across.
defineProps<{ download: string, downloadLine: string, facts: string[] }>();
const { t } = useI18n();
</script>

<template>
  <section class="page-top">
    <div class="page-top-name">
      <slot name="name" />
    </div>
    <div class="page-top-columns">
      <div class="page-top-words">
        <slot />
        <a class="page-get setup-download mcp-download" :href="download" target="_blank" rel="noopener">
          <img v-bind="picture('/brand/killersetup.png?v=71e9955f', 38)" alt="">
          <span><b>{{ t('pages.mcp.setup.get') }}</b><small dir="ltr">{{ downloadLine }}</small></span>
        </a>
        <!-- The site's outlined buttons (kt-search-btn) -->
        <slot name="others" />
        <ul>
          <li v-for="fact in facts" :key="fact">
            {{ fact }}
          </li>
        </ul>
      </div>
      <div class="page-top-window">
        <slot name="window" />
      </div>
    </div>
    <slot name="icons" />
  </section>
</template>

<style scoped>
/* The measures are those of the apps' sites: 400px for the buttons, and 602 x 376px for the window at most. The words
   take the rest of the width. A page with a smaller window gives sizes of its own with the variables, and then the
   two columns stand in the middle of the page. */
.page-top-name { display: flex; justify-content: center; padding: 28px 0; }
.page-top-columns { display: flex; justify-content: center; align-items: var(--columns-align, stretch); gap: var(--columns-gap, 44px); }
.page-top-words { flex: var(--words-flex, 1 1 0); min-width: 0; }
.page-top-window { flex: 0 1 var(--window-width, 602px); min-width: 0; }

/* The site has no filled button, so this is the one from the apps' sites, in the site's button font. */
.page-get { display: flex; align-items: center; justify-content: center; gap: 12px; width: 100%; max-width: var(--button-width, 400px); min-height: 62px; margin: 18px 0 10px; padding: 10px 14px; border-radius: 6px; background: var(--kt-accent); color: var(--kt-modal, #0a0a0a); font-family: var(--kt-font-menu); line-height: 1.25; text-decoration: none; transition: filter .15s; }
.page-get img { flex: none; width: 38px; height: 38px; }
.page-get b, .page-get small { display: block; }
.page-get b { font-size: 17px; }
.page-get small { font-size: 13px; }
.page-get:hover { filter: brightness(1.1); }
.page-get:focus-visible { outline: 2px solid var(--kt-text, #fff); outline-offset: 3px; }
html:not(.dark) .page-get:focus-visible { outline-color: var(--kt-text, #111); }
/* The outlined button is made for one short word. Here it is as wide as the button above it. */
.page-top-words :slotted(.kt-search-btn) { width: 100%; max-width: var(--button-width, 400px); margin-bottom: 8px; text-decoration: none; }

ul { display: grid; gap: 5px; margin: 14px 0 0; padding-inline-start: 20px; list-style: disc; }
li::marker { color: var(--kt-accent); }

@media (max-width: 892px) {
  .page-top-name { padding: 12px 0 20px; }
  .page-top-columns { flex-direction: column; gap: 24px; }
  .page-top-words { flex: none; }
  .page-top-window { flex: none; width: min(100%, var(--window-width, 602px)); margin: 0 auto; }
}
/* An even height, so that the icon in the middle doesn't lie between two pixels */
@media (min-width: 766px) {
  .page-get { min-height: 52PX; }
}
</style>
