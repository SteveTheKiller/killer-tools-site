<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { useShareLink } from '@/composable/shareLink';
import { errorsByCategory } from './windows-error-codes.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

const search = ref('');
useShareLink({ q: search });

const severityPiece = { Info: '', Warning: 'kt-piece-medium', Error: 'kt-piece-high', Critical: 'kt-piece-high' } as const;

const allErrors = errorsByCategory.flatMap(({ errors, category }) =>
  errors.map(e => ({ ...e, category })),
);

const { searchResult } = useFuzzySearch({
  search,
  data: allErrors,
  options: {
    keys: [
      { name: 'hex', weight: 3 },
      { name: 'name', weight: 3 },
      { name: 'decimal', weight: 2 },
      'description',
      'category',
    ],
  },
});

const filtered = computed(() => {
  if (!search.value) {
    return errorsByCategory;
  }
  return [{ category: t('tools.windows-error-codes.ui.searchResults'), errors: searchResult.value }];
});
</script>

<template>
  <div class="has-own-share" style="flex: 1 1 900px; max-width: none; margin-top: 0;">
    <c-input-text
      v-model:value="search"
      :placeholder="t('tools.windows-error-codes.ui.searchPlaceholder')"
      autofocus
      raw-text
    />
    <SearchTip />

    <div v-for="{ errors, category } of filtered" :key="category" class="lookup-section">
      <div class="lookup-category-header">
        <span class="kt-heading">{{ tr(category) }}</span>
        <ShareHere v-if="search" />
      </div>

      <div class="lookup-grid">
        <LookupCard v-for="{ hex, decimal, name, description, severity } of errors" :key="hex" :code="hex" :tip="t('tools.windows-error-codes.ui.clickToCopy')">
          <template #tags>
            <span class="kt-piece kt-cut-tag" :class="severityPiece[severity]">{{ tr(severity) }}</span>
          </template>
          <div class="lookup-what">
            {{ name }}
          </div>
          <div class="lookup-small">
            {{ t('tools.windows-error-codes.ui.decimal', { decimal }) }}
          </div>
          <div class="lookup-line">
            {{ tr(description) }}
          </div>
        </LookupCard>
      </div>
    </div>
  </div>
</template>
