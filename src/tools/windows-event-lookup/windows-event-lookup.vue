<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { eventsByCategory } from './windows-event-lookup.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

const search = ref('');
const copiedId = ref<number | null>(null);

const severityColor = {
  Info: 'default',
  Warning: 'warning',
  Error: 'error',
  Critical: 'error',
} as const;

const allEvents = eventsByCategory.flatMap(({ events, category, log }) =>
  events.map(e => ({ ...e, category, log })),
);

const { searchResult } = useFuzzySearch({
  search,
  data: allEvents,
  options: {
    keys: [{ name: 'id', weight: 3 }, { name: 'name', weight: 2 }, 'description', 'category', 'log'],
  },
});

const filtered = computed(() => {
  if (!search.value) {
    return eventsByCategory;
  }
  return [{ category: t('tools.windows-event-lookup.ui.searchResults'), log: '', events: searchResult.value }];
});

function copyId(id: number) {
  navigator.clipboard.writeText(String(id));
  copiedId.value = id;
  setTimeout(() => {
    copiedId.value = null;
  }, 1500);
}
</script>

<template>
  <div style="flex: 1 1 900px; max-width: 1600px; margin-top: 0; min-width: 0; width: 100%;">
    <c-input-text
      v-model:value="search"
      :placeholder="t('tools.windows-event-lookup.ui.searchPlaceholder')"
      autofocus
      raw-text
      mb-4
    />

    <div v-for="{ events, category, log } of filtered" :key="category" class="wel-section">
      <div class="wel-category-header">
        <span class="kt-heading">{{ tr(category) }}</span>
        <span v-if="log" class="wel-log-badge">{{ log }}</span>
      </div>

      <div class="wel-grid">
        <div
          v-for="{ id, name, description, severity } of events"
          :key="id"
          class="kt-terminal wel-card"
        >
          <div
            class="kt-terminal-bar wel-bar"
            :class="{ 'wel-bar-copied': copiedId === id }"
            :title="copiedId === id ? t('tools.windows-event-lookup.ui.copied') : t('tools.windows-event-lookup.ui.clickToCopyEventId')"
            @click="copyId(id)"
          >
            <code class="wel-id">{{ copiedId === id ? `✓ ${t('tools.windows-event-lookup.ui.copiedShort')}` : id }}</code>
            <span class="wel-severity" :class="`wel-sev-${severityColor[severity]}`">{{ tr(severity) }}</span>
          </div>

          <div class="wel-body">
            <div class="wel-name">
              {{ tr(name) }}
            </div>
            <div class="wel-desc">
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

.wel-section {
  margin-bottom: 32px;
}

.wel-category-header {
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--kt-accent);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  padding: 0 2px 8px;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.15);
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.wel-log-badge {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.35);
  color: var(--kt-accent);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.35);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  white-space: nowrap;
}

/* Phones: a long log name goes under its category and wraps, so the page doesn't scroll sideways. */
@media (max-width: 640px) {
  .wel-category-header { flex-wrap: wrap; overflow-wrap: anywhere; }
  .wel-log-badge { min-width: 0; white-space: normal; overflow-wrap: anywhere; }
}

.wel-grid {
  columns: 260px auto;
  column-gap: 8px;
}
.wel-grid > * {
  break-inside: avoid;
  margin-bottom: 8px;
}

.wel-bar {
  padding: 16px 16px 0 !important;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background 0.1s;
}

.wel-bar-copied {
  background: rgba(var(--kt-accent-rgb), 0.22) !important;
}

.wel-id {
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

.wel-severity {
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

.wel-sev-default  { background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.5); border: 1px solid rgba(255,255,255,0.1); }
.wel-sev-warning  { background: rgba(234,179,8,0.12);   color: #ca8a04; border: 1px solid rgba(234,179,8,0.3); }
.wel-sev-error    { background: rgba(239,68,68,0.12);   color: #f87171; border: 1px solid rgba(239,68,68,0.3); }

.wel-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
/* A pixel less at the sides than 85% gives, so that no line of a card breaks earlier for it */
@media (min-width: 766px) {
  .wel-body { padding-inline: 13PX; }
}

.wel-name {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--kt-heading, var(--kt-accent));
  line-height: 1.3;
  word-break: break-word;
}

.wel-desc {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.78);
  line-height: 1.5;
  padding-top: 4px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

/* ── Light mode ── */
html:not(.dark) .wel-category-header { color: var(--kt-accent) !important; border-bottom-color: rgba(var(--kt-accent-rgb), 0.20) !important; }

html:not(.dark) .wel-log-badge {
  background: rgba(var(--kt-accent-rgb), 0.10) !important;
  color: var(--kt-accent) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.35) !important;
}

html:not(.dark) .wel-id           { color: rgba(0, 0, 0, 0.85) !important; text-shadow: none; }
html:not(.dark) .wel-name         { color: var(--kt-accent) !important; }
html:not(.dark) .wel-desc         { color: rgba(0, 0, 0, 0.60) !important; border-top-color: rgba(0, 0, 0, 0.08) !important; }

html:not(.dark) .wel-sev-default  { background: rgba(0,0,0,0.06) !important; color: rgba(0,0,0,0.45) !important; border-color: rgba(0,0,0,0.12) !important; }
html:not(.dark) .wel-sev-warning  { color: #92600a !important; border-color: rgba(180,120,0,0.35) !important; }
html:not(.dark) .wel-sev-error    { color: #b02020 !important; border-color: rgba(176,32,32,0.35) !important; background: rgba(176,32,32,0.08) !important; }
</style>
