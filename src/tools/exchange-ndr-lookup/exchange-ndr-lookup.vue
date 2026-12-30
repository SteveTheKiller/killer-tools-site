<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { ndrCategories } from './exchange-ndr-lookup.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

const search = ref('');
const copiedValue = ref<string | null>(null);

const severityColor = {
  Info: 'default',
  Warning: 'warning',
  Error: 'error',
  Critical: 'error',
} as const;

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

function copyValue(value: string) {
  navigator.clipboard.writeText(value);
  copiedValue.value = value;
  setTimeout(() => {
    copiedValue.value = null;
  }, 1500);
}
</script>

<template>
  <div style="flex: 1 1 900px; max-width: 1600px; margin-top: 0;">
    <c-input-text
      v-model:value="search"
      :placeholder="t('tools.exchange-ndr-lookup.ui.searchPlaceholder')"
      autofocus
      raw-text
      mb-4
    />

    <div v-for="{ codes, category } of filtered" :key="category" class="ndr-section">
      <div class="ndr-category-header">
        <span class="kt-heading">{{ tr(category) }}</span>
      </div>

      <div class="ndr-grid">
        <div
          v-for="{ code, name, description, cause, fix, severity } of codes"
          :key="code"
          class="kt-terminal ndr-card"
        >
          <div
            class="kt-terminal-bar ndr-bar"
            :class="{ 'ndr-bar-copied': copiedValue === code }"
            :title="copiedValue === code ? t('tools.exchange-ndr-lookup.ui.copied') : t('tools.exchange-ndr-lookup.ui.clickToCopy')"
            @click="copyValue(code)"
          >
            <code class="ndr-code">{{ copiedValue === code ? `✓ ${t('tools.exchange-ndr-lookup.ui.copiedShort')}` : code }}</code>
            <span class="ndr-severity" :class="`ndr-sev-${severityColor[severity]}`">{{ tr(severity) }}</span>
          </div>

          <div class="ndr-body">
            <div class="ndr-name">
              {{ tr(name) }}
            </div>
            <div class="ndr-description">
              {{ tr(description) }}
            </div>
            <div class="ndr-kv-block">
              <div class="ndr-kv-row">
                <span class="ndr-kv-label">{{ t('tools.exchange-ndr-lookup.ui.cause') }}</span>
                <span class="ndr-kv-value">{{ tr(cause) }}</span>
              </div>
              <div class="ndr-kv-row">
                <span class="ndr-kv-label">{{ t('tools.exchange-ndr-lookup.ui.fix') }}</span>
                <span class="ndr-kv-value ndr-kv-fix">{{ tr(fix) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kt-terminal-bar { background: var(--kt-term-bar-bg) !important; }

.ndr-section {
  margin-bottom: 32px;
}

.ndr-category-header {
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--kt-accent);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  padding: 0 2px 8px;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.15);
  margin-bottom: 12px;
}

.ndr-grid {
  columns: 350px auto;
  column-gap: 8px;
}
.ndr-grid > * {
  break-inside: avoid;
  margin-bottom: 8px;
}

.ndr-bar {
  padding: 16px 16px 0 !important;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background 0.1s;
}

.ndr-bar-copied {
  background: rgba(var(--kt-accent-rgb), 0.22) !important;
}

.ndr-code {
  line-height: 0.8;
  position: relative;
  top: 1.2px;
  flex: 1;
  font-size: 1.35rem;
  font-weight: normal;
  color: rgba(255, 255, 255, 0.94);
  letter-spacing: 0.05em;
  font-family: var(--kt-font-code);
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);
}

html:not(.dark) .ndr-code {
  color: #1a1a1a;
  text-shadow: none;
}

.ndr-severity {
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

.ndr-sev-default { background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.5); border: 1px solid rgba(255,255,255,0.1); }
.ndr-sev-warning  { background: rgba(234,179,8,0.12);  color: #ca8a04; border: 1px solid rgba(234,179,8,0.3); }
.ndr-sev-error    { background: rgba(239,68,68,0.12);  color: #f87171; border: 1px solid rgba(239,68,68,0.3); }

.ndr-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
/* A pixel less at the sides than 85% gives, so that no line of a card breaks earlier for it */
@media (min-width: 766px) {
  .ndr-body { padding-inline: 13PX; }
}

.ndr-name {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--kt-heading, var(--kt-accent));
  line-height: 1.3;
}

.ndr-description {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.5;
}

.ndr-kv-block {
  border-radius: 5px;
  overflow: hidden;
}

.ndr-kv-row {
  display: grid;
  grid-template-columns: 46px 1fr;
  font-size: 0.75rem;
  padding: 5px 10px;
  gap: 8px;
}

.ndr-kv-row + .ndr-kv-row {
  border-top: 1px solid rgba(var(--kt-accent-rgb), 0.08);
}

.ndr-kv-label {
  color: rgba(255, 255, 255, 0.4);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.68rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding-top: 1px;
}

.ndr-kv-value {
  color: rgba(255, 255, 255, 0.75);
  line-height: 1.5;
}

.ndr-kv-fix {
  color: var(--kt-accent);
}
</style>
