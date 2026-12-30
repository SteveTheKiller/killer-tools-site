<script setup lang="ts">
// @ts-expect-error tabler icons type export mismatch
import { IconDragDrop, IconHeart } from '@tabler/icons-vue';
import { useHead } from '@unhead/vue';
import { computed, ref } from 'vue';
import Draggable from 'vuedraggable';
import { config } from '@/config';
import popularity from '@/data/tool-popularity.json';
import { useToolStore } from '@/tools/tools.store';
import { picture } from '@/utils/px';
import ColoredCard from '../components/ColoredCard.vue';
import ToolCard from '../components/ToolCard.vue';

const toolStore = useToolStore();
const { t } = useI18n();

// The bar stays out of the language files, because vue-i18n reads one there as a plural and cuts the text.
const homeTitle = computed(() => `Killer Tools | ${t('metadata.homeTitle')}`);
const homeDescription = computed(() => t('metadata.homeDescription'));
const homeUrl = 'https://killertools.net/';
useHead({
  title: homeTitle,
  link: [
    { rel: 'canonical', href: homeUrl },
  ],
  meta: [
    { name: 'description', content: homeDescription },
    { property: 'og:title', content: homeTitle },
    { property: 'og:description', content: homeDescription },
    { property: 'og:url', content: homeUrl },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:title', content: homeTitle },
    { name: 'twitter:description', content: homeDescription },
  ],
  script: [
    {
      type: 'application/ld+json',
      textContent: computed(() => JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        'name': 'Killer Tools',
        'url': homeUrl,
        'description': homeDescription.value,
        'publisher': {
          '@type': 'Organization',
          'name': 'Killer Tools',
          'url': homeUrl,
        },
      })),
    },
  ],
});
const favoriteTools = computed(() => toolStore.favoriteTools);

function onUpdateFavoriteTools() {
  toolStore.updateFavoriteTools(favoriteTools.value);
}

// ── Sort ──────────────────────────────────────────────────────────────────
type SortMode = 'popular' | 'az' | 'za';
const sortMode = ref<SortMode>('popular');
const sortOrders = computed<{ mode: SortMode, name: string }[]>(() => [
  { mode: 'popular', name: t('pages.home.sortPopular') },
  { mode: 'az', name: t('pages.home.sortAZ') },
  { mode: 'za', name: t('pages.home.sortZA') },
]);

const popularityMap = popularity as Record<string, number>;

// NOT raw pageviews any more, despite the file name: scripts/update-popularity.mjs normalises
// each tool by how long its page has actually existed, scaled back to a full-window equivalent.
// Ranking on raw window totals buried anything added mid-window - KillerNotes was drawing the
// same daily traffic as KillerScan while sitting 74 places below it, purely because its page
// was 12 days old against a 90-day look-back.
function popularityScore(path: string): number {
  return popularityMap[path] ?? 0;
}

const sortedTools = computed(() => {
  const all = [...toolStore.tools];
  if (sortMode.value === 'az') {
    return all.sort((a, b) => a.name.localeCompare(b.name));
  }
  if (sortMode.value === 'za') {
    return all.sort((a, b) => b.name.localeCompare(a.name));
  }
  // popular: sort by popularity score desc, then alpha for ties
  return all.sort((a, b) => {
    const diff = popularityScore(b.path) - popularityScore(a.path);
    return diff !== 0 ? diff : a.name.localeCompare(b.name);
  });
});
</script>

<template>
  <div>
    <div class="grid-wrapper">
      <!-- KillerSetup installs the desktop apps and is no tool of this site, so it stands above the tools -->
      <RouterLink to="/setup" class="home-setup-link kt-cut-card">
        <div class="home-setup kt-terminal kt-cut-face">
          <img class="home-setup-mark" v-bind="picture('/brand/killersetup.png?v=71e9955f', 28)" alt="">
          <img class="home-setup-wm on-dark" v-bind="picture('/brand/killersetup-wordmark-dark.png', 118)" alt="KillerSetup">
          <img class="home-setup-wm on-light" v-bind="picture('/brand/killersetup-wordmark-light.png', 118)" alt="KillerSetup">
          <span>{{ t('tools.setup.description') }}</span>
        </div>
      </RouterLink>
      <div class="grid grid-cols-1 gap-8px lg:grid-cols-3 md:grid-cols-3 sm:grid-cols-2 xl:grid-cols-4">
        <ColoredCard v-if="config.showBanner" :title="$t('home.follow.title')" :icon="IconHeart">
          {{ $t('home.follow.p1') }}
          <a
            href="https://github.com/SteveTheKiller"
            rel="noopener"
            target="_blank"
            :aria-label="$t('home.follow.githubRepository')"
          >GitHub</a>.
          {{ $t('home.follow.thankYou') }}
          <n-icon :component="IconHeart" />
        </ColoredCard>
      </div>

      <transition name="height">
        <div v-if="toolStore.favoriteTools.length > 0">
          <h3 class="mb-5px mt-25px text-neutral-400 font-500">
            {{ $t('home.categories.favoriteTools') }}
            <c-tooltip :tooltip="$t('home.categories.favoritesDndToolTip')">
              <n-icon :component="IconDragDrop" size="18" />
            </c-tooltip>
          </h3>
          <Draggable
            :list="favoriteTools"
            class="grid grid-cols-1 gap-8px lg:grid-cols-3 md:grid-cols-3 sm:grid-cols-2 xl:grid-cols-4"
            ghost-class="ghost-favorites-draggable"
            item-key="name"
            @end="onUpdateFavoriteTools"
          >
            <template #item="{ element: tool }">
              <ToolCard :tool="tool" />
            </template>
          </Draggable>
        </div>
      </transition>

      <div v-if="toolStore.newTools.length > 0">
        <h3 class="home-newest">
          {{ t('home.categories.newestTools') }}
        </h3>
        <div class="grid grid-cols-1 gap-8px lg:grid-cols-3 md:grid-cols-3 sm:grid-cols-2 xl:grid-cols-4">
          <ToolCard v-for="tool in toolStore.newTools" :key="tool.name" :tool="tool" />
        </div>
      </div>

      <!-- All tools with sort controls -->
      <div
        class="home-all-tools-row"
        :class="{ 'home-all-tools-leading': !config.showBanner && toolStore.favoriteTools.length === 0 && toolStore.newTools.length === 0 }"
        style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px;"
      >
        <h3 id="home-all-tools" class="home-all-tools" style="margin: 0;">
          {{ $t('home.categories.allTools') }}
        </h3>
        <div class="home-sort" role="group" aria-labelledby="home-all-tools">
          <button
            v-for="order in sortOrders"
            :key="order.mode"
            class="kt-cut kt-cut-choice"
            type="button"
            :aria-pressed="sortMode === order.mode"
            @click="sortMode = order.mode"
          >
            {{ order.name }}
          </button>
        </div>
      </div>
      <div class="grid grid-cols-1 gap-8px lg:grid-cols-3 md:grid-cols-3 sm:grid-cols-2 xl:grid-cols-4">
        <ToolCard v-for="tool in sortedTools" :key="tool.name" :tool="tool" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
/* One slim row, so the tools stay on the first screen */
.home-setup-link {
  margin-bottom: 12px;
}

.home-setup {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 42px;
  padding: 3px 12px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  line-height: 1.35;

  span {
    margin-inline-start: 10px;
  }
}

html:not(.dark) .home-setup {
  color: rgba(0, 0, 0, 0.82);
}

.home-setup-mark {
  flex: none;
  width: 28px;
  height: 28px;
}

/* The art has more room under the ink than above it, which the top margin evens out */
.home-setup-wm {
  flex: none;
  width: 118px;
  height: auto;
  margin-top: 6px;
}

.home-setup-wm.on-light,
html:not(.dark) .home-setup-wm.on-dark {
  display: none;
}

html:not(.dark) .home-setup-wm.on-light {
  display: block;
}

/* Section headings share the family voice ("All the tools" / "Newest tools") */
.home-newest {
  margin: 0 0 10px;
  font-family: var(--kt-font-card-title);
  font-size: 1.3rem;
  font-weight: normal;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.94);
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);
}

/* "All the tools": with air above the row (it follows the Newest strip) and a touch below */
.home-all-tools-row {
  margin-top: 25px;
  margin-bottom: 10px;
  /* Lines the heading up with the card titles instead of the card edge */
  padding-inline-start: 8px;
}

/* Nothing rendered above it (no banner, favorites, or Newest strip): the row
   leads the page, so the section gap collapses and the scroll container's own
   padding is the air. Class-bound in the template - :first-child cannot work
   here, because the banner's grid div renders (empty) even with the banner off. */
.home-all-tools-row.home-all-tools-leading {
  margin-top: 0;
}

.home-all-tools {
  font-family: var(--kt-font-card-title);
  font-size: 1.3rem;
  font-weight: normal;
  letter-spacing: 0.5px;
  /* Never breaks mid-title; the sort buttons wrap to the next row instead */
  white-space: nowrap;
  color: rgba(255, 255, 255, 0.94);
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);
}

html:not(.dark) .home-all-tools {
  color: #1a1a1a;
  text-shadow: none;
}

.height-enter-active,
.height-leave-active {
  transition: all 0.5s ease-in-out;
  overflow: hidden;
  max-height: 500px;
}

.height-enter-from,
.height-leave-to {
  max-height: 42px;
  overflow: hidden;
  opacity: 0;
  margin-bottom: 0;
}

.ghost-favorites-draggable {
  opacity: 0.4;
  background-color: #ccc;
  border: 2px dashed #666;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.2);
  transform: scale(1.1);
  animation: ghost-favorites-draggable-animation 0.2s ease-out;
}

@keyframes ghost-favorites-draggable-animation {
  0% {
    opacity: 0;
    transform: scale(0.9);
  }
  100% {
    opacity: 0.4;
    transform: scale(1.0);
  }
}

/* Three separate pieces of paper (kt-cut-paper.css). They wrap where a long language has no room for them. */
.home-sort {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  button {
    min-width: 58px;
    min-height: 34px;
    padding: 4px 16px;
    font-family: var(--kt-font-ui);
    font-size: 15px;
    white-space: nowrap;
    cursor: pointer;
  }
}

/* On phones the pieces are as large as a finger needs, and KillerSetup's text has several lines */
@media (max-width: 765px) {
  .home-setup {
    padding-block: 9px;
  }

  .home-sort button {
    min-height: 42px;
  }
}
</style>
