<script setup lang="ts">
import type { Tool } from '@/tools/tools.types';
import FavoriteButton from './FavoriteButton.vue';

const props = defineProps<{ tool: Tool & { category: string } }>();
const { tool } = toRefs(props);

// Killer app entries carry their own brand icon + wordmark (same as the sidebar)
const APP_BRAND: Record<string, { icon: string, wm?: string }> = {
  '/killer-pdf': { icon: '/brand/kp-icon.png', wm: 'killerpdf' },
  '/killer-shell': { icon: '/brand/ksh-icon.png', wm: 'killershell' },
  '/killer-scan': { icon: '/brand/ks-icon.png', wm: 'killerscan' },
  '/killer-bench': { icon: '/brand/kb-icon.png', wm: 'killerbench' },
  '/killer-notes': { icon: '/brand/kn-icon.png', wm: 'killernotes' },
  '/killendar': { icon: '/brand/kd-icon.png', wm: 'killendar' },
  '/killer-shot': { icon: '/brand/kst-icon.png', wm: 'killershot' },
  // Its name is plain text until its wordmark is drawn.
  '/setup': { icon: '/brand/killersetup-icon.png' },
};

const brand = computed(() => APP_BRAND[tool.value.path]);
</script>

<template>
  <router-link :to="tool.path" class="tc-link decoration-none outline-none">
    <div class="kt-terminal tc-card">
      <div class="kt-terminal-bar tc-bar">
        <div class="tc-bar-left">
          <template v-if="brand">
            <img class="tc-icon-img" :src="brand.icon" alt="">
            <template v-if="brand.wm">
              <img class="tc-wm tc-wm-dark" :src="`/brand/${brand.wm}-wordmark-dark.png`" :alt="tool.name">
              <img class="tc-wm tc-wm-light" :src="`/brand/${brand.wm}-wordmark-light.png`" :alt="tool.name">
            </template>
            <span v-else class="tc-title">{{ tool.name }}</span>
          </template>
          <template v-else>
            <n-icon class="tc-icon" size="34" :component="tool.icon" />
            <span class="tc-title">{{ tool.name }}</span>
          </template>
        </div>
        <div class="tc-bar-right">
          <div v-if="tool.isNew" class="tc-new">
            {{ $t('toolCard.new') }}
          </div>
          <FavoriteButton :tool="tool" />
        </div>
      </div>

      <div class="tc-body">
        <div class="tc-desc">
          {{ tool.description }}
        </div>
      </div>
    </div>
  </router-link>
</template>

<style scoped>
.tc-link {
  display: block;
  height: 100%;
}

/* Card surface comes from the global kt-terminal skin (panel + grain + accent
   top edge) - same recipe as the killer-scripts cards */
.tc-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  transition: border-color 0.15s;
}

.tc-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px 0 !important;
}

.tc-bar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.tc-bar-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.tc-icon {
  color: rgba(255, 255, 255, 0.45);
  flex-shrink: 0;
}

/* Killer app cards: brand icon + wordmark sized to sit like the title */
.tc-icon-img {
  width: 34px;
  height: 34px;
  object-fit: contain;
  flex-shrink: 0;
}

.tc-wm {
  /* 24.5, not 18. The wordmark PNGs are generated on ONE shared vertical window
     (Killer Branding/make-card-wordmarks.py) so every app's "Killer" is the same size at a
     given height - they used to be cropped to their own ink, which made a lockup with tall
     ascenders render smaller. A shared window is as tall as the tallest lockup and deep
     enough for Lacquer's drips, so the height goes up to keep the rendered text the size it
     already was. */
  height: 24.5px;
  width: auto;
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

/* Card title: heading font in the theme heading color (the accent unless the
   theme defines --kt-heading), matching ks-acronym and km-title */
.tc-title {
  font-size: 1.15rem;
  font-weight: normal;
  color: var(--kt-heading, var(--kt-accent));
  letter-spacing: 0.5px;
  line-height: 1.25;
  font-family: var(--kt-font-card-title);
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);
}

html:not(.dark) .tc-title {
  text-shadow: none;
}

.tc-new {
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 0.65rem;
  font-weight: 600;
  background: var(--kt-accent);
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
</style>
