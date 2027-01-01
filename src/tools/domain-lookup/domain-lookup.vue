<script setup lang="ts">
import { useShareLink } from '@/composable/shareLink';
import DnsComparison from './dns-comparison.vue';

const { t } = useI18n();

const domain = ref('');
const searched = ref<{ typed: string, domain: string } | null>(null);
const loading = ref(false);

// ---- Helpers ----
const copiedValue = ref<string | null>(null);
function copyValue(value: string) {
  navigator.clipboard.writeText(value);
  copiedValue.value = value;
  setTimeout(() => {
    copiedValue.value = null;
  }, 1500);
}

// =====================================================================
// WHOIS (RDAP)
// =====================================================================
const whoisLoading = ref(false);
const whoisError = ref('');
const whoisResult = ref<any>(null);

function cleanDomain(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/^www\./, '');
}

function formatDate(dateStr: string | undefined) {
  if (!dateStr) {
    return '';
  }
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    return dateStr;
  }
  return d.toUTCString().replace(' GMT', ' UTC');
}

function daysUntil(dateStr: string | undefined) {
  if (!dateStr) {
    return null;
  }
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    return null;
  }
  return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

function getEvent(events: any[], action: string): string | undefined {
  const ev = events?.find((e: any) => e.eventAction === action);
  return ev?.eventDate;
}

function vcardGet(vcardArray: any[], field: string): string {
  const vcard = vcardArray?.[1];
  if (!vcard) {
    return '';
  }
  const entry = vcard.find((v: any) => v[0] === field);
  if (!entry) {
    return '';
  }
  return Array.isArray(entry[3]) ? entry[3].join(' ') : (entry[3] ?? '');
}

interface Contact {
  role: string
  name: string
  org: string
  email: string
  phone: string
}

function getContact(entities: any[], role: string): Contact | null {
  if (!entities) {
    return null;
  }
  let entity = entities.find((e: any) => e.roles?.includes(role));
  if (!entity && role === 'abuse') {
    const registrar = entities.find((e: any) => e.roles?.includes('registrar'));
    entity = registrar?.entities?.find((e: any) => e.roles?.includes('abuse'));
  }
  if (!entity?.vcardArray) {
    return null;
  }
  const name = vcardGet(entity.vcardArray, 'fn');
  const org = vcardGet(entity.vcardArray, 'org');
  const email = vcardGet(entity.vcardArray, 'email');
  // Registries give it as text or as a tel: address.
  const phone = vcardGet(entity.vcardArray, 'tel').replace(/^tel:/i, '');
  if (!name && !org && !email && !phone) {
    return null;
  }
  return { role, name, org, email, phone };
}

function getRegistrar(entities: any[]): string {
  if (!entities) {
    return '';
  }
  const reg = entities.find((e: any) => e.roles?.includes('registrar'));
  if (!reg) {
    return '';
  }
  return vcardGet(reg.vcardArray, 'fn') || reg.handle || '';
}

function getRegistrarIanaId(entities: any[]): string {
  if (!entities) {
    return '';
  }
  const reg = entities.find((e: any) => e.roles?.includes('registrar'));
  if (!reg) {
    return '';
  }
  const id = reg.publicIds?.find((p: any) => p.type === 'IANA Registrar ID');
  return id?.identifier ?? '';
}

const statusDescriptions = computed<Record<string, string>>(() => ({
  'active': t('tools.domain-lookup.ui.statusDesc.active'),
  'inactive': t('tools.domain-lookup.ui.statusDesc.inactive'),
  'client delete prohibited': t('tools.domain-lookup.ui.statusDesc.clientDeleteProhibited'),
  'client transfer prohibited': t('tools.domain-lookup.ui.statusDesc.clientTransferProhibited'),
  'client update prohibited': t('tools.domain-lookup.ui.statusDesc.clientUpdateProhibited'),
  'client hold': t('tools.domain-lookup.ui.statusDesc.clientHold'),
  'server delete prohibited': t('tools.domain-lookup.ui.statusDesc.serverDeleteProhibited'),
  'server transfer prohibited': t('tools.domain-lookup.ui.statusDesc.serverTransferProhibited'),
  'server update prohibited': t('tools.domain-lookup.ui.statusDesc.serverUpdateProhibited'),
  'server hold': t('tools.domain-lookup.ui.statusDesc.serverHold'),
  'pending create': t('tools.domain-lookup.ui.statusDesc.pendingCreate'),
  'pending delete': t('tools.domain-lookup.ui.statusDesc.pendingDelete'),
  'pending renew': t('tools.domain-lookup.ui.statusDesc.pendingRenew'),
  'pending restore': t('tools.domain-lookup.ui.statusDesc.pendingRestore'),
  'pending transfer': t('tools.domain-lookup.ui.statusDesc.pendingTransfer'),
  'pending update': t('tools.domain-lookup.ui.statusDesc.pendingUpdate'),
  'redemption period': t('tools.domain-lookup.ui.statusDesc.redemptionPeriod'),
  'renew period': t('tools.domain-lookup.ui.statusDesc.renewPeriod'),
  'auto renew period': t('tools.domain-lookup.ui.statusDesc.autoRenewPeriod'),
  'transfer period': t('tools.domain-lookup.ui.statusDesc.transferPeriod'),
}));

function statusType(s: string): 'success' | 'warning' | 'error' | 'default' {
  const lower = s.toLowerCase();
  if (lower === 'active') {
    return 'success';
  }
  if (lower.includes('pending') || lower.includes('hold') || lower === 'inactive') {
    return 'warning';
  }
  if (lower === 'redemption period' || lower === 'pending delete') {
    return 'error';
  }
  return 'default';
}

const expiryDate = computed(() => getEvent(whoisResult.value?.events, 'expiration'));
const expiryDays = computed(() => daysUntil(expiryDate.value));

const expiryAlertType = computed(() => {
  if (expiryDays.value === null) {
    return null;
  }
  if (expiryDays.value < 0 || expiryDays.value < 30) {
    return 'error';
  }
  if (expiryDays.value < 90) {
    return 'warning';
  }
  return null;
});

const expiryAlertMessage = computed(() => {
  if (expiryDays.value === null) {
    return '';
  }
  if (expiryDays.value < 0) {
    return t('tools.domain-lookup.ui.expiredAlert', { days: Math.abs(expiryDays.value) });
  }
  return t('tools.domain-lookup.ui.expiresAlert', { days: expiryDays.value });
});

const expiryTagType = computed(() => {
  if (expiryDays.value === null) {
    return 'default';
  }
  if (expiryDays.value < 0 || expiryDays.value < 30) {
    return 'error';
  }
  if (expiryDays.value < 90) {
    return 'warning';
  }
  return 'success';
});

const expiryLabel = computed(() => {
  if (expiryDays.value === null) {
    return '';
  }
  if (expiryDays.value < 0) {
    return t('tools.domain-lookup.ui.expiredTag', { days: Math.abs(expiryDays.value) });
  }
  return t('tools.domain-lookup.ui.remainingTag', { days: expiryDays.value });
});

const registrationRows = computed(() => {
  if (!whoisResult.value) {
    return [];
  }
  return [
    { label: t('tools.domain-lookup.ui.registrar'), value: getRegistrar(whoisResult.value.entities) },
    { label: t('tools.domain-lookup.ui.registrarIanaId'), value: getRegistrarIanaId(whoisResult.value.entities) },
    { label: t('tools.domain-lookup.ui.created'), value: formatDate(getEvent(whoisResult.value.events, 'registration')) },
    { label: t('tools.domain-lookup.ui.updated'), value: formatDate(getEvent(whoisResult.value.events, 'last changed')) },
    { label: t('tools.domain-lookup.ui.expires'), value: formatDate(getEvent(whoisResult.value.events, 'expiration')) },
  ].filter(r => r.value);
});

const contacts = computed(() => {
  if (!whoisResult.value?.entities) {
    return [];
  }
  return ['registrant', 'administrative', 'technical', 'abuse']
    .map(role => getContact(whoisResult.value.entities, role))
    .filter((c): c is Contact => c !== null);
});

const dnssec = computed(() => {
  const s = whoisResult.value?.secureDNS;
  if (!s) {
    return null;
  }
  return { signed: s.delegationSigned === true, dsCount: s.dsData?.length ?? 0, keyCount: s.keyData?.length ?? 0 };
});

const remarks = computed(() => {
  const boilerplate = ['status codes', 'rdds inaccuracy complaint form', 'terms of use'];
  return (whoisResult.value?.remarks ?? []).filter((r: any) => {
    const title = r.title?.toLowerCase() ?? '';
    return !boilerplate.some(b => title.includes(b));
  });
});

// =====================================================================
// Email DNS
// =====================================================================
interface DnsResult {
  status: 'pass' | 'fail' | 'warn' | 'loading'
  value: string[]
  raw?: string
}

const emailChecked = ref(false);
const emailResults = ref<{ mx: DnsResult, spf: DnsResult, dkim: DnsResult, dmarc: DnsResult }>({
  mx: { status: 'loading', value: [] },
  spf: { status: 'loading', value: [] },
  dkim: { status: 'loading', value: [] },
  dmarc: { status: 'loading', value: [] },
});

async function dnsQuery(name: string, type: string): Promise<string[]> {
  const res = await fetch(
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
    { headers: { Accept: 'application/dns-json' }, signal: AbortSignal.timeout(20000) },
  );
  const data = await res.json();
  if (!data.Answer) {
    return [];
  }
  return data.Answer.map((a: { data: string }) => a.data.replace(/"/g, '').trim());
}

// Each check keeps the results of its own search, so that a slow answer to an earlier one shows up nowhere.
async function checkMx(d: string, results = emailResults.value) {
  try {
    const records = await dnsQuery(d, 'MX');
    if (records.length === 0) {
      results.mx = { status: 'fail', value: [], raw: t('tools.domain-lookup.ui.noMx') };
    }
    else {
      const sorted = records.sort((a, b) => {
        const pa = Number.parseInt(a.split(' ')[0]);
        const pb = Number.parseInt(b.split(' ')[0]);
        return pa - pb;
      });
      results.mx = { status: 'pass', value: sorted };
    }
  }
  catch {
    results.mx = { status: 'fail', value: [], raw: t('tools.domain-lookup.ui.dnsFailed') };
  }
}

async function checkSpf(d: string, results = emailResults.value) {
  try {
    const records = await dnsQuery(d, 'TXT');
    const spf = records.find(r => r.startsWith('v=spf1'));
    if (!spf) {
      results.spf = { status: 'fail', value: [], raw: t('tools.domain-lookup.ui.noSpf') };
      return;
    }
    const issues: string[] = [];
    if (spf.includes('+all')) {
      issues.push(t('tools.domain-lookup.ui.spfPlusAll'));
    }
    if (spf.includes('?all')) {
      issues.push(t('tools.domain-lookup.ui.spfNeutralAll'));
    }
    results.spf = { status: issues.length > 0 ? 'warn' : 'pass', value: issues, raw: spf };
  }
  catch {
    results.spf = { status: 'fail', value: [], raw: t('tools.domain-lookup.ui.dnsFailed') };
  }
}

async function checkDkim(d: string, results = emailResults.value) {
  const selectors = ['selector1', 'selector2', 'google', 'default', 'k1', 'mail', 'dkim', 'smtp', 'email'];
  try {
    const found: string[] = [];
    await Promise.all(selectors.map(async (sel) => {
      const records = await dnsQuery(`${sel}._domainkey.${d}`, 'TXT');
      const dkim = records.find(r => r.includes('v=DKIM1') || r.includes('k=rsa') || r.includes('p='));
      if (dkim) {
        found.push(`${sel}: ${dkim}`);
      }
    }));
    if (found.length === 0) {
      results.dkim = {
        status: 'warn',
        value: [],
        raw: t('tools.domain-lookup.ui.noDkim'),
      };
    }
    else {
      results.dkim = { status: 'pass', value: found };
    }
  }
  catch {
    results.dkim = { status: 'fail', value: [], raw: t('tools.domain-lookup.ui.dnsFailed') };
  }
}

async function checkDmarc(d: string, results = emailResults.value) {
  try {
    const records = await dnsQuery(`_dmarc.${d}`, 'TXT');
    const dmarc = records.find(r => r.startsWith('v=DMARC1'));
    if (!dmarc) {
      results.dmarc = {
        status: 'fail',
        value: [],
        raw: t('tools.domain-lookup.ui.noDmarc'),
      };
      return;
    }
    const issues: string[] = [];
    const dmarcTags = Object.fromEntries(
      dmarc.split(';').map(t => t.trim()).filter(Boolean).map((t) => {
        const eq = t.indexOf('=');
        return [t.slice(0, eq).trim(), t.slice(eq + 1).trim()];
      }),
    );
    if (dmarcTags.p === 'none') {
      issues.push(t('tools.domain-lookup.ui.dmarcPNone'));
    }
    if (!dmarc.includes('rua=')) {
      issues.push(t('tools.domain-lookup.ui.dmarcNoRua'));
    }
    results.dmarc = { status: issues.length > 0 ? 'warn' : 'pass', value: issues, raw: dmarc };
  }
  catch {
    results.dmarc = { status: 'fail', value: [], raw: t('tools.domain-lookup.ui.dnsFailed') };
  }
}

const emailStatusColor: Record<string, 'default' | 'success' | 'error' | 'warning'> = {
  pass: 'success',
  fail: 'error',
  warn: 'warning',
  loading: 'default',
};
const emailStatusLabel = computed<Record<string, string>>(() => ({
  pass: t('tools.domain-lookup.ui.pass'),
  fail: t('tools.domain-lookup.ui.fail'),
  warn: t('tools.domain-lookup.ui.warning'),
  loading: t('tools.domain-lookup.ui.checking'),
}));

const overallEmailStatus = computed(() => {
  if (!emailChecked.value) {
    return null;
  }
  const statuses = Object.values(emailResults.value).map(r => r.status);
  if (statuses.includes('fail')) {
    return 'fail';
  }
  if (statuses.includes('warn')) {
    return 'warn';
  }
  return 'pass';
});

const overallEmailMessage = computed<Record<string, string>>(() => ({
  pass: t('tools.domain-lookup.ui.overallPass'),
  fail: t('tools.domain-lookup.ui.overallFail'),
  warn: t('tools.domain-lookup.ui.overallWarn'),
}));

// =====================================================================
// Combined lookup
// =====================================================================
async function runWhois(d: string) {
  const search = searched.value;
  let result: any = null;
  let problem = '';
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(d)}`, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) {
      throw new Error(t('tools.domain-lookup.ui.rdapHttpError', { status: res.status }));
    }
    result = await res.json();
  }
  catch (e: any) {
    problem = e.message ?? t('tools.domain-lookup.ui.lookupFailed');
  }
  if (search === searched.value) {
    whoisResult.value = result;
    whoisError.value = problem;
    whoisLoading.value = false;
  }
}

async function runEmailChecks(d: string) {
  const search = searched.value;
  try {
    await Promise.all([checkMx(d), checkSpf(d), checkDkim(d), checkDmarc(d)]);
  }
  catch {
    // individual checks handle their own errors
  }
  if (search === searched.value) {
    emailChecked.value = true;
  }
}

const { push } = useShareLink({ q: domain }, { live: [], onArrive: empty => (empty ? clear() : runLookup()) });

function clear() {
  searched.value = whoisResult.value = null;
  whoisError.value = '';
  emailChecked.value = whoisLoading.value = loading.value = false;
}

async function runLookup() {
  const d = cleanDomain(domain.value);
  if (!d) {
    clear();
    return;
  }
  push();

  loading.value = true;
  whoisLoading.value = true;
  whoisError.value = '';
  whoisResult.value = null;
  emailChecked.value = false;
  emailResults.value = {
    mx: { status: 'loading', value: [] },
    spf: { status: 'loading', value: [] },
    dkim: { status: 'loading', value: [] },
    dmarc: { status: 'loading', value: [] },
  };

  searched.value = { typed: domain.value, domain: d };
  const search = searched.value;
  await Promise.allSettled([runWhois(d), runEmailChecks(d)]);
  if (search === searched.value) {
    loading.value = false;
  }
}
</script>

<template>
  <div class="has-own-share" style="flex: 1 1 900px; max-width: none; margin-top: 0;">
    <!-- Shared domain input -->
    <div class="dl-search" mb-2 flex gap-3>
      <c-input-text
        v-model:value="domain"
        :placeholder="t('tools.domain-lookup.ui.domainPlaceholder')"
        class="dl-field"
        raw-text
        autofocus
        @keyup.enter="runLookup"
      />
      <button
        type="button"
        class="dl-lookup-btn kt-cut kt-cut-main"
        :disabled="loading || !domain.trim()"
        @click="runLookup"
      >
        {{ loading ? t('tools.domain-lookup.ui.searching') : t('tools.domain-lookup.ui.search') }}
      </button>
      <ShareHere />
    </div>

    <SearchTip />

    <!-- Alerts -->
    <div v-if="whoisError" class="kt-alert kt-alert-error" style="margin-bottom: 16px;">
      <ErrorText>{{ whoisError }}</ErrorText>
    </div>
    <div v-if="emailChecked && overallEmailStatus === 'fail'" class="kt-alert kt-alert-error" style="margin-bottom: 16px;">
      <ErrorText>{{ overallEmailMessage.fail }}</ErrorText>
    </div>
    <div
      v-if="whoisResult && expiryAlertType"
      class="kt-alert"
      :class="`kt-alert-${expiryAlertType}`"
      style="margin-bottom: 16px;"
    >
      {{ expiryAlertMessage }}
    </div>

    <!-- Loading skeleton -->
    <template v-if="whoisLoading">
      <div class="grid grid-cols-1 gap-16px lg:grid-cols-2">
        <div class="grid grid-cols-1 gap-16px" style="align-content: start;">
          <c-card>
            <div class="skeleton-line" style="width: 40%; height: 22px; margin-bottom: 16px;" />
            <div class="grid grid-cols-1 gap-8px">
              <div v-for="i in 5" :key="i" class="p-2" style="background: rgba(255,255,255,0.05); border-radius: var(--kt-corner)">
                <div class="skeleton-line" style="width: 30%; height: 10px; margin-bottom: 6px;" />
                <div class="skeleton-line" :style="`width: ${55 + (i * 7) % 30}%`" />
              </div>
            </div>
          </c-card>
        </div>
        <div class="grid grid-cols-1 gap-16px" style="align-content: start;">
          <c-card v-for="i in 4" :key="i">
            <div class="skeleton-line" style="width: 35%; height: 18px; margin-bottom: 16px;" />
            <div v-for="j in 2" :key="j" class="mb-1 p-2" style="background: rgba(255,255,255,0.05); border-radius: var(--kt-corner)">
              <div class="skeleton-line" :style="`width: ${50 + (j * 11) % 35}%`" />
            </div>
          </c-card>
        </div>
      </div>
    </template>

    <!-- ============================================================= -->
    <!-- Two-column results: WHOIS left, Email DNS right, then the DNS comparison -->
    <!-- ============================================================= -->
    <!-- Hidden while it loads instead of left out, so the comparison starts together with the rest -->
    <div v-if="searched" v-show="!loading" class="dl-results has-card-edges grid grid-cols-1 gap-12px lg:grid-cols-2">
      <!-- LEFT: WHOIS -->
      <div v-if="whoisResult" class="grid grid-cols-1 gap-12px" style="align-content: start;">
        <!-- Registration -->
        <div class="whois-terminal kt-terminal">
          <div class="whois-terminal-bar">
            <span class="whois-terminal-title whois-domain-name">{{ whoisResult.ldhName ?? domain }}</span>
            <span v-if="expiryDays !== null" class="kt-tag" :class="`kt-tag-${expiryTagType}`">{{ expiryLabel }}</span>
          </div>
          <div class="whois-terminal-body kt-rows">
            <div v-for="row in registrationRows" :key="row.label" class="whois-row">
              <span class="whois-label">{{ row.label }}</span>
              <span class="whois-value">{{ row.value }}</span>
              <c-button circle variant="text" size="small" style="flex-shrink: 0;" :aria-label="t('components.textareaCopyable.copy')" @click="copyValue(row.value)">
                <kt-icon :name="copiedValue === row.value ? 'check' : 'copy'" />
              </c-button>
            </div>
          </div>
        </div>

        <!-- DNSSEC -->
        <div v-if="dnssec" class="whois-terminal kt-terminal">
          <div class="whois-terminal-bar">
            <span class="whois-terminal-title">DNSSEC</span>
            <span class="kt-tag" :class="dnssec.signed ? 'kt-tag-success' : 'kt-tag-warning'">{{ dnssec.signed ? t('tools.domain-lookup.ui.signed') : t('tools.domain-lookup.ui.unsigned') }}</span>
          </div>
          <div class="whois-body-text">
            <template v-if="dnssec.signed">
              {{ t('tools.domain-lookup.ui.delegationSigned') }}<span v-if="dnssec.dsCount" class="dl-next-sentence">{{ dnssec.dsCount !== 1 ? t('tools.domain-lookup.ui.dsRecords', { count: dnssec.dsCount }) : t('tools.domain-lookup.ui.dsRecord', { count: dnssec.dsCount }) }}</span><span v-if="dnssec.keyCount" class="dl-next-sentence">{{ dnssec.keyCount !== 1 ? t('tools.domain-lookup.ui.keyRecords', { count: dnssec.keyCount }) : t('tools.domain-lookup.ui.keyRecord', { count: dnssec.keyCount }) }}</span>
            </template>
            <template v-else>
              {{ t('tools.domain-lookup.ui.dnssecUnsigned') }}
            </template>
          </div>
        </div>

        <!-- Status -->
        <div v-if="whoisResult.status?.length" class="whois-terminal kt-terminal">
          <div class="whois-terminal-bar dl-status" style="flex-wrap: wrap; gap: 6px 16px;">
            <span class="whois-terminal-title">{{ t('tools.domain-lookup.ui.status') }}</span>
            <div style="display: flex; gap: 4px; flex-wrap: wrap;">
              <span v-for="(s, i) in whoisResult.status" :key="i" class="kt-tag" :class="`kt-tag-${statusType(s)}`">{{ s }}</span>
            </div>
          </div>
          <div v-if="whoisResult.status.some((s: string) => statusDescriptions[s.toLowerCase()])" class="whois-terminal-body kt-rows">
            <div
              v-for="(s, i) in whoisResult.status.filter((s: string) => statusDescriptions[s.toLowerCase()])"
              :key="i"
              class="whois-status-entry"
            >
              <div class="whois-status-desc" style="margin-top: 0;">
                {{ statusDescriptions[s.toLowerCase()] }}
              </div>
            </div>
          </div>
        </div>

        <!-- Contacts -->
        <div v-if="contacts.length" class="whois-terminal kt-terminal">
          <div class="whois-terminal-bar">
            <span class="whois-terminal-title">{{ t('tools.domain-lookup.ui.contacts') }}</span>
          </div>
          <div class="whois-terminal-body">
            <div v-for="contact in contacts" :key="contact.role" class="whois-contact-group">
              <div class="whois-contact-role">
                {{ t(`tools.domain-lookup.ui.role.${contact.role}`) }}
              </div>
              <div class="kt-rows">
                <div
                  v-for="field in [
                    { id: 'name', label: t('tools.domain-lookup.ui.name'), value: contact.name },
                    { id: 'org', label: t('tools.domain-lookup.ui.organization'), value: contact.org },
                    { id: 'email', label: t('tools.domain-lookup.ui.email'), value: contact.email },
                    { id: 'phone', label: t('tools.domain-lookup.ui.phone'), value: contact.phone },
                  ].filter(f => f.value && f.value !== 'REDACTED FOR PRIVACY' && !f.value.toLowerCase().includes('redacted'))"
                  :key="field.id"
                  class="whois-row"
                >
                  <span class="whois-label">{{ field.label }}</span>
                  <span class="whois-value">
                    <a v-if="field.id === 'email'" :href="`mailto:${field.value}`" style="color: inherit; text-decoration: none;">{{ field.value }}</a>
                    <a v-else-if="field.id === 'phone'" :href="`tel:${field.value}`" style="color: inherit; text-decoration: none;">{{ field.value }}</a>
                    <template v-else>{{ field.value }}</template>
                  </span>
                  <c-button circle variant="text" size="small" style="flex-shrink: 0;" :aria-label="t('components.textareaCopyable.copy')" @click="copyValue(field.value)">
                    <kt-icon :name="copiedValue === field.value ? 'check' : 'copy'" />
                  </c-button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Remarks -->
        <div v-if="remarks.length" class="whois-terminal kt-terminal">
          <div class="whois-terminal-bar">
            <span class="whois-terminal-title">{{ t('tools.domain-lookup.ui.remarks') }}</span>
          </div>
          <div class="whois-terminal-body">
            <div v-for="(remark, i) in remarks" :key="i" class="whois-remark-entry">
              <div v-if="remark.title" class="whois-remark-title">
                {{ remark.title }}
              </div>
              <div v-for="(line, j) in remark.description" :key="j" class="whois-remark-line">
                {{ line }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT: Email DNS -->
      <div v-if="emailChecked" class="dl-email grid grid-cols-1 gap-12px" style="align-content: start;">
        <!-- Nameservers -->
        <div v-if="whoisResult?.nameservers?.length" class="whois-terminal kt-terminal">
          <div class="whois-terminal-bar">
            <span class="whois-terminal-title">{{ t('tools.domain-lookup.ui.nameservers') }}</span>
          </div>
          <div class="whois-terminal-body kt-rows">
            <div v-for="(ns, i) in whoisResult.nameservers" :key="i" class="whois-record-row">
              <span class="whois-value" style="flex: 1;">{{ ns.ldhName }}</span>
              <c-button circle variant="text" size="small" style="flex-shrink: 0;" :aria-label="t('components.textareaCopyable.copy')" @click="copyValue(ns.ldhName)">
                <kt-icon :name="copiedValue === ns.ldhName ? 'check' : 'copy'" />
              </c-button>
            </div>
          </div>
        </div>

        <!-- MX -->
        <div class="whois-terminal kt-terminal">
          <div class="whois-terminal-bar">
            <span class="whois-terminal-title">{{ t('tools.domain-lookup.ui.mxRecords') }}</span>
            <span class="kt-tag" :class="`kt-tag-${emailStatusColor[emailResults.mx.status]}`">{{ emailStatusLabel[emailResults.mx.status] }}</span>
          </div>
          <div class="whois-terminal-body">
            <div v-if="emailResults.mx.value.length > 0" class="kt-rows">
              <div v-for="(record, i) in emailResults.mx.value" :key="i" class="whois-record-row">
                <span class="whois-value" style="flex: 1;">{{ record }}</span>
                <c-button circle variant="text" size="small" style="flex-shrink: 0;" :aria-label="t('components.textareaCopyable.copy')" @click="copyValue(record)">
                  <kt-icon :name="copiedValue === record ? 'check' : 'copy'" />
                </c-button>
              </div>
            </div>
            <div v-else-if="emailResults.mx.raw" class="whois-body-text">
              <ErrorText v-if="emailResults.mx.raw === t('tools.domain-lookup.ui.dnsFailed')">
                {{ emailResults.mx.raw }}
              </ErrorText>
              <template v-else>
                {{ emailResults.mx.raw }}
              </template>
            </div>
          </div>
        </div>

        <!-- SPF -->
        <div class="whois-terminal kt-terminal">
          <div class="whois-terminal-bar">
            <span class="whois-terminal-title">{{ t('tools.domain-lookup.ui.spfRecord') }}</span>
            <span class="kt-tag" :class="`kt-tag-${emailStatusColor[emailResults.spf.status]}`">{{ emailStatusLabel[emailResults.spf.status] }}</span>
          </div>
          <div class="whois-terminal-body">
            <div
              v-if="emailResults.spf.raw && emailResults.spf.raw !== t('tools.domain-lookup.ui.dnsFailed') && emailResults.spf.raw !== t('tools.domain-lookup.ui.noSpf')"
              class="whois-record-block"
            >
              <span style="flex: 1;">{{ emailResults.spf.raw }}</span>
              <c-button circle variant="text" size="small" style="flex-shrink: 0; margin-block: -5PX;" :aria-label="t('components.textareaCopyable.copy')" @click="copyValue(emailResults.spf.raw ?? '')">
                <kt-icon :name="copiedValue === emailResults.spf.raw ? 'check' : 'copy'" />
              </c-button>
            </div>
            <div v-else-if="emailResults.spf.raw" class="whois-body-text">
              <ErrorText v-if="emailResults.spf.raw === t('tools.domain-lookup.ui.dnsFailed')">
                {{ emailResults.spf.raw }}
              </ErrorText>
              <template v-else>
                {{ emailResults.spf.raw }}
              </template>
            </div>
            <div v-for="(issue, i) in emailResults.spf.value" :key="i" class="whois-warn-line">
              {{ issue }}
            </div>
          </div>
        </div>

        <!-- DKIM -->
        <div class="whois-terminal kt-terminal">
          <div class="whois-terminal-bar">
            <span class="whois-terminal-title">{{ t('tools.domain-lookup.ui.dkimRecords') }}</span>
            <span class="kt-tag" :class="`kt-tag-${emailStatusColor[emailResults.dkim.status]}`">{{ emailStatusLabel[emailResults.dkim.status] }}</span>
          </div>
          <div class="whois-terminal-body">
            <div v-if="emailResults.dkim.value.length > 0" class="kt-rows">
              <div v-for="(record, i) in emailResults.dkim.value" :key="i" class="whois-record-block">
                <span>{{ record }}</span>
              </div>
            </div>
            <div v-else-if="emailResults.dkim.raw" class="whois-body-text">
              <ErrorText v-if="emailResults.dkim.raw === t('tools.domain-lookup.ui.dnsFailed')">
                {{ emailResults.dkim.raw }}
              </ErrorText>
              <template v-else>
                {{ emailResults.dkim.raw }}
              </template>
            </div>
          </div>
        </div>

        <!-- DMARC -->
        <div class="whois-terminal kt-terminal">
          <div class="whois-terminal-bar">
            <span class="whois-terminal-title">{{ t('tools.domain-lookup.ui.dmarcRecord') }}</span>
            <span class="kt-tag" :class="`kt-tag-${emailStatusColor[emailResults.dmarc.status]}`">{{ emailStatusLabel[emailResults.dmarc.status] }}</span>
          </div>
          <div class="whois-terminal-body">
            <div
              v-if="emailResults.dmarc.raw && emailResults.dmarc.raw !== t('tools.domain-lookup.ui.dnsFailed') && emailResults.dmarc.raw !== t('tools.domain-lookup.ui.noDmarc')"
              class="whois-record-block"
            >
              <span style="flex: 1;">{{ emailResults.dmarc.raw }}</span>
              <c-button circle variant="text" size="small" style="flex-shrink: 0; margin-block: -5PX;" :aria-label="t('components.textareaCopyable.copy')" @click="copyValue(emailResults.dmarc.raw ?? '')">
                <kt-icon :name="copiedValue === emailResults.dmarc.raw ? 'check' : 'copy'" />
              </c-button>
            </div>
            <div v-else-if="emailResults.dmarc.raw" class="whois-body-text">
              <ErrorText v-if="emailResults.dmarc.raw === t('tools.domain-lookup.ui.dnsFailed')">
                {{ emailResults.dmarc.raw }}
              </ErrorText>
              <template v-else>
                {{ emailResults.dmarc.raw }}
              </template>
            </div>
            <div v-for="(issue, i) in emailResults.dmarc.value" :key="i" class="whois-warn-line">
              {{ issue }}
            </div>
          </div>
        </div>
      </div>

      <DnsComparison :search="searched" :class="{ 'dl-under-whois': whoisResult }" />
    </div>
  </div>
</template>

<style scoped>
/* The comparison comes last. With two columns it takes the room under WHOIS, beside the longer mail records. */
@media (min-width: 870px) {
  .dl-results {
    grid-template-rows: auto 1fr;
  }

  .dl-email {
    grid-row: 1 / span 2;
  }

  .dl-under-whois {
    grid-area: 2 / 1;
  }
}

/* Vue drops a space at the start of a span */
.dl-next-sentence {
  margin-inline-start: 1ch;
}

.dl-lookup-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  /* Stretch to the domain field beside it so the two read as one row */
  align-self: stretch;
  width: 130px;
  padding: 0;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.95rem;
  font-weight: 600;
}

.dl-field { flex: 1; }

/* On a phone the field has its own row, and what is written breaks between words */
@media (max-width: 765px) {
  .dl-search { flex-wrap: wrap; }
  .dl-field { flex: 1 0 100%; }
  .dl-lookup-btn { --cut-in: 2PX; flex: 1; height: 42px; }
  .has-own-share .whois-row { grid-template-columns: 112px minmax(0, 1fr) auto; }
  .has-own-share .whois-label { white-space: normal; overflow-wrap: anywhere; }
  .has-own-share .whois-value { word-break: normal; overflow-wrap: anywhere; }
  .dl-status > div { flex: 1 0 100%; }
  .whois-terminal-bar.dl-status .kt-tag { margin-inline: 0; }
}

.skeleton-line {
  height: 12px;
  border-radius: var(--kt-corner);
  background: linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.12) 50%, rgba(255,255,255,0.05) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.6s infinite;
}
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* ── WHOIS terminal card ── */
.whois-terminal-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 10px 4px;
  background: transparent;
}

.whois-terminal-bar .kt-tag {
  margin-inline-start: auto;
}

.whois-terminal-title {
  font-size: 0.75rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.82);
  letter-spacing: 0.02em;
}

.whois-domain-name {
  font-size: 0.85rem;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.05em;
}

.whois-terminal-body {
  padding: 4px 0;
}

.whois-row {
  display: grid;
  grid-template-columns: 140px 1fr auto;
  align-items: center;
  gap: 10px;
  padding: 6px 12px;
  transition: background 0.1s;
  background: transparent !important;
}

.whois-row:hover {
  background: rgba(var(--kt-accent-rgb), 0.05) !important;
}

.whois-prompt {
  color: rgba(var(--kt-accent-rgb), 0.4);
  font-weight: 600;
  font-size: 0.72rem;
  user-select: none;
}

.whois-label {
  color: rgba(255, 255, 255, 0.75);
  font-size: 0.8rem;
  white-space: nowrap;
}

.whois-value {
  color: var(--kt-accent);
  font-size: 0.82rem;
  word-break: break-all;
}

.whois-body-text {
  padding: 10px 12px;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.85);
  line-height: 1.55;
}

/* Simple flex rows (Nameservers, MX) */
.whois-record-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px;
  transition: background 0.1s;
  background: transparent !important;
}
.whois-record-row:hover { background: rgba(var(--kt-accent-rgb), 0.05) !important; }

/* Record row values (MX, NS) should read as data, not labels */
.whois-record-row .whois-value {
  color: var(--kt-accent);
}

/* Monospace raw record block (SPF, DMARC, DKIM) */
.whois-record-block {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 12px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: var(--kt-accent);
  word-break: break-all;
  line-height: 1.55;
}

/* Status entries */
.whois-status-entry {
  padding: 8px 12px;
}

.whois-status-desc {
  margin-top: 4px;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.8);
  line-height: 1.5;
}

/* Contact groups */
.whois-contact-group {
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.1);
}
.whois-contact-group:last-child { border-bottom: none; }

.whois-contact-role {
  padding: 5px 12px 3px;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.75);
  background: rgba(255, 255, 255, 0.02);
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
}

/* Remarks */
.whois-remark-entry {
  padding: 8px 12px;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.07);
}
.whois-remark-entry:last-child { border-bottom: none; }

.whois-remark-title {
  font-size: 0.8rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.88);
  margin-bottom: 4px;
}

.whois-remark-line {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.78);
  line-height: 1.5;
  word-break: break-word;
}

/* Warning lines (SPF/DMARC issues) */
.whois-warn-line {
  padding: 5px 12px;
  font-size: 0.8rem;
  color: #ffc48f;
  line-height: 1.5;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.07);
}

html:not(.dark) .whois-warn-line { color: #7a3300; }

.whois-warn-line:last-child {
  border-bottom: none;
}
</style>
