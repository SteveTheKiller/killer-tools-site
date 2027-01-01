<script setup lang="ts">
// The small line under the field of a tool whose searches can be typed into the address (utils/searchPath.ts)
import { shared } from '@/composable/shareLink';
import { searchLink } from '@/utils/searchPath';
import { withoutSlash } from '@/utils/without-slash';

const route = useRoute();
const { t } = useI18n();
// The tool's own, also while the page is already going to the next one
const link = searchLink(withoutSlash(route.path), { q: String(route.meta.searchExample) });
const isSearched = computed(() => Object.keys(shared.value?.query.value ?? {}).length > 0);
</script>

<template>
  <div class="search-tip" :class="{ 'is-searched': isSearched }">
    {{ t('components.shareLink.tip') }}
    <RouterLink :to="link" dir="ltr">
      killertools.net{{ link }}
    </RouterLink>
  </div>
</template>

<style scoped>
.search-tip {
  margin-block: 8px 16px;
  font-size: 0.75rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.7);
}
html:not(.dark) .search-tip { color: rgba(0, 0, 0, 0.7); }
/* A phone has its room for the results. The space above them stays. */
@media (max-width: 765px) {
  .search-tip.is-searched { height: 0; margin-block: 0 12px; overflow: hidden; visibility: hidden; }
}

/* It goes to the next row in one piece. Broken in the middle, its two parts would be in the wrong order in Arabic. */
.search-tip a {
  display: inline-block;
  max-width: 100%;
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
  overflow-wrap: anywhere;
}
.search-tip a:hover { color: #fff; }
html:not(.dark) .search-tip a:hover { color: #000; }
</style>
