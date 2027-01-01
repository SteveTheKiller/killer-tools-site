<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { useShareLink } from '@/composable/shareLink';
import { skusByCategory } from './m365-sku-decoder.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

const search = ref('');
useShareLink({ q: search });

const tierPiece: Record<string, string> = {
  Business: 'kt-piece-info',
  Enterprise: 'kt-piece-good',
  Frontline: 'kt-piece-medium',
  Education: 'kt-piece-info',
  Gov: 'kt-piece-high',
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
  return [{ category: t('tools.windows-error-codes.ui.searchResults'), skus: searchResult.value }];
});
</script>

<template>
  <div class="has-own-share" style="flex: 1 1 900px; max-width: none; margin-top: 0;">
    <c-input-text
      v-model:value="search"
      :placeholder="t('tools.m365-sku-decoder.ui.searchPlaceholder')"
      autofocus
      raw-text
    />
    <SearchTip />

    <div class="mb-6 text-sm op-80">
      {{ tr('See also:') }} <a href="https://m365maps.com" target="_blank" rel="noopener" class="sku-link">M365 Maps</a> {{ tr('by Aaron Dinnage') }}
    </div>

    <div v-for="{ skus, category } of filtered" :key="category" class="lookup-section">
      <div class="lookup-category-header">
        <span class="kt-heading">{{ tr(category) }}</span>
        <ShareHere v-if="search" />
      </div>

      <div class="lookup-grid">
        <LookupCard v-for="{ stringId, name, description, tier } of skus" :key="stringId" :name="name">
          <template #tags>
            <span class="kt-piece kt-cut-tag" :class="tierPiece[tier]">{{ tr(tier) }}</span>
          </template>
          <LookupCopy :value="stringId" :tip="t('tools.m365-sku-decoder.ui.clickToCopy')" />
          <div>{{ tr(description) }}</div>
        </LookupCard>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sku-link { color: var(--kt-accent); }
</style>
