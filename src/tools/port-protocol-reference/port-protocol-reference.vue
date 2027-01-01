<script setup lang="ts">
import { useDataI18n } from '@/composable/dataI18n';
import { useShareLink } from '@/composable/shareLink';
import { codeRank, codesFirst } from '@/utils/codesFirst';
import { portCategories } from './port-protocol-reference.constants';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

const PROTOCOLS = ['TCP', 'UDP', 'TCP/UDP'];
const search = ref('');
const filterDangerous = ref(false);
const filterProtocol = ref('');
useShareLink({
  q: search,
  protocol: filterProtocol,
  dangerous: computed({ get: () => (filterDangerous.value ? 'yes' : ''), set: value => (filterDangerous.value = value === 'yes') }),
}, { fits: { protocol: PROTOCOLS, dangerous: ['yes'] } });

const filtered = computed(() => {
  const q = search.value.toLowerCase().trim();
  const groups = portCategories
    .map(({ category, ports }) => ({
      category,
      ports: ports.filter((p) => {
        if (filterDangerous.value && !p.dangerous) {
          return false;
        }
        if (filterProtocol.value && p.protocol !== filterProtocol.value) {
          return false;
        }
        if (!q) {
          return true;
        }
        return (
          String(p.port).includes(q)
          || p.service.toLowerCase().includes(q)
          || p.description.toLowerCase().includes(q)
          || p.protocol.toLowerCase().includes(q)
          || category.toLowerCase().includes(q)
          || (p.notes?.toLowerCase().includes(q) ?? false)
        );
      }),
    }))
    .filter(({ ports }) => ports.length > 0);
  if (!q) {
    return groups;
  }
  // The port with that number first in its group, and the group that has it above the others.
  return groups
    .map(({ category, ports }) => ({ category, ports: codesFirst(ports, q, ({ port }) => [port]) }))
    .sort((a, b) => codeRank(q, [a.ports[0].port]) - codeRank(q, [b.ports[0].port]));
});

const totalVisible = computed(() => filtered.value.reduce((sum, c) => sum + c.ports.length, 0));
</script>

<template>
  <div class="has-own-share" style="flex: 1 1 900px; max-width: none; margin-top: 0;">
    <div class="ppr-search" mb-2 flex flex-wrap gap-3>
      <c-input-text
        v-model:value="search"
        :placeholder="t('tools.portProtocolReference.ui.searchPlaceholder')"
        autofocus
        raw-text
        class="ppr-field"
      />
      <KtSwitch
        v-model:value="filterProtocol"
        :options="['', ...PROTOCOLS].map(value => ({ value, label: value || t('tools.portProtocolReference.ui.allProtocols') }))"
      />
      <button
        type="button"
        class="kt-pill kt-cut kt-cut-choice"
        :aria-pressed="filterDangerous"
        @click="filterDangerous = !filterDangerous"
      >
        {{ t('tools.portProtocolReference.ui.dangerousOnly') }}
      </button>
    </div>

    <SearchTip />

    <div class="mb-4" flex items-center>
      <span class="text-sm op-80">{{ t('tools.portProtocolReference.ui.showingPorts', { count: totalVisible }) }}</span>
      <ShareHere />
    </div>

    <div class="lookup-grid">
      <template v-for="{ ports, category } of filtered" :key="category">
        <LookupCard v-for="p of ports" :key="`${category}-${p.port}-${p.protocol}-${p.service}`" :code="p.port" :tip="t('tools.portProtocolReference.ui.clickToCopy')">
          <template #tags>
            <span class="kt-piece kt-cut-tag" :class="{ 'kt-piece-info': p.protocol === 'TCP', 'kt-piece-good': p.protocol === 'UDP' }">{{ p.protocol }}</span>
            <span v-if="p.dangerous" class="kt-piece kt-piece-medium kt-cut-tag">{{ t('tools.portProtocolReference.ui.dangerousPill') }}</span>
          </template>
          <div>
            <div class="lookup-small">
              {{ tr(category) }}
            </div>
            <div class="lookup-what">
              {{ p.service }}
            </div>
          </div>
          <div class="lookup-line">
            {{ tr(p.description) }}
          </div>
          <div v-if="p.notes" class="ppr-notes kt-cut-tag">
            <CveText :text="tr(p.notes)" />
          </div>
        </LookupCard>
      </template>
    </div>
  </div>
</template>

<style scoped>
.ppr-field { flex: 1; min-width: 200px; }

/* On a phone the last button of the row ends where the field does */
@media (max-width: 765px) {
  .ppr-field { flex: 1 0 100%; }
  .ppr-search .kt-pill { --cut-in: 2PX; flex: 1 1 auto; min-height: 42px; }
}

/* What is dangerous about a port, in the color of its piece */
.ppr-notes {
  padding: 7px 10px;
  background: color-mix(in srgb, #fb923c 18%, var(--cut-under));
  color: #ffc48f;
}
html:not(.dark) .ppr-notes { color: #7a3300; }
</style>
