<script setup lang="ts">
import type { AddressOwner, GetJson } from './ip-lookup.service';
import { lookupAddress, NoRecordError, parseAddress } from './ip-lookup.service';

const { t, locale } = useI18n();

interface OwnAddress { address: string, asn: number | null, provider: string | null, city: string | null, region: string | null, country: string | null }

// The full address, because the Android app has no server of its own to ask.
const ownAddressUrl = 'https://killertools.net/api/my-ip';

const address = ref('');
const loading = ref(false);
const error = ref<'invalid' | 'notFound' | 'failed' | 'ownFailed' | null>(null);
const owner = ref<AddressOwner | null>(null);
const own = ref<OwnAddress | null>(null);

const getJson: GetJson = async (url) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  return { status: response.status, url: response.url, data: response.ok ? await response.json() : null };
};

let latest = 0;
async function run(ask: () => Promise<void>, failure: (problem: unknown) => typeof error.value) {
  latest++;
  owner.value = own.value = error.value = null;
  loading.value = true;
  const current = latest;
  try {
    await ask();
  }
  catch (problem) {
    if (current === latest) {
      error.value = failure(problem);
    }
  }
  if (current === latest) {
    loading.value = false;
  }
}

function lookUp() {
  if (!parseAddress(address.value)) {
    latest++;
    owner.value = own.value = null;
    loading.value = false;
    error.value = 'invalid';
    return;
  }
  const current = latest + 1;
  return run(async () => {
    const answer = await lookupAddress(address.value, getJson);
    if (current === latest) {
      owner.value = answer;
    }
  }, problem => problem instanceof NoRecordError ? 'notFound' : 'failed');
}

function showOwn() {
  const current = latest + 1;
  return run(async () => {
    const { data } = await getJson(ownAddressUrl);
    if (!parseAddress(data?.address ?? '')) {
      throw new Error('No address in the answer');
    }
    if (current === latest) {
      own.value = data;
    }
  }, () => 'ownFailed');
}

function countryName(country: string | null) {
  if (!country || !/^[a-z]{2}$/i.test(country)) {
    return country;
  }
  return new Intl.DisplayNames([locale.value, 'en'], { type: 'region' }).of(country.toUpperCase()) ?? country;
}

const label = (key: string) => t(`tools.ip-lookup.ui.${key}`);
const rows = computed(() => {
  const all: [string, string | null][] = own.value
    ? [
        ['address', own.value.address],
        ['provider', [own.value.provider, own.value.asn && `AS${own.value.asn}`].filter(Boolean).join(', ')],
        ['city', own.value.city],
        ['region', own.value.region],
        ['country', countryName(own.value.country)],
      ]
    : [
        ['address', owner.value?.address ?? null],
        ['owner', owner.value?.owner ?? null],
        ['network', owner.value?.network ?? null],
        ['range', owner.value?.range ?? null],
        ['country', countryName(owner.value?.country ?? null)],
        ['registry', owner.value?.registry ?? null],
        ['registered', owner.value?.registered ?? null],
        ['changed', owner.value?.changed ?? null],
        ['abuse', owner.value?.abuseEmail ?? null],
      ];
  return all.filter(([, value]) => value).map(([key, value]) => ({ key, label: label(key), value }));
});
const notes = computed(() => {
  if (own.value) {
    return own.value.city ? [label('aboutOwn')] : [label('noCity'), label('aboutOwn')];
  }
  return owner.value ? [owner.value.special ? label(`kinds.${owner.value.special}`) : label('aboutOwner')] : [];
});
</script>

<template>
  <div class="ip-wrap">
    <form class="ip-form" @submit.prevent="lookUp">
      <input
        v-model="address"
        class="ip-input"
        type="text"
        autocapitalize="none"
        autocomplete="off"
        spellcheck="false"
        placeholder="8.8.8.8"
        :aria-label="label('address')"
        :aria-invalid="error === 'invalid'"
        data-test-id="ip-address"
      >
      <button type="submit" class="ip-button" :disabled="loading || !address.trim()">
        {{ label('lookUp') }}
      </button>
      <button type="button" class="ip-button" :disabled="loading" data-test-id="ip-own" @click="showOwn">
        {{ label('showOwn') }}
      </button>
    </form>

    <div v-if="loading" class="ip-note" role="status">
      {{ label('busy') }}
    </div>
    <div v-if="error" class="ip-note" role="alert">
      <ErrorText>{{ label(error) }}</ErrorText>
    </div>

    <div v-if="rows.length > 0" class="ip-card">
      <dl class="ip-rows">
        <template v-for="row in rows" :key="row.key">
          <dt>{{ row.label }}</dt>
          <dd :data-test-id="`ip-${row.key}`">
            <bdi>{{ row.value }}</bdi>
          </dd>
        </template>
      </dl>
      <div v-for="note in notes" :key="note" class="ip-note">
        {{ note }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.ip-wrap {
  flex: 1 1 480px;
  max-width: 720px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.ip-form {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.ip-input {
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

.ip-input:focus {
  border-color: var(--kt-accent);
}

.ip-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.ip-button {
  height: 34px;
  min-width: 110px;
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

.ip-button:hover:not(:disabled) {
  border-color: var(--kt-accent);
}

.ip-button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.ip-card {
  padding: 8px 0 6px;
  background: var(--kt-term-bg) var(--kt-grain-img, url('/grain-a12.png')) repeat;
  background-size: 256px 256px;
  border: 1px solid var(--kt-chrome-border, #1f1f1f);
  border-radius: 6px;
  transition: border-color 0.15s;
}

.ip-card:hover {
  border-color: var(--kt-accent);
}

.ip-rows {
  display: grid;
  grid-template-columns: fit-content(40%) 1fr;
  gap: 6px 14px;
  margin: 0;
  padding: 0 12px 4px;
  font-size: 0.8rem;
  line-height: 1.5;
}

.ip-rows dt {
  color: rgba(255, 255, 255, 0.6);
}

.ip-rows dd {
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--kt-accent);
}

.ip-note {
  padding: 4px 12px;
  font-size: 0.75rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.6);
}

html:not(.dark) .ip-rows dt,
html:not(.dark) .ip-note {
  color: rgba(0, 0, 0, 0.65);
}
</style>
