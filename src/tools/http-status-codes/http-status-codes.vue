<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { useShareLink } from '@/composable/shareLink';
import { codesByCategories } from './http-status-codes.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

// Reference data in the active language; English names stay searchable
const localizedCategories = computed(() => codesByCategories.map(({ category, codes }) => ({
  category: tr(category),
  codes: codes.map(code => ({ ...code, name: tr(code.name), description: tr(code.description), nameEn: code.name })),
})));
const search = ref('');
useShareLink({ q: search });

const { searchResult } = useFuzzySearch({
  search,
  data: computed(() => localizedCategories.value.flatMap(({ codes, category }) => codes.map(code => ({ ...code, category })))),
  options: {
    keys: [{ name: 'code', weight: 3 }, { name: 'name', weight: 2 }, { name: 'nameEn', weight: 2 }, 'description', 'category'],
  },
});

const codesByCategoryFiltered = computed(() => {
  if (!search.value) {
    return localizedCategories.value;
  }
  return [{ category: t('tools.http-status-codes.ui.searchResults'), codes: searchResult.value }];
});
</script>

<template>
  <div class="has-own-share" style="flex: 1 1 900px; max-width: none; margin-top: 0;">
    <c-input-text
      v-model:value="search"
      :placeholder="t('tools.http-status-codes.ui.searchPlaceholder')"
      autofocus
      raw-text
    />
    <SearchTip />

    <div v-for="{ codes, category } of codesByCategoryFiltered" :key="category" class="lookup-section">
      <div class="lookup-category-header">
        <span class="kt-heading">{{ category }}</span>
        <ShareHere v-if="search" />
      </div>

      <div class="lookup-grid" style="--lookup-column: 230px">
        <LookupCard v-for="{ code, description, name, type } of codes" :key="code" :code="code" :tip="t('tools.http-status-codes.ui.clickToCopy')">
          <template v-if="type !== 'HTTP'" #tags>
            <span class="kt-piece kt-piece-info kt-cut-tag">{{ type }}</span>
          </template>
          <div class="lookup-what">
            {{ name }}
          </div>
          <div class="lookup-line">
            {{ description }}
          </div>
        </LookupCard>
      </div>
    </div>
  </div>
</template>
