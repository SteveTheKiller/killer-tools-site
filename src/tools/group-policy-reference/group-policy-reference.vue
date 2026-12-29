<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { policyCategories } from './group-policy-reference.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

const search = ref('');
const copiedValue = ref<string | null>(null);

const severityColor = {
  Info: 'default',
  Warning: 'warning',
  Critical: 'error',
} as const;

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
      :placeholder="t('tools.group-policy-reference.ui.searchPlaceholder')"
      autofocus
      raw-text
      mb-6
    />

    <div class="gpr-grid">
      <template v-for="{ policies, category } of filtered" :key="category">
        <div
          v-for="{ name, path, registry, defaultValue, recommendedValue, description, severity } of policies"
          :key="name"
          class="kt-terminal gpr-card"
        >
          <!-- Titlebar: category + severity pill -->
          <div class="kt-terminal-bar gpr-bar">
            <span class="gpr-category">{{ tr(category) }}</span>
            <span class="gpr-severity" :class="`gpr-sev-${severityColor[severity]}`">{{ tr(severity) }}</span>
          </div>

          <!-- Body -->
          <div class="gpr-body">
            <div class="gpr-name">
              {{ tr(name) }}
            </div>
            <div class="gpr-path">
              {{ path }}
            </div>

            <div
              v-if="hasRegistry(registry)"
              class="gpr-registry"
              :title="copiedValue === registry ? t('tools.group-policy-reference.ui.copied') : t('tools.group-policy-reference.ui.clickToCopyRegistry')"
              :class="{ 'gpr-registry-copied': copiedValue === registry }"
              @click="copyValue(registry)"
            >
              {{ copiedValue === registry ? `✓ ${t('tools.group-policy-reference.ui.copiedShort')}` : breakRegistry(registry) }}
            </div>

            <div class="gpr-kv-block">
              <div class="gpr-kv-row">
                <span class="gpr-kv-label">{{ t('tools.group-policy-reference.ui.default') }}</span>
                <span class="gpr-kv-value">{{ tr(defaultValue) }}</span>
              </div>
              <div class="gpr-kv-row">
                <span class="gpr-kv-label">{{ t('tools.group-policy-reference.ui.recommended') }}</span>
                <span class="gpr-kv-value gpr-kv-recommended">{{ tr(recommendedValue) }}</span>
              </div>
            </div>

            <div class="gpr-desc">
              <CveText :text="tr(description)" />
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.kt-terminal-bar { background: var(--kt-term-bar-bg) !important; }

/* Masonry flow: each card keeps its own height, columns pack independently */
.gpr-grid {
  columns: 300px auto;
  column-gap: 8px;
}
.gpr-grid > * {
  break-inside: avoid;
  margin-bottom: 8px;
}

.gpr-category {
  line-height: 1.1;
  position: relative;
  top: 1px;
  flex: 1;
  font-size: 0.92rem;
  font-weight: normal;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.94);
  font-family: var(--kt-font-card-title);
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);
  /* Long categories wrap to a second line instead of truncating */
  overflow-wrap: anywhere;
  min-width: 0;
}

html:not(.dark) .gpr-category {
  color: #1a1a1a;
  text-shadow: none;
}

.gpr-bar {
  /* 7px vertical: same 41px bar as the NDR lookup (its title line is taller) */
  padding: 16px 16px 0 !important;
  display: flex;
  align-items: center;
  gap: 6px;
  justify-content: space-between;
}

.gpr-name {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--kt-heading, var(--kt-accent));
}

.gpr-severity {
  flex-shrink: 0;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 2px 7px;
  border-radius: 4px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.gpr-sev-default { background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.5); border: 1px solid rgba(255,255,255,0.1); }
.gpr-sev-warning  { background: rgba(234,179,8,0.12);  color: #ca8a04; border: 1px solid rgba(234,179,8,0.3); }
.gpr-sev-error    { background: rgba(239,68,68,0.12);  color: #f87171; border: 1px solid rgba(239,68,68,0.3); }

.gpr-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
/* A pixel less at the sides than 85% gives, so that no line of a card breaks earlier for it */
@media (min-width: 766px) {
  .gpr-body { padding-inline: 13PX; }
  .gpr-bar { padding-inline: 13PX !important; }
}

.gpr-path {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.4;
}

.gpr-registry {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.75rem;
  color: #22d3ee;
  overflow-wrap: break-word;
  word-break: normal;
  cursor: pointer;
  padding: 3px 6px;
  border-radius: 4px;
  border: 1px solid rgba(34, 211, 238, 0.2);
  background: rgba(34, 211, 238, 0.05);
  transition: background 0.1s;
}

.gpr-registry:hover {
  background: rgba(34, 211, 238, 0.12);
  border-color: rgba(34, 211, 238, 0.4);
}

.gpr-registry-copied {
  color: var(--kt-accent) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.4) !important;
  background: rgba(var(--kt-accent-rgb), 0.1) !important;
}

.gpr-kv-block {
  border-radius: 5px;
  overflow: hidden;
}

.gpr-kv-row {
  display: grid;
  grid-template-columns: 100px 1fr;
  font-size: 0.78rem;
  padding: 5px 10px;
}

.gpr-kv-row + .gpr-kv-row {
  border-top: 1px solid rgba(var(--kt-accent-rgb), 0.08);
}

.gpr-kv-label {
  color: rgba(255, 255, 255, 0.4);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.7rem;
  letter-spacing: 0.04em;
}

.gpr-kv-value {
  color: rgba(255, 255, 255, 0.85);
}

/* Phones: a long address or path wraps inside its box. */
@media (max-width: 640px) {
  .gpr-kv-row { grid-template-columns: 100px minmax(0, 1fr); }
  .gpr-kv-value { overflow-wrap: anywhere; }
}

.gpr-kv-recommended {
  /* Semantic green (recommended = good), deliberately NOT the theme accent */
  color: #1ea54c;
}

.gpr-desc {
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.78);
  line-height: 1.5;
  padding-top: 6px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}
</style>
