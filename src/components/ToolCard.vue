<script setup lang="ts">
import type { Tool } from '@/tools/tools.types';
import { picture } from '@/utils/px';
import FavoriteButton from './FavoriteButton.vue';
import KtIcon from './KtIcon.vue';

const props = defineProps<{ tool: Tool & { category: string } }>();
const { tool } = toRefs(props);

// The Killer apps have their icon and name in one picture, as in the sidebar
const APP_BRAND: Record<string, string> = {
  '/killer-pdf': 'killerpdf',
  '/killer-shell': 'killershell',
  '/killer-scan': 'killerscan',
  '/killer-bench': 'killerbench',
  '/killer-notes': 'killernotes',
  '/killendar': 'killendar',
  '/killer-shot': 'killershot',
};

const brand = computed(() => APP_BRAND[tool.value.path]);

// The link is called what the card says, without the heart's own name in the middle of it
const id = useId();
</script>

<template>
  <router-link :to="tool.path" class="tc-link kt-cut-card" :aria-labelledby="`${id}-name ${id}-new ${id}-text`">
    <div class="kt-terminal tc-card kt-cut-face">
      <div class="kt-terminal-bar tc-bar">
        <div :id="`${id}-name`" class="tc-bar-left">
          <template v-if="brand">
            <img class="tc-wm tc-wm-dark" v-bind="picture(`/brand/${brand}-whole-dark.png`, 32, 'h')" :alt="tool.name">
            <img class="tc-wm tc-wm-light" v-bind="picture(`/brand/${brand}-whole-light.png`, 32, 'h')" :alt="tool.name">
          </template>
          <template v-else>
            <KtIcon v-if="tool.icon" :name="tool.icon" large alive />
            <span class="tc-title">{{ tool.name }}</span>
          </template>
        </div>
        <div class="tc-bar-right">
          <div v-if="tool.isNew || tool.isUpdated" :id="`${id}-new`" class="tc-new kt-cut-tag">
            {{ tool.isNew ? $t('toolCard.new') : $t('toolCard.updated') }}
          </div>
          <FavoriteButton :tool="tool" />
        </div>
      </div>

      <div class="tc-body">
        <div :id="`${id}-text`" class="tc-desc">
          {{ tool.description }}
        </div>
      </div>
    </div>
  </router-link>
</template>

<style scoped>
.tc-link {
  height: 100%;
}

/* The surface comes from the global kt-terminal skin (panel and grain), the shape from kt-cut-paper.css */
.tc-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.tc-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px 0 !important;
}

/* A name in two lines gives way first, down to its longest word. When that isn't enough, the tag goes below the heart,
   and only a word that is longer than the card has room for breaks. */
.tc-bar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 10000;
  max-width: calc(100% - 42PX);
}

.tc-bar-left:has(+ .tc-bar-right .tc-new) {
  max-width: calc(100% - 76PX);
}

.tc-bar-right {
  display: flex;
  flex-wrap: wrap-reverse;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
}

/* The Killer apps' icon and name in one picture. They all have the same free room above and below the art
   (Killer Branding/WORDMARK-SPEC.md), so one height gives every app the same "Killer". With these margins the
   picture takes as much room as the other cards' icons, and the art is in the middle of it. */
.tc-wm {
  flex: none;
  height: 32px;
  width: auto;
  margin-block: 4px -2px;
  display: block;
}

.tc-wm-light {
  display: none;
}

html:not(.dark) .tc-wm-dark {
  display: none;
}

html:not(.dark) .tc-wm-light {
  display: block;
}

/* Card title: plain, in the strongest text color. A marker stroke on every card would be too much. */
.tc-title {
  font-size: 1.15rem;
  font-weight: normal;
  color: #fff;
  letter-spacing: 0.5px;
  line-height: 1.25;
  /* A long word such as "Belichtungsäquivalenz" breaks in a narrow card instead of running out of it, with a hyphen
     where the browser knows the language */
  min-width: 0;
  overflow-wrap: break-word;
  hyphens: auto;
  hyphenate-limit-chars: 13 5 5;
  font-family: var(--kt-font-card-title);
}

/* Past the gray that the shared title bar gives everything in it in Light (kt-terminal.css) */
html:not(.dark) .tc-bar .tc-bar-left .tc-title {
  color: #24231C !important;
}

.tc-new {
  padding: 2px 8px;
  font-size: 0.65rem;
  font-weight: 600;
  background: var(--kt-accent-text, var(--kt-accent));
  color: #0a0a0a;
  white-space: nowrap;
}

.tc-body {
  padding: 8px 14px 12px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.tc-desc {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.55);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* The card is lighter under the pointer, so its words are too */
@media (hover: hover) {
  html.dark .tc-link:hover .tc-desc {
    color: rgba(255, 255, 255, 0.88);
  }
}
</style>
