<script setup lang="ts">
import { onClickOutside } from '@vueuse/core';
import { buildDmarcRecord, buildSpfRecord, findInvalidIp } from './email-record-generator.service';

const { t } = useI18n();

const activeTab = ref<'spf' | 'dmarc'>('spf');
const copiedValue = ref<string | null>(null);

function copyValue(value: string) {
  navigator.clipboard.writeText(value);
  copiedValue.value = value;
  setTimeout(() => {
    copiedValue.value = null;
  }, 1500);
}

// --- SPF ---
const spfProviders = ref<string[]>([]);
const spfCustomIps = ref('');
const spfEnforcement = ref('-all');

const spfProviderOptions = [
  { label: 'Microsoft 365', value: 'include:spf.protection.outlook.com' },
  { label: 'Google Workspace', value: 'include:_spf.google.com' },
  { label: 'SendGrid', value: 'include:sendgrid.net' },
  { label: 'Mailchimp / Mandrill', value: 'include:spf.mandrillapp.com' },
  { label: 'Mailgun', value: 'include:mailgun.org' },
  { label: 'Amazon SES', value: 'include:amazonses.com' },
  { label: 'Zoho Mail', value: 'include:zoho.com' },
  { label: 'Postmark', value: 'include:spf.mtasv.net' },
  { label: 'Proton Mail', value: 'include:_spf.protonmail.ch' },
  { label: 'Fastmail', value: 'include:spf.messagingengine.com' },
  { label: 'HubSpot', value: 'include:_spf.hubspot.com' },
  { label: 'Zendesk', value: 'include:mail.zendesk.com' },
  { label: 'Freshdesk', value: 'include:email.freshdesk.com' },
  { label: 'Salesforce', value: 'include:_spf.salesforce.com' },
  { label: 'Mimecast', value: 'include:_netblocks.mimecast.com' },
];

const spfEnforcementOptions = computed(() => [
  { label: `-all (${t('tools.email-record-generator.ui.hardFailRecommended')})`, value: '-all' },
  { label: `~all (${t('tools.email-record-generator.ui.softFail')})`, value: '~all' },
  { label: `?all (${t('tools.email-record-generator.ui.neutralNotRecommended')})`, value: '?all' },
]);

function toggleProvider(val: string) {
  const idx = spfProviders.value.indexOf(val);
  if (idx === -1) {
    spfProviders.value.push(val);
  }
  else {
    spfProviders.value.splice(idx, 1);
  }
}

const spfInvalidIp = computed(() => findInvalidIp(spfCustomIps.value));
const spfRecord = computed(() => spfInvalidIp.value === undefined
  ? buildSpfRecord({
      providers: spfProviders.value,
      customIps: spfCustomIps.value,
      enforcement: spfEnforcement.value,
    })
  : '');

const spfLookupCount = computed(() => spfProviders.value.length);

// SPF enforcement dropdown
const spfEnfMenu = ref(false);
const spfEnfRef = ref<HTMLElement | null>(null);
onClickOutside(spfEnfRef, () => {
  spfEnfMenu.value = false;
});
const spfEnfLabel = computed(() => spfEnforcementOptions.value.find(o => o.value === spfEnforcement.value)?.label ?? spfEnforcement.value);

// --- DMARC ---
const dmarcPolicy = ref('reject');
const dmarcSubdomainPolicy = ref('');
const dmarcPercentage = ref(100);
const dmarcRuaEmail = ref('');
const dmarcRufEmail = ref('');
const dmarcAdkim = ref('');
const dmarcAspf = ref('');

const dmarcPolicyOptions = computed(() => [
  { label: `reject (${t('tools.email-record-generator.ui.blockFailingMail')})`, value: 'reject' },
  { label: `quarantine (${t('tools.email-record-generator.ui.sendToSpam')})`, value: 'quarantine' },
  { label: `none (${t('tools.email-record-generator.ui.monitorOnly')})`, value: 'none' },
]);

const dmarcAlignmentOptions = computed(() => [
  { label: t('tools.email-record-generator.ui.relaxedDefault'), value: '' },
  { label: t('tools.email-record-generator.ui.strict'), value: 's' },
]);

// DMARC policy dropdown
const dmarcPolMenu = ref(false);
const dmarcPolRef = ref<HTMLElement | null>(null);
onClickOutside(dmarcPolRef, () => {
  dmarcPolMenu.value = false;
});
const dmarcPolLabel = computed(() => dmarcPolicyOptions.value.find(o => o.value === dmarcPolicy.value)?.label ?? dmarcPolicy.value);

// DMARC subdomain policy dropdown
const dmarcSpMenu = ref(false);
const dmarcSpRef = ref<HTMLElement | null>(null);
onClickOutside(dmarcSpRef, () => {
  dmarcSpMenu.value = false;
});
const dmarcSpOptions = computed(() => [{ label: t('tools.email-record-generator.ui.sameAsMainPolicy'), value: '' }, ...dmarcPolicyOptions.value]);
const dmarcSpLabel = computed(() => dmarcSpOptions.value.find(o => o.value === dmarcSubdomainPolicy.value)?.label ?? t('tools.email-record-generator.ui.sameAsMainPolicy'));

const dmarcRecord = computed(() => buildDmarcRecord({
  policy: dmarcPolicy.value,
  subdomainPolicy: dmarcSubdomainPolicy.value,
  percentage: dmarcPercentage.value,
  ruaEmail: dmarcRuaEmail.value,
  rufEmail: dmarcRufEmail.value,
  adkim: dmarcAdkim.value,
  aspf: dmarcAspf.value,
}));
</script>

<template>
  <div class="erg-wrap">
    <!-- Tab switcher: connected pill row -->
    <div class="kt-pill-row erg-tabs">
      <button
        type="button"
        class="kt-pill"
        :class="{ 'kt-pill-active': activeTab === 'spf' }"
        @click="activeTab = 'spf'"
      >
        SPF
      </button>
      <button
        type="button"
        class="kt-pill"
        :class="{ 'kt-pill-active': activeTab === 'dmarc' }"
        @click="activeTab = 'dmarc'"
      >
        DMARC
      </button>
    </div>

    <!-- ═══ SPF TAB ═══ -->
    <div v-if="activeTab === 'spf'" class="kt-terminal erg-terminal">
      <div class="kt-terminal-bar">
        <span class="kt-terminal-bar-title">{{ t('tools.email-record-generator.ui.spfRecordTitle') }}</span>
      </div>
      <!-- Record output -->
      <div class="erg-record-area" @click="spfRecord && copyValue(spfRecord)">
        <div class="erg-record-meta">
          <span class="erg-record-label">&gt;_ {{ t('tools.email-record-generator.ui.spfRecordLocation') }} (@)</span>
          <span v-if="spfRecord" class="erg-copy-hint">{{ copiedValue === spfRecord ? `✓ ${t('tools.email-record-generator.ui.copied')}` : t('tools.email-record-generator.ui.clickToCopy') }}</span>
        </div>
        <pre v-if="spfRecord" class="erg-record-text">{{ spfRecord }}</pre>
        <ErrorText v-else>
          {{ spfInvalidIp }}: {{ t('tools.ipv4-subnet-calculator.ui.invalidAddress') }}
        </ErrorText>
        <div v-if="spfLookupCount > 8" class="erg-warn">
          ⚠ {{ t('tools.email-record-generator.ui.lookupWarning', { count: spfLookupCount }) }}
        </div>
      </div>

      <!-- Mail providers -->
      <div class="erg-section-header">
        {{ t('tools.email-record-generator.ui.mailProviders') }}
      </div>
      <div class="erg-pill-grid">
        <button
          v-for="opt in spfProviderOptions"
          :key="opt.value"
          type="button"
          class="erg-pill"
          :class="{ 'erg-pill-active': spfProviders.includes(opt.value) }"
          @click="toggleProvider(opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>

      <!-- Custom IPs -->
      <div class="erg-section-header">
        {{ t('tools.email-record-generator.ui.customIps') }}
      </div>
      <div class="erg-input-area">
        <input
          v-model="spfCustomIps"
          class="erg-input"
          :placeholder="`${t('tools.email-record-generator.ui.examplePrefix')} 203.0.113.5, 198.51.100.0/24`"
          spellcheck="false"
        >
      </div>

      <!-- Enforcement -->
      <div class="erg-section-header">
        {{ t('tools.email-record-generator.ui.enforcement') }}
      </div>
      <div ref="spfEnfRef" class="erg-dropdown-area">
        <button
          type="button"
          class="erg-dd-btn"
          :class="{ 'erg-dd-btn-open': spfEnfMenu }"
          @click="spfEnfMenu = !spfEnfMenu"
        >
          <span class="erg-dd-label">{{ spfEnfLabel }}</span>
          <span class="erg-dd-caret">{{ spfEnfMenu ? '▴' : '▾' }}</span>
        </button>
        <div v-if="spfEnfMenu" class="erg-dd-menu">
          <button
            v-for="opt in spfEnforcementOptions"
            :key="opt.value"
            type="button"
            class="erg-dd-option"
            :class="{ 'erg-dd-option-active': spfEnforcement === opt.value }"
            @click="spfEnforcement = opt.value; spfEnfMenu = false"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>
    </div>

    <!-- ═══ DMARC TAB ═══ -->
    <div v-else class="kt-terminal erg-terminal">
      <div class="kt-terminal-bar">
        <span class="kt-terminal-bar-title">{{ t('tools.email-record-generator.ui.dmarcRecordTitle') }}</span>
      </div>
      <!-- Record output -->
      <div class="erg-record-area" @click="copyValue(dmarcRecord)">
        <div class="erg-record-meta">
          <span class="erg-record-label">&gt;_ {{ t('tools.email-record-generator.ui.dmarcRecordLocation') }} _dmarc.yourdomain.com</span>
          <span class="erg-copy-hint">{{ copiedValue === dmarcRecord ? `✓ ${t('tools.email-record-generator.ui.copied')}` : t('tools.email-record-generator.ui.clickToCopy') }}</span>
        </div>
        <pre class="erg-record-text">{{ dmarcRecord }}</pre>
      </div>

      <!-- Policy -->
      <div class="erg-section-header">
        {{ t('tools.email-record-generator.ui.policy') }}
      </div>
      <div ref="dmarcPolRef" class="erg-dropdown-area">
        <button
          type="button"
          class="erg-dd-btn"
          :class="{ 'erg-dd-btn-open': dmarcPolMenu }"
          @click="dmarcPolMenu = !dmarcPolMenu"
        >
          <span class="erg-dd-label">{{ dmarcPolLabel }}</span>
          <span class="erg-dd-caret">{{ dmarcPolMenu ? '▴' : '▾' }}</span>
        </button>
        <div v-if="dmarcPolMenu" class="erg-dd-menu">
          <button
            v-for="opt in dmarcPolicyOptions"
            :key="opt.value"
            type="button"
            class="erg-dd-option"
            :class="{ 'erg-dd-option-active': dmarcPolicy === opt.value }"
            @click="dmarcPolicy = opt.value; dmarcPolMenu = false"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <!-- Subdomain policy -->
      <div class="erg-section-header">
        {{ t('tools.email-record-generator.ui.subdomainPolicy') }}
      </div>
      <div ref="dmarcSpRef" class="erg-dropdown-area">
        <button
          type="button"
          class="erg-dd-btn"
          :class="{ 'erg-dd-btn-open': dmarcSpMenu }"
          @click="dmarcSpMenu = !dmarcSpMenu"
        >
          <span class="erg-dd-label">{{ dmarcSpLabel }}</span>
          <span class="erg-dd-caret">{{ dmarcSpMenu ? '▴' : '▾' }}</span>
        </button>
        <div v-if="dmarcSpMenu" class="erg-dd-menu">
          <button
            v-for="opt in dmarcSpOptions"
            :key="opt.value"
            type="button"
            class="erg-dd-option"
            :class="{ 'erg-dd-option-active': dmarcSubdomainPolicy === opt.value }"
            @click="dmarcSubdomainPolicy = opt.value; dmarcSpMenu = false"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <!-- Percentage -->
      <div class="erg-section-header">
        {{ t('tools.email-record-generator.ui.policyCoverage', { percent: dmarcPercentage }) }}
      </div>
      <div class="erg-slider-area">
        <input
          v-model.number="dmarcPercentage"
          type="range"
          :min="0"
          :max="100"
          :step="5"
          class="erg-slider"
        >
        <div class="erg-slider-hint">
          {{ t('tools.email-record-generator.ui.coverageHint', { percent: dmarcPercentage }) }}
        </div>
      </div>

      <!-- RUA email -->
      <div class="erg-section-header">
        {{ t('tools.email-record-generator.ui.aggregateReportEmail') }}
      </div>
      <div class="erg-input-area">
        <input
          v-model="dmarcRuaEmail"
          class="erg-input"
          placeholder="e.g. dmarc-reports@yourdomain.com"
          spellcheck="false"
        >
      </div>

      <!-- RUF email -->
      <div class="erg-section-header">
        {{ t('tools.email-record-generator.ui.forensicReportEmail') }}
      </div>
      <div class="erg-input-area">
        <input
          v-model="dmarcRufEmail"
          class="erg-input"
          placeholder="e.g. dmarc-forensic@yourdomain.com"
          spellcheck="false"
        >
      </div>

      <!-- DKIM alignment -->
      <div class="erg-section-header">
        {{ t('tools.email-record-generator.ui.dkimAlignment') }}
      </div>
      <div class="erg-pill-row">
        <button
          v-for="opt in dmarcAlignmentOptions"
          :key="opt.value"
          type="button"
          class="erg-pill"
          :class="{ 'erg-pill-active': dmarcAdkim === opt.value }"
          @click="dmarcAdkim = opt.value"
        >
          {{ opt.label }}
        </button>
      </div>

      <!-- SPF alignment -->
      <div class="erg-section-header">
        {{ t('tools.email-record-generator.ui.spfAlignment') }}
      </div>
      <div class="erg-pill-row erg-pill-row-last">
        <button
          v-for="opt in dmarcAlignmentOptions"
          :key="opt.value"
          type="button"
          class="erg-pill"
          :class="{ 'erg-pill-active': dmarcAspf === opt.value }"
          @click="dmarcAspf = opt.value"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ── Outer wrap ── */
.erg-wrap {
  flex: 1 1 900px;
  max-width: 1400px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  container-type: inline-size;
}

/* ── Tab switcher ── */
.erg-tabs {
  display: flex;
  gap: 6px;
}

.erg-tab {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 6px 20px;
  border-radius: 6px;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.25);
  background: rgba(0, 0, 0, 0.3);
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}

.erg-tab:hover {
  border-color: rgba(var(--kt-accent-rgb), 0.5);
  color: rgba(255, 255, 255, 0.7);
}

.erg-tab-active {
  background: rgba(var(--kt-accent-rgb), 0.15) !important;
  border-color: var(--kt-accent) !important;
  color: var(--kt-accent) !important;
}

/* ── Terminal panel ── */
/* Surface, border and radius come from the shared .kt-terminal card */
.erg-terminal {
  overflow: visible; /* allow dropdown menus to escape the card */
}

/* ── Record output ── */
.erg-record-area {
  padding: 14px 16px;
  border-bottom: 1px solid var(--kt-term-bar-border);
  cursor: pointer;
  transition: background 0.1s;
}

.erg-record-area:hover {
  background: rgba(var(--kt-accent-rgb), 0.04);
}

.erg-record-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  gap: 8px;
}

.erg-record-label {
  font-size: 0.72rem;
  color: rgba(var(--kt-accent-rgb), 0.55);
}

.erg-copy-hint {
  font-size: 0.68rem;
  color: rgba(var(--kt-accent-rgb), 0.45);
  white-space: nowrap;
}

.erg-record-text {
  margin: 0;
  color: var(--kt-accent);
  font-size: 0.88rem;
  line-height: 1.6;
  word-break: break-all;
  white-space: pre-wrap;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.erg-warn {
  margin-top: 8px;
  font-size: 0.72rem;
  color: #f0a020;
}

/* ── Section headers ── */
.erg-section-header {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.55);
  padding: 5px 12px 3px;
  background: var(--kt-term-bar-bg);
  border-bottom: 1px solid var(--kt-term-bar-border);
  border-top: 1px solid rgba(255, 255, 255, 0.04);
}

/* ── Provider pill grid ── */
.erg-pill-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 5px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--kt-term-bar-border);
}

/* ── Alignment pill rows ── */
.erg-pill-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--kt-term-bar-border);
}

.erg-pill-row-last {
  border-bottom: none;
}

/* ── Pills (shared) ── */
.erg-pill {
  font-size: 0.72rem;
  font-weight: 500;
  padding: 5px 11px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.55);
  cursor: pointer;
  white-space: nowrap;
  text-align: center;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.erg-pill:hover {
  background: rgba(var(--kt-accent-rgb), 0.1);
  border-color: rgba(var(--kt-accent-rgb), 0.4);
  color: var(--kt-accent);
}

.erg-pill-active {
  background: rgba(var(--kt-accent-rgb), 0.18) !important;
  border-color: var(--kt-accent) !important;
  color: var(--kt-accent) !important;
}

/* ── Input areas ── */
.erg-input-area {
  padding: 10px 12px;
  border-bottom: 1px solid var(--kt-term-bar-border);
}

/* KillerUI text field: theme field fill, rounded, chrome border that goes
   to the input-hover tone on hover and the accent on focus */
.erg-input,
.erg-dd-btn {
  box-sizing: border-box;
  border: 1px solid var(--kt-chrome-border, #2e2e2e) !important;
  border-radius: 4px;
  padding: 6px 10px !important;
  transition: border-color 0.12s;
}
.erg-input:hover,
.erg-dd-btn:hover {
  border-color: var(--kt-input-hover, rgba(var(--kt-accent-rgb), 0.6)) !important;
}
.erg-input:focus,
.erg-dd-btn-open {
  border-color: var(--kt-accent) !important;
}

.erg-input {
  width: 100%;
  outline: none;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.85);
  line-height: 1.6;
}

.erg-input::placeholder {
  color: rgba(255, 255, 255, 0.2);
}

/* ── Slider ── */
.erg-slider-area {
  padding: 10px 12px;
  border-bottom: 1px solid var(--kt-term-bar-border);
}

.erg-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 4px;
  background: rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 2px;
  outline: none;
  cursor: pointer;
  margin-bottom: 6px;
}

.erg-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--kt-accent);
  cursor: pointer;
  border: 2px solid rgba(0, 0, 0, 0.6);
  transition: transform 0.12s;
}

.erg-slider::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--kt-accent);
  cursor: pointer;
  border: 2px solid rgba(0, 0, 0, 0.6);
}

.erg-slider:hover::-webkit-slider-thumb { transform: scale(1.2); }

.erg-slider-hint {
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.3);
  line-height: 1.4;
}

/* ── Custom dropdowns ── */
.erg-dropdown-area {
  padding: 10px 12px;
  border-bottom: 1px solid var(--kt-term-bar-border);
  position: relative;
}

.erg-dd-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  /* Combo field: same fill as the text fields */
  background: var(--kt-input, #1a1a1a) !important;
  outline: none;
  cursor: pointer;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.75);
  transition: color 0.12s;
  /* Combo sized to its options, not the card */
  width: 340px;
  max-width: 100%;
}

html:not(.dark) .erg-dd-btn { background: #ffffff !important; color: rgba(0, 0, 0, 0.8); }

.erg-dd-label {
  flex: 1;
  text-align: left;
}

.erg-dd-caret {
  font-size: 0.7rem;
  color: rgba(var(--kt-accent-rgb), 0.65);
}

.erg-dd-menu {
  position: absolute;
  top: calc(100% - 6px);
  left: 12px;
  width: 340px;
  max-width: calc(100% - 24px);
  background: var(--kt-modal, #121212);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.5);
  border-radius: 6px;
  padding: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  z-index: 50;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.6);
}

.erg-dd-option {
  display: block;
  width: 100%;
  text-align: left;
  padding: 7px 12px;
  background: transparent !important;
  border: 1px solid transparent;
  border-radius: 4px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.65);
  cursor: pointer;
  transition: background 0.1s, border-color 0.1s, color 0.1s;
}

.erg-dd-option:hover {
  background: rgba(var(--kt-accent-rgb), 0.1);
  border-color: rgba(var(--kt-accent-rgb), 0.35);
  color: var(--kt-accent);
}

.erg-dd-option-active {
  background: rgba(var(--kt-accent-rgb), 0.15);
  border-color: rgba(var(--kt-accent-rgb), 0.55);
  color: var(--kt-accent);
}

/* ── Light mode ── */
html:not(.dark) .erg-terminal {
  background: var(--kt-term-bg) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.25) !important;
}

html:not(.dark) .erg-section-header {
  color: rgba(0, 0, 0, 0.45) !important;
  border-bottom-color: rgba(0, 0, 0, 0.08) !important;
  border-top-color: rgba(0, 0, 0, 0.04) !important;
}

html:not(.dark) .erg-record-label { color: rgba(var(--kt-accent-rgb), 0.60) !important; }
html:not(.dark) .erg-copy-hint    { color: rgba(var(--kt-accent-rgb), 0.50) !important; }
html:not(.dark) .erg-record-text  { color: var(--kt-accent) !important; }

html:not(.dark) .erg-pill {
  background: rgba(0, 0, 0, 0.04) !important;
  border-color: rgba(0, 0, 0, 0.12) !important;
  color: rgba(0, 0, 0, 0.55) !important;
}
html:not(.dark) .erg-pill:hover {
  background: rgba(var(--kt-accent-rgb), 0.08) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.40) !important;
  color: var(--kt-accent) !important;
}
html:not(.dark) .erg-pill-active {
  background: rgba(var(--kt-accent-rgb), 0.12) !important;
  border-color: var(--kt-accent) !important;
  color: var(--kt-accent) !important;
}

html:not(.dark) .erg-input { color: rgba(0, 0, 0, 0.80) !important; }
html:not(.dark) .erg-input::placeholder { color: rgba(0, 0, 0, 0.25) !important; }

html:not(.dark) .erg-slider-hint { color: rgba(0, 0, 0, 0.40) !important; }

/* .erg-dd-btn contains "-btn" → systemic rule gives rgba(var(--kt-accent-rgb),0.08) bg;
   base: scoped (0,3,0) beats systemic (0,2,0)
   hover: systemic :hover rule is (0,4,0); doubled class reaches (0,5,0) to win */
html:not(.dark) .erg-dd-btn {
  background: transparent !important;
  color: rgba(0, 0, 0, 0.70) !important;
}
html:not(.dark) .erg-dd-btn.erg-dd-btn:hover,
html:not(.dark) .erg-dd-btn.erg-dd-btn-open {
  background: transparent !important;
  color: var(--kt-accent) !important;
}
html:not(.dark) .erg-dd-caret { color: rgba(var(--kt-accent-rgb), 0.60) !important; }

html:not(.dark) .erg-dd-menu {
  background: #ffffff !important;
  border-color: rgba(var(--kt-accent-rgb), 0.40) !important;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12) !important;
}
html:not(.dark) .erg-dd-option { color: rgba(0, 0, 0, 0.65) !important; }
html:not(.dark) .erg-dd-option:hover {
  background: rgba(var(--kt-accent-rgb), 0.08) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.30) !important;
  color: var(--kt-accent) !important;
}
html:not(.dark) .erg-dd-option-active {
  background: rgba(var(--kt-accent-rgb), 0.10) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.45) !important;
  color: var(--kt-accent) !important;
}
</style>
