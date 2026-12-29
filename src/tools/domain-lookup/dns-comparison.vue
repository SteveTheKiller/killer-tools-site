<script setup lang="ts">
import type { Comparison, DnsRecord, RecordType, ResolverAnswer } from './dns-resolvers.service';
import KtSelect from '@/components/KtSelect.vue';
import { compareResolvers, dnsNamePattern, recordTypes } from './dns-resolvers.service';

const { t } = useI18n();

const name = ref('');
const type = ref<RecordType>('A');
const loading = ref(false);
const invalid = ref(false);
const result = ref<Comparison | null>(null);
const typeOptions = recordTypes.map(value => ({ label: value, value }));

let latest = 0;
async function compare() {
  const asked = name.value.trim().toLowerCase().replace(/\.$/, '');
  invalid.value = asked !== '' && !dnsNamePattern.test(asked);
  if (asked === '' || invalid.value) {
    result.value = null;
    return;
  }
  const run = ++latest;
  loading.value = true;
  const answer = await compareResolvers(asked, type.value);
  // A slower answer to an earlier question must not replace this one.
  if (run === latest) {
    result.value = answer;
    loading.value = false;
  }
}

// The page's own search fills this in too, with the name as it was typed, because www can have records of its own.
defineExpose({
  show(typed: string) {
    name.value = typed.trim().replace(/^https?:\/\//i, '').replace(/[/?#:].*$/, '');
    return compare();
  },
});

const verdict = computed(() => {
  const answered = result.value?.resolvers.filter(resolver => resolver.answered).length ?? 0;
  if (result.value?.agree != null) {
    return result.value.agree
      ? { tag: 'success', text: t('tools.domain-lookup.ui.dns.agree') }
      : { tag: 'warning', text: t('tools.domain-lookup.ui.dns.differ') };
  }
  return { tag: 'info', text: answered === 0 ? t('tools.domain-lookup.ui.dns.noneAnswered') : t('tools.domain-lookup.ui.dns.oneAnswered') };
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
  <div class="dc-card">
    <div class="dc-title">
      {{ t('tools.domain-lookup.ui.dns.title') }}
    </div>
    <form class="dc-form" @submit.prevent="compare">
      <input
        v-model="name"
        class="dc-input"
        type="text"
        autocapitalize="none"
        autocomplete="off"
        spellcheck="false"
        :placeholder="t('tools.domain-lookup.ui.dns.placeholder')"
        :aria-label="t('tools.domain-lookup.ui.dns.name')"
        :aria-invalid="invalid"
        data-test-id="dns-name"
      >
      <KtSelect v-model:value="type" class="dc-type" :options="typeOptions" :aria-label="t('tools.domain-lookup.ui.dns.type')" />
      <button type="submit" class="dc-button" :disabled="loading || !name.trim()">
        {{ loading ? t('tools.domain-lookup.ui.dns.comparing') : t('tools.domain-lookup.ui.dns.compare') }}
      </button>
    </form>

    <div v-if="invalid" class="dc-note">
      <ErrorText>{{ t('tools.domain-lookup.ui.dns.invalid') }}</ErrorText>
    </div>

    <template v-if="result">
      <div class="dc-verdict" role="status">
        <span class="kt-tag" :class="`kt-tag-${verdict.tag}`">{{ result.type }}</span>
        <span>{{ verdict.text }}</span>
      </div>
      <div class="dc-answers">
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
    </template>
    <div class="dc-note">
      {{ t('tools.domain-lookup.ui.dns.about') }}
    </div>
  </div>
</template>

<style scoped>
/* The same card as the results below it */
.dc-card {
  margin-bottom: 12px;
  padding-bottom: 4px;
  background: var(--kt-term-bg) var(--kt-grain-img, url('/grain-a12.png')) repeat;
  background-size: 256px 256px;
  border: 1px solid var(--kt-chrome-border, #1f1f1f);
  border-radius: 6px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  transition: border-color 0.15s;
}

.dc-card:hover {
  border-color: var(--kt-accent);
}

.dc-title {
  padding: 10px 12px 6px;
  font-size: 0.75rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.82);
}

.dc-form {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 12px 6px;
}

.dc-input {
  flex: 1 1 220px;
  min-width: 0;
  box-sizing: border-box;
  height: 34px;
  padding: 0 10px;
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 5px;
  font: inherit;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.85);
  outline: none;
}

.dc-input:focus {
  border-color: var(--kt-accent);
}

.dc-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.dc-type {
  flex: 0 0 110px;
}

.dc-button {
  height: 34px;
  min-width: 118px;
  padding: 0 12px;
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.45);
  border-radius: 5px;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--kt-accent);
  cursor: pointer;
  transition: border-color 0.15s;
}

.dc-button:hover:not(:disabled) {
  border-color: var(--kt-accent);
}

.dc-button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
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
  grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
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

html:not(.dark) .dc-title,
html:not(.dark) .dc-verdict,
html:not(.dark) .dc-resolver-name {
  color: rgba(0, 0, 0, 0.82);
}

html:not(.dark) .dc-ttl,
html:not(.dark) .dc-other,
html:not(.dark) .dc-note {
  color: rgba(0, 0, 0, 0.65);
}
</style>
