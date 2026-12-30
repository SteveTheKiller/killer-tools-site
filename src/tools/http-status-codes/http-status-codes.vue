<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { codesByCategories } from './http-status-codes.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

// Reference data in the active language; English names stay searchable
const localizedCategories = computed(() => codesByCategories.map(({ category, codes }) => ({
  category: tr(category),
  codes: codes.map(code => ({ ...code, name: tr(code.name), description: tr(code.description), nameEn: code.name })),
})));
const search = ref('');
const copiedValue = ref<string | null>(null);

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
      :placeholder="t('tools.http-status-codes.ui.searchPlaceholder')"
      autofocus
      raw-text
      mb-4
    />

    <div v-for="{ codes, category } of codesByCategoryFiltered" :key="category" class="hsc-section">
      <div class="hsc-category-header">
        <span class="kt-heading">{{ category }}</span>
      </div>

      <div class="hsc-grid">
        <div
          v-for="{ code, description, name, type } of codes"
          :key="code"
          class="kt-terminal hsc-card"
        >
          <div
            class="kt-terminal-bar hsc-bar"
            :class="{ 'hsc-bar-copied': copiedValue === String(code) }"
            :title="copiedValue === String(code) ? t('tools.http-status-codes.ui.copiedTooltip') : t('tools.http-status-codes.ui.clickToCopy')"
            @click="copyValue(String(code))"
          >
            <code class="hsc-code">{{ copiedValue === String(code) ? `✓ ${t('tools.http-status-codes.ui.copiedLabel')}` : code }}</code>
            <span v-if="type !== 'HTTP'" class="hsc-type-pill hsc-type-webdav">{{ type }}</span>
          </div>

          <div class="hsc-body">
            <div class="hsc-name">
              {{ name }}
            </div>
            <div class="hsc-desc">
              {{ description }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kt-terminal-bar { background: var(--kt-term-bar-bg) !important; }

.hsc-section {
  margin-bottom: 32px;
}

.hsc-category-header {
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

.hsc-grid {
  columns: 220px auto;
  column-gap: 8px;
}
.hsc-grid > * {
  break-inside: avoid;
  margin-bottom: 8px;
}

.hsc-bar {
  padding: 16px 16px 0 !important;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background 0.1s;
}

.hsc-bar-copied {
  background: rgba(var(--kt-accent-rgb), 0.22) !important;
}

.hsc-code {
  line-height: 0.8;
  position: relative;
  top: 1.2px;
  flex: 1;
  font-size: 1.35rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.92);
  letter-spacing: 0.05em;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.hsc-type-pill {
  flex-shrink: 0;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 2px 7px;
  border-radius: 4px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.hsc-type-webdav { background: rgba(59,130,246,0.15); color: #60a5fa; border: 1px solid rgba(59,130,246,0.3); }

.hsc-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
/* A pixel less at the sides than 85% gives, so that no line of a card breaks earlier for it */
@media (min-width: 766px) {
  .hsc-body { padding-inline: 13PX; }
}

.hsc-name {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--kt-heading, var(--kt-accent));
  line-height: 1.3;
}

.hsc-desc {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.78);
  line-height: 1.5;
  padding-top: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}
</style>
