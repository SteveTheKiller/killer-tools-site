<script setup lang="ts">
import type { Comparison, ResolverAnswer } from './dns-resolvers.service';
import { compareAllTypes, dnsNamePattern, recordsOf, resolvers } from './dns-resolvers.service';

// What the page searched for, and the domain WHOIS got. Each search is a new object, so the same domain searched again is asked again.
const props = defineProps<{ search: { typed: string, domain: string } }>();

const { t, locale } = useI18n();

const results = ref<Comparison[] | null>(null);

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

watch(() => props.search, async (search) => {
  results.value = null;
  if (!name.value) {
    return;
  }
  const answers = await compareAllTypes(name.value);
  // A slower answer to an earlier search must not replace this one.
  if (search === props.search) {
    results.value = answers;
  }
}, { immediate: true });

const verdict = computed(() => {
  const all = results.value;
  if (!all) {
    return { types: [], text: t('tools.domain-lookup.ui.dns.comparing') };
  }
  const differ = all.filter(({ agree }) => agree === false);
  if (differ.length > 0) {
    return { types: differ, text: t('tools.domain-lookup.ui.dns.differ') };
  }
  const open = all.filter(({ agree }) => agree === null);
  if (open.length > 0) {
    const answered = open.some(result => result.resolvers.some(resolver => resolver.answered));
    return { types: open.length < all.length ? open : [], text: answered ? t('tools.domain-lookup.ui.dns.oneAnswered') : t('tools.domain-lookup.ui.dns.noneAnswered') };
  }
  return { types: [], text: t('tools.domain-lookup.ui.dns.agree') };
});

function withoutRecords({ answered, status }: ResolverAnswer) {
  if (!answered) {
    return t('tools.domain-lookup.ui.dns.noAnswer');
  }
  if (status === 3) {
    return t('tools.domain-lookup.ui.dns.noName');
  }
  return status === 0 ? t('tools.domain-lookup.ui.dns.noRecord') : t('tools.domain-lookup.ui.dns.failed', { status });
}

// A resolver that has the same trouble with every type says so once, under its name.
const columns = computed(() => resolvers.map((resolver, i) => {
  const own = results.value?.map(result => result.resolvers[i]) ?? [];
  const trouble = own.every(({ status }) => status !== 0 && status === own[0].status);
  return { name: resolver.name, trouble: own.length > 0 && trouble ? withoutRecords(own[0]) : '' };
}));

const seconds = computed(() => new Intl.NumberFormat(locale.value, { style: 'unit', unit: 'second', unitDisplay: 'narrow', numberingSystem: 'latn' }));

function isEmpty({ type, resolvers: answers }: Comparison) {
  const answered = answers.filter(resolver => resolver.answered);
  return answered.length > 0 && answered.every(resolver => resolver.status === 0 && recordsOf(resolver, type).length === 0);
}
const empty = computed(() => results.value?.filter(isEmpty) ?? []);

const rows = computed(() => (results.value ?? []).filter(result => !isEmpty(result)).map((result) => {
  const sides = result.resolvers.filter((_, i) => !columns.value[i].trouble).map(resolver => ({
    name: resolver.name,
    records: recordsOf(resolver, result.type),
    without: withoutRecords(resolver),
    ttl: resolver.ttl === null ? [] : [{ of: '', seconds: resolver.ttl }],
  }));
  // Texts are long and there can be dozens, so the same ones aren't shown twice.
  const once = result.type === 'TXT' && result.agree && sides.length > 1;
  return {
    type: result.type,
    tag: { true: 'success', false: 'warning', null: 'default' }[`${result.agree}`],
    sides: once ? [{ ...sides[0], name: 'both', ttl: sides.flatMap(side => side.ttl.map(ttl => ({ ...ttl, of: side.name }))) }] : sides,
  };
}).filter(row => row.sides.length > 0));
</script>

<template>
  <div v-if="name" class="dc-terminal kt-terminal" :aria-busy="!results">
    <div class="dc-terminal-bar">
      <span class="dc-terminal-title">{{ t('tools.domain-lookup.ui.dns.title') }}</span>
      <bdi v-if="name !== search.domain" class="dc-name">{{ name }}</bdi>
      <div class="dc-verdict" role="status" data-test-id="dns-verdict">
        <span v-for="{ type, agree } in verdict.types" :key="type" class="kt-tag" :class="agree === false ? 'kt-tag-warning' : 'kt-tag-default'">{{ type }}</span>
        <span>{{ verdict.text }}</span>
      </div>
    </div>

    <div v-if="results" class="dc-answers">
      <table class="dc-table">
        <thead>
          <tr>
            <td class="dc-type" />
            <th v-for="column in columns" :key="column.name" scope="col" class="kt-head">
              <span>{{ column.name }}<template v-if="column.trouble">: {{ column.trouble }}</template></span>
            </th>
          </tr>
        </thead>
        <tbody class="kt-rows">
          <tr v-for="row in rows" :key="row.type">
            <td>
              <span class="kt-tag" :class="`kt-tag-${row.tag}`">{{ row.type }}</span>
            </td>
            <!-- When the other resolver gave no answers, this one has its room -->
            <td v-for="side in row.sides" :key="side.name" :colspan="row.sides.length === 1 ? 2 : 1" :data-test-id="`dns-${row.type}-${side.name}`">
              <div v-for="(record, i) in side.records" :key="i" class="dc-record">
                <bdi>{{ record }}</bdi>
                <template v-if="i === side.records.length - 1">
                  <span v-for="ttl in side.ttl" :key="ttl.of" class="dc-dim" :title="t('tools.domain-lookup.ui.dns.ttl', { seconds: ttl.seconds })">{{ `${ttl.of} ${seconds.format(ttl.seconds)}`.trim() }}</span>
                </template>
              </div>
              <span v-if="side.records.length === 0" class="dc-dim">{{ side.without }}</span>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="empty.length > 0" class="dc-none" data-test-id="dns-none">
        <span v-for="{ type } in empty" :key="type" class="kt-tag kt-tag-default">{{ type }}</span>
        <span class="dc-dim">{{ t('tools.domain-lookup.ui.dns.noRecord') }}</span>
      </div>
    </div>
    <!-- A server near you is the usual reason for another answer -->
    <div v-if="results?.some(({ agree }) => agree === false)" class="dc-about dc-dim">
      {{ t('tools.domain-lookup.ui.dns.about') }}
    </div>
  </div>
</template>

<style scoped>
/* The same card as the results around it. Its -terminal names take the shared title and light theme rules. */
.dc-terminal {
  align-self: start;
  padding-bottom: 6px;
  font-size: 0.8rem;
  line-height: 1.4;
}

.dc-terminal-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  padding: 10px 10px 2px;
}

.dc-name,
.dc-dim {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.75);
  overflow-wrap: anywhere;
}

.dc-verdict,
.dc-none {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
}

.dc-none {
  padding: 3px 12px;
}

.dc-verdict {
  color: rgba(255, 255, 255, 0.82);
}

/* Room beside it, or the card's slants would cut into the headings */
.dc-answers {
  padding: 4px 6px 0;
}

.dc-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.dc-type {
  width: 68px;
}

.dc-table th {
  padding-inline: 10px 6px;
  text-align: start;
}
/* A resolver without an answer has a whole sentence there, which takes a phone two lines */
@media (max-width: 765px) {
  .dc-table th > span { display: block; padding-block: 5px; line-height: 1.3; }
}

.dc-table td {
  padding-block: 5px;
  padding-inline: 10px 6px;
  vertical-align: top;
}

.dc-record {
  color: var(--kt-accent);
  overflow-wrap: anywhere;
}

.dc-record .dc-dim {
  margin-inline-start: 6px;
  white-space: nowrap;
}

.dc-about {
  padding: 3px 12px 0;
}

html:not(.dark) .dc-verdict {
  color: rgba(0, 0, 0, 0.82);
}

html:not(.dark) .dc-name,
html:not(.dark) .dc-dim {
  color: rgba(0, 0, 0, 0.65) !important;
}
</style>
