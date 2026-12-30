<script setup lang="ts">
import type { Comparison, DnsRecord, RecordType, ResolverAnswer } from './dns-resolvers.service';
import KtSelect from '@/components/KtSelect.vue';
import { compareResolvers, dnsNamePattern, recordTypes } from './dns-resolvers.service';

// What the page searched for. Each search is a new object, so the same domain searched again is asked again.
const props = defineProps<{ search: { typed: string } }>();

const { t } = useI18n();

const type = ref<RecordType>('A');
const loading = ref(false);
const result = ref<Comparison | null>(null);
const typeOptions = recordTypes.map(value => ({ label: value, value }));

// The name as it was typed, because www can have records of its own. Empty when it isn't a domain.
const name = computed(() => {
  try {
    const host = new URL(`http://${props.search.typed.trim().replace(/^https?:\/\//i, '')}`).hostname.replace(/\.$/, '');
    return dnsNamePattern.test(host) ? host : '';
  }
  catch {
    return '';
  }
});

let latest = 0;
async function compare() {
  const run = ++latest;
  loading.value = name.value !== '';
  if (!name.value) {
    return;
  }
  const answer = await compareResolvers(name.value, type.value);
  // A slower answer to an earlier question must not replace this one.
  if (run === latest) {
    result.value = answer;
    loading.value = false;
  }
}

watch(() => props.search, () => {
  result.value = null;
  void compare();
}, { immediate: true });
watch(type, compare);

const verdict = computed(() => {
  if (loading.value || !result.value) {
    return { tag: 'default', text: t('tools.domain-lookup.ui.dns.comparing') };
  }
  if (result.value.agree !== null) {
    return result.value.agree
      ? { tag: 'success', text: t('tools.domain-lookup.ui.dns.agree') }
      : { tag: 'warning', text: t('tools.domain-lookup.ui.dns.differ') };
  }
  const answered = result.value.resolvers.some(resolver => resolver.answered);
  return { tag: 'info', text: answered ? t('tools.domain-lookup.ui.dns.oneAnswered') : t('tools.domain-lookup.ui.dns.noneAnswered') };
});

const typeNames: Record<number, string> = { 1: 'A', 2: 'NS', 5: 'CNAME', 15: 'MX', 16: 'TXT', 28: 'AAAA', 33: 'SRV', 46: 'RRSIG', 257: 'CAA' };
// A record of another type, such as the CNAME on the way to an address, says which it is.
function otherType(record: DnsRecord) {
  const recordType = typeNames[record.type ?? 0] ?? `TYPE${record.type}`;
  return recordType === result.value?.type ? '' : recordType;
}

function withoutRecords({ answered, status }: ResolverAnswer) {
  if (!answered) {
    return t('tools.domain-lookup.ui.dns.noAnswer');
  }
  if (status === 3) {
    return t('tools.domain-lookup.ui.dns.noName');
  }
  return status === 0 ? t('tools.domain-lookup.ui.dns.noRecord') : t('tools.domain-lookup.ui.dns.failed', { status });
}
</script>

<template>
  <div v-if="name" class="dc-terminal" :aria-busy="loading">
    <div class="dc-terminal-bar">
      <span class="dc-terminal-title">{{ t('tools.domain-lookup.ui.dns.title') }}</span>
      <bdi class="dc-name">{{ name }}</bdi>
      <KtSelect v-model:value="type" class="dc-type" :options="typeOptions" :aria-label="t('tools.domain-lookup.ui.dns.type')" />
    </div>

    <div class="dc-verdict" role="status">
      <span class="kt-tag" :class="`kt-tag-${verdict.tag}`">{{ type }}</span>
      <span>{{ verdict.text }}</span>
    </div>
    <div v-if="result" class="dc-answers" :class="{ 'dc-answers-old': loading }">
      <div v-for="resolver in result.resolvers" :key="resolver.name" class="dc-resolver" :data-test-id="`dns-${resolver.name}`">
        <div class="dc-resolver-bar">
          <span class="dc-resolver-name">{{ resolver.name }}</span>
          <span v-if="resolver.ttl !== null" class="dc-ttl">{{ t('tools.domain-lookup.ui.dns.ttl', { seconds: resolver.ttl }) }}</span>
        </div>
        <div v-for="(record, i) in resolver.answers" :key="i" class="dc-record">
          <span v-if="otherType(record)" class="dc-other">{{ otherType(record) }}</span>
          <bdi>{{ record.data }}</bdi>
        </div>
        <div v-if="resolver.answers.length === 0" class="dc-note">
          {{ withoutRecords(resolver) }}
        </div>
      </div>
    </div>
    <div class="dc-note">
      {{ t('tools.domain-lookup.ui.dns.about') }}
    </div>
  </div>
</template>

<style scoped>
/* The same card as the results around it. Its -terminal names take the shared title and light theme rules. */
.dc-terminal {
  align-self: start;
  padding-bottom: 4px;
  background: var(--kt-term-bg) var(--kt-grain-img, url('/grain-a12.png')) repeat !important;
  background-size: 256px 256px !important;
  border: 1px solid var(--kt-chrome-border, #1f1f1f);
  border-radius: 6px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  transition: border-color 0.15s;
}

.dc-terminal:hover {
  border-color: var(--kt-accent);
}

.dc-terminal-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  padding: 8px 10px 2px;
}

.dc-name {
  flex: 1 1 100px;
  min-width: 0;
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.5);
  overflow-wrap: anywhere;
}

.dc-type {
  flex: 0 0 110px;
}

.dc-verdict {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  font-size: 0.75rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.82);
}

.dc-answers {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
  transition: opacity 0.15s;
}

/* The answer for the type before, until the new one is here */
.dc-answers-old {
  opacity: 0.4;
}

.dc-resolver-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 2px 10px;
  padding: 6px 12px 4px;
}

.dc-resolver-name {
  font-size: 0.75rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.82);
}

.dc-ttl {
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.5);
}

.dc-record {
  padding: 4px 12px;
  font-size: 0.75rem;
  line-height: 1.5;
  color: var(--kt-accent);
  overflow-wrap: anywhere;
}

.dc-other {
  margin-inline-end: 6px;
  color: rgba(255, 255, 255, 0.5);
}

.dc-note {
  padding: 4px 12px 6px;
  font-size: 0.7rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.5);
}

html:not(.dark) .dc-verdict,
html:not(.dark) .dc-resolver-name {
  color: rgba(0, 0, 0, 0.82);
}

html:not(.dark) .dc-name,
html:not(.dark) .dc-ttl,
html:not(.dark) .dc-other,
html:not(.dark) .dc-note {
  color: rgba(0, 0, 0, 0.65) !important;
}
</style>
