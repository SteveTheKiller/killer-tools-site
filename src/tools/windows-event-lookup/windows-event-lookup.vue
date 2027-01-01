<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useFuzzySearch } from '@/composable/fuzzySearch';
import { useShareLink } from '@/composable/shareLink';
import { eventsByCategory } from './windows-event-lookup.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

const search = ref('');
useShareLink({ q: search });

const severityPiece = { Info: '', Warning: 'kt-piece-medium', Error: 'kt-piece-high', Critical: 'kt-piece-high' } as const;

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
</script>

<template>
  <div class="has-own-share" style="flex: 1 1 900px; max-width: none; margin-top: 0; min-width: 0; width: 100%;">
    <c-input-text
      v-model:value="search"
      :placeholder="t('tools.windows-event-lookup.ui.searchPlaceholder')"
      autofocus
      raw-text
    />
    <SearchTip />

    <div v-for="{ events, category, log } of filtered" :key="category" class="lookup-section">
      <div class="lookup-category-header wel-header">
        <span class="kt-heading">{{ tr(category) }}</span>
        <span v-if="log" class="wel-log kt-cut-tag">{{ log }}</span>
        <ShareHere v-if="search" />
      </div>

      <div class="lookup-grid">
        <LookupCard v-for="{ id, name, description, severity } of events" :key="id" :code="id" :tip="t('tools.windows-event-lookup.ui.clickToCopyEventId')">
          <template #tags>
            <span class="kt-piece kt-cut-tag" :class="severityPiece[severity]">{{ tr(severity) }}</span>
          </template>
          <div class="lookup-what">
            {{ tr(name) }}
          </div>
          <div class="lookup-line">
            {{ tr(description) }}
          </div>
        </LookupCard>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Phones: a long log name goes under its category and wraps, so the page doesn't scroll sideways. */
@media (max-width: 640px) {
  .wel-header { flex-wrap: wrap; overflow-wrap: anywhere; }
}

.wel-log {
  min-width: 0;
  padding: 3px 9px;
  background: rgba(0, 0, 0, 0.4);
  color: rgba(255, 255, 255, 0.88);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.75rem;
  letter-spacing: 0.03em;
  text-transform: none;
  overflow-wrap: anywhere;
}
html:not(.dark) .wel-log { background: rgba(0, 0, 0, 0.12); color: rgba(0, 0, 0, 0.8); }
</style>
