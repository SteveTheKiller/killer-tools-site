<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useShareLink } from '@/composable/shareLink';
import { useStyleStore } from '@/stores/style.store';
import { policyCategories } from './group-policy-reference.constants';

const { t } = useI18n();
const styleStore = useStyleStore();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

const search = ref('');
useShareLink({ q: search });

const severityPiece = { Info: '', Warning: 'kt-piece-medium', Critical: 'kt-piece-high' } as const;

const naValues = [
  'N/A (SAM database)',
  'N/A (audit policy)',
  'N/A (LSA)',
  'N/A (Kerberos policy)',
  'N/A (advanced audit)',
  'N/A (AppLocker policy)',
  'N/A (Folder Redirection)',
];

function hasRegistry(registry: string): boolean {
  return !naValues.includes(registry);
}

function breakRegistry(registry: string): string {
  return registry.replace(/\\/g, '\\\u200B');
}

const filtered = computed(() => {
  const q = search.value.toLowerCase().trim();
  if (!q) {
    return policyCategories;
  }
  return policyCategories
    .map(({ category, policies }) => ({
      category,
      policies: policies.filter(p =>
        p.name.toLowerCase().includes(q)
        || p.path.toLowerCase().includes(q)
        || p.registry.toLowerCase().includes(q)
        || p.description.toLowerCase().includes(q)
        || p.recommendedValue.toLowerCase().includes(q)
        || p.defaultValue.toLowerCase().includes(q)
        || category.toLowerCase().includes(q),
      ),
    }))
    .filter(({ policies }) => policies.length > 0);
});
</script>

<template>
  <div class="has-own-share" style="flex: 1 1 900px; max-width: none; margin-top: 0;">
    <c-input-text
      v-model:value="search"
      :placeholder="t('tools.group-policy-reference.ui.searchPlaceholder')"
      autofocus
      raw-text
    />
    <SearchTip />

    <div v-if="search && styleStore.isSmallScreen" class="lookup-category-header">
      <span class="kt-heading">{{ t('tools.windows-error-codes.ui.searchResults') }}</span>
      <ShareHere />
    </div>

    <div class="lookup-grid" style="--lookup-column: 320px; --lookup-first: 110px">
      <template v-for="{ policies, category } of filtered" :key="category">
        <LookupCard v-for="{ name, path, registry, defaultValue, recommendedValue, description, severity } of policies" :key="name" :name="tr(name)">
          <template #tags>
            <span class="kt-piece kt-cut-tag" :class="severityPiece[severity]">{{ tr(severity) }}</span>
          </template>
          <div class="lookup-small">
            {{ tr(category) }}
          </div>
          <div class="lookup-small">
            {{ path }}
          </div>
          <LookupCopy v-if="hasRegistry(registry)" :value="registry" :tip="t('tools.group-policy-reference.ui.clickToCopyRegistry')">
            {{ breakRegistry(registry) }}
          </LookupCopy>
          <div class="lookup-pair">
            <span>{{ t('tools.group-policy-reference.ui.default') }}</span>
            <span>{{ tr(defaultValue) }}</span>
          </div>
          <div class="lookup-pair">
            <span>{{ t('tools.group-policy-reference.ui.recommended') }}</span>
            <span class="lookup-good">{{ tr(recommendedValue) }}</span>
          </div>
          <div class="lookup-line">
            <CveText :text="tr(description)" />
          </div>
        </LookupCard>
      </template>
    </div>
  </div>
</template>
