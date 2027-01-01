<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { useShareLink } from '@/composable/shareLink';
import { ndrCategories } from './exchange-ndr-lookup.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

const search = ref('');
useShareLink({ q: search });

const severityPiece = { Info: '', Warning: 'kt-piece-medium', Error: 'kt-piece-high', Critical: 'kt-piece-high' } as const;

const allCodes = ndrCategories.flatMap(({ codes, category }) =>
  codes.map(c => ({ ...c, category })),
);

const { searchResult } = useFuzzySearch({
  search,
  data: allCodes,
  options: {
    keys: [
      { name: 'code', weight: 3 },
      { name: 'name', weight: 2 },
      'description',
      'cause',
      'fix',
      'category',
    ],
  },
});

const filtered = computed(() => {
  if (!search.value) {
    return ndrCategories;
  }
  return [{ category: t('tools.exchange-ndr-lookup.ui.searchResults'), codes: searchResult.value }];
});
</script>

<template>
  <div class="has-own-share" style="flex: 1 1 900px; max-width: none; margin-top: 0;">
    <c-input-text
      v-model:value="search"
      :placeholder="t('tools.exchange-ndr-lookup.ui.searchPlaceholder')"
      autofocus
      raw-text
    />
    <SearchTip />

    <div v-for="{ codes, category } of filtered" :key="category" class="lookup-section">
      <div class="lookup-category-header">
        <span class="kt-heading">{{ tr(category) }}</span>
        <ShareHere v-if="search" />
      </div>

      <div class="lookup-grid" style="--lookup-column: 350px">
        <LookupCard v-for="{ code, name, description, cause, fix, severity } of codes" :key="code" :code="code" :tip="t('tools.exchange-ndr-lookup.ui.clickToCopy')">
          <template #tags>
            <span class="kt-piece kt-cut-tag" :class="severityPiece[severity]">{{ tr(severity) }}</span>
          </template>
          <div class="lookup-what">
            {{ tr(name) }}
          </div>
          <div>{{ tr(description) }}</div>
          <div class="lookup-pair lookup-line">
            <span>{{ t('tools.exchange-ndr-lookup.ui.cause') }}</span>
            <span>{{ tr(cause) }}</span>
          </div>
          <div class="lookup-pair lookup-line">
            <span>{{ t('tools.exchange-ndr-lookup.ui.fix') }}</span>
            <span class="lookup-good">{{ tr(fix) }}</span>
          </div>
        </LookupCard>
      </div>
    </div>
  </div>
</template>
