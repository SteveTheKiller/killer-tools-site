<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { skusByCategory } from './m365-sku-decoder.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

const search = ref('');
const copiedId = ref<string | null>(null);

const tierColor: Record<string, 'default' | 'info' | 'success' | 'warning' | 'error'> = {
  'Business': 'info',
  'Enterprise': 'success',
  'Frontline': 'warning',
  'Add-on': 'default',
  'Education': 'info',
  'Gov': 'error',
};

const allSkus = skusByCategory.flatMap(({ skus, category }) =>
  skus.map(s => ({ ...s, category })),
);

const { searchResult } = useFuzzySearch({
  search,
  data: allSkus,
  options: {
    keys: [
      { name: 'stringId', weight: 3 },
      { name: 'guid', weight: 3 },
      { name: 'name', weight: 2 },
      'description',
      'category',
    ],
  },
});

const filtered = computed(() => {
  if (!search.value) {
    return skusByCategory;
  }
  return [{ category: 'Search results', skus: searchResult.value }];
});

function copyValue(value: string) {
  navigator.clipboard.writeText(value);
  copiedId.value = value;
  setTimeout(() => {
    copiedId.value = null;
  }, 1500);
}
</script>

<template>
  <div style="flex: 1 1 900px; max-width: 1600px; margin-top: 0;">
    <c-input-text
      v-model:value="search"
      :placeholder="t('tools.m365-sku-decoder.ui.searchPlaceholder')"
      autofocus
      raw-text
      mb-4
    />

    <div class="sku-see-also mb-6 text-xs">
      {{ tr('See also:') }} <a href="https://m365maps.com" target="_blank" rel="noopener" class="sku-see-also-link">M365 Maps</a> {{ tr('by Aaron Dinnage') }}
    </div>

    <div v-for="{ skus, category } of filtered" :key="category" class="sku-section">
      <div class="sku-category-header">
        <span class="kt-heading">{{ tr(category) }}</span>
      </div>

      <div class="sku-grid">
        <div
          v-for="{ stringId, name, description, tier } of skus"
          :key="stringId"
          class="kt-terminal sku-card"
        >
          <!-- Tooltip anchors on the header bar like every other lookup page:
               on the body it renders below the card and gets clipped by the
               card's overflow: hidden -->
          <div
            class="kt-terminal-bar sku-bar"
            :title="copiedId === stringId ? t('tools.m365-sku-decoder.ui.copied') : t('tools.m365-sku-decoder.ui.clickToCopy')"
          >
            <span class="sku-tier" :class="`sku-tier-${tierColor[tier]}`">{{ tr(tier) }}</span>
          </div>
          <div
            class="sku-body"
            :class="{ 'sku-body-copied': copiedId === stringId }"
            @click="copyValue(stringId)"
          >
            <div class="sku-name">
              {{ name }}
            </div>
            <code class="sku-string-id">{{ copiedId === stringId ? t('tools.m365-sku-decoder.ui.copiedMark') : stringId }}</code>
            <div class="sku-desc">
              {{ tr(description) }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kt-terminal-bar { background: var(--kt-term-bar-bg) !important; }

.sku-section {
  margin-bottom: 32px;
}

.sku-category-header {
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--kt-accent);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  padding: 0 2px 8px;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  margin-bottom: 12px;
}

.sku-grid {
  columns: 240px auto;
  column-gap: 8px;
}
.sku-grid > * {
  break-inside: avoid;
  margin-bottom: 8px;
}

.sku-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  justify-content: space-between;
  /* 9px vertical: same chip clearance as the NDR lookup bars (41px total) */
  padding: 16px 16px 0 !important;
}

.sku-name {
  font-size: 0.88rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 1);
  line-height: 1.3;
}

.sku-tier {
  flex-shrink: 0;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 2px 7px;
  border-radius: 4px;
  white-space: nowrap;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.sku-tier-info    { background: rgba(59, 130, 246, 0.15); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.3); }
.sku-tier-success { background: rgba(var(--kt-accent-rgb), 0.12);  color: var(--kt-accent); border: 1px solid rgba(var(--kt-accent-rgb), 0.3); }
.sku-tier-warning { background: rgba(234, 179, 8, 0.12);  color: #ca8a04; border: 1px solid rgba(234, 179, 8, 0.3); }
.sku-tier-error   { background: rgba(239, 68, 68, 0.12);  color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); }
.sku-tier-default { background: rgba(255, 255, 255, 0.05); color: rgba(255,255,255,0.5); border: 1px solid rgba(255,255,255,0.1); }

.sku-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  transition: background 0.1s;
}
/* A pixel less at the sides than 85% gives, so that no line of a card breaks earlier for it */
@media (min-width: 766px) {
  .sku-body { padding-inline: 13PX; }
}
.sku-body-copied {
  background: rgba(var(--kt-accent-rgb), 0.12) !important;
}

.sku-string-id {
  display: block;
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--kt-accent);
  letter-spacing: 0.03em;
  word-break: break-all;
}

.sku-string-id:hover {
  color: var(--kt-accent);
}

.sku-desc {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.78);
  line-height: 1.5;
}

.sku-see-also {
  color: rgba(255, 255, 255, 0.4);
}

.sku-see-also-link {
  color: var(--kt-accent);
  text-decoration: none;
}

/* ── Light mode ── */
html:not(.dark) .sku-see-also       { color: rgba(0, 0, 0, 0.50) !important; }
html:not(.dark) .sku-see-also-link  { color: var(--kt-accent) !important; }
html:not(.dark) .sku-category-header { color: var(--kt-accent) !important; border-bottom-color: rgba(var(--kt-accent-rgb), 0.25) !important; }
html:not(.dark) .sku-name           { color: rgba(0, 0, 0, 0.85) !important; }
html:not(.dark) .sku-string-id      { color: var(--kt-accent) !important; }
html:not(.dark) .sku-string-id:hover { color: #083d1a !important; }
html:not(.dark) .sku-desc           { color: rgba(0, 0, 0, 0.65) !important; }
html:not(.dark) .sku-tier-default   { background: rgba(0,0,0,0.06) !important; color: rgba(0,0,0,0.45) !important; border-color: rgba(0,0,0,0.12) !important; }
html:not(.dark) .sku-tier-success   { color: var(--kt-accent) !important; }
html:not(.dark) .sku-tier-error     { color: #b02020 !important; border-color: rgba(176,32,32,0.35) !important; background: rgba(176,32,32,0.10) !important; }
</style>
