<script setup lang="ts">
import type { DateFormat, ToDateMapper } from './date-time-converter.types';
import {
  formatISO,
  formatISO9075,
  formatRFC3339,
  formatRFC7231,
  fromUnixTime,
  getTime,
  getUnixTime,
  isDate,
  isValid,
  parseISO,
} from 'date-fns';
import KtSelect from '@/components/KtSelect.vue';
import { useValidation } from '@/composable/validation';
import { withDefaultOnError } from '@/utils/defaults';
import {
  dateToExcelFormat,
  dateToMongoObjectId,
  excelFormatToDate,
  isExcelFormat,
  isISO8601DateTimeString,
  isISO9075DateString,
  isMongoObjectId,
  isRFC3339DateString,
  isRFC7231DateString,
  isTimestamp,
  isUnixTimestamp,
  isUTCDateString,
} from './date-time-converter.models';

const { t } = useI18n();

const inputDate = ref('');
const toDate: ToDateMapper = date => new Date(date);

const formats: DateFormat[] = [
  { name: 'JS locale date string', fromDate: date => date.toString(), toDate, formatMatcher: () => false },
  { name: 'ISO 8601', fromDate: formatISO, toDate: parseISO, formatMatcher: date => isISO8601DateTimeString(date) },
  { name: 'ISO 9075', fromDate: formatISO9075, toDate: parseISO, formatMatcher: date => isISO9075DateString(date) },
  { name: 'RFC 3339', fromDate: formatRFC3339, toDate, formatMatcher: date => isRFC3339DateString(date) },
  { name: 'RFC 7231', fromDate: formatRFC7231, toDate, formatMatcher: date => isRFC7231DateString(date) },
  { name: 'Unix timestamp', fromDate: date => String(getUnixTime(date)), toDate: sec => fromUnixTime(+sec), formatMatcher: date => isUnixTimestamp(date) },
  { name: 'Timestamp', fromDate: date => String(getTime(date)), toDate: ms => new Date(+ms), formatMatcher: date => isTimestamp(date) },
  { name: 'UTC format', fromDate: date => date.toUTCString(), toDate, formatMatcher: date => isUTCDateString(date) },
  { name: 'Mongo ObjectID', fromDate: dateToMongoObjectId, toDate: objectId => new Date(Number.parseInt(objectId.substring(0, 8), 16) * 1000), formatMatcher: date => isMongoObjectId(date) },
  { name: 'Excel date/time', fromDate: date => dateToExcelFormat(date), toDate: excelFormatToDate, formatMatcher: isExcelFormat },
];

const formatLabelKeys: Record<string, string> = {
  'JS locale date string': 'formatJsLocaleDateString',
  'Unix timestamp': 'formatUnixTimestamp',
  'Timestamp': 'formatTimestamp',
  'UTC format': 'formatUtc',
  'Excel date/time': 'formatExcelDateTime',
};
function formatLabel(name: string) {
  const key = formatLabelKeys[name];
  return key ? t(`tools.date-time-converter.ui.${key}`) : name;
}

const formatIndex = ref(6);
const now = useNow();
const isLive = computed(() => !inputDate.value);

const normalizedDate = computed(() => {
  if (!inputDate.value) {
    return now.value;
  }
  try {
    return formats[formatIndex.value].toDate(inputDate.value);
  }
  catch {
    return undefined;
  }
});

function onDateInputChanged(value: string) {
  const matchingIndex = formats.findIndex(({ formatMatcher }) => formatMatcher(value));
  if (matchingIndex !== -1) {
    formatIndex.value = matchingIndex;
  }
}

const validation = useValidation({
  source: inputDate,
  watch: [formatIndex],
  rules: [{
    message: t('tools.date-time-converter.ui.invalidDateRule'),
    validator: (value: string) => withDefaultOnError(() => {
      if (value === '') {
        return true;
      }
      const maybeDate = formats[formatIndex.value].toDate(value);
      return isDate(maybeDate) && isValid(maybeDate);
    }, false),
  }],
});

function formatDateUsingFormatter(formatter: (date: Date) => string, date?: Date) {
  if (!date || !validation.isValid) {
    return '';
  }
  return withDefaultOnError(() => formatter(date), '');
}

const copiedLabel = ref<string | null>(null);
async function copyValue(name: string, value: string) {
  if (!value) {
    return;
  }
  await navigator.clipboard.writeText(value);
  copiedLabel.value = name;
  setTimeout(() => {
    if (copiedLabel.value === name) {
      copiedLabel.value = null;
    }
  }, 2000);
}

const formatOptions = computed(() => formats.map((fmt, i) => ({ label: formatLabel(fmt.name), value: i })));
</script>

<template>
  <div class="dt-tool">
    <!-- Input outside terminal -->
    <div class="dt-input-area">
      <div class="dt-input-row">
        <input
          v-model="inputDate"
          class="dt-input kt-field"
          :placeholder="t('tools.date-time-converter.ui.inputPlaceholder')"
          spellcheck="false"
          autofocus
          :aria-invalid="!!inputDate && !validation.isValid"
          @input="onDateInputChanged(($event.target as HTMLInputElement).value)"
        >
        <div class="dt-format-wrap">
          <KtSelect v-model:value="formatIndex" :options="formatOptions" />
        </div>
      </div>
      <ErrorText v-if="inputDate && !validation.isValid">
        {{ t('tools.date-time-converter.ui.invalidDate') }}
      </ErrorText>
    </div>

    <div class="dt-terminal">
      <!-- Output header -->
      <div class="dt-section-header">
        <span>{{ t('tools.date-time-converter.ui.output') }}</span>
        <span v-if="isLive" class="dt-live">
          <span class="dt-live-dot" /> {{ t('tools.date-time-converter.ui.live') }}
        </span>
      </div>
      <!-- Output rows -->
      <div
        v-for="{ name, fromDate } in formats"
        :key="name"
        class="dt-row"
        @click="copyValue(name, formatDateUsingFormatter(fromDate, normalizedDate))"
      >
        <span class="dt-prompt">&gt;_</span>
        <span class="dt-label">{{ formatLabel(name) }}</span>
        <code class="dt-value">{{ formatDateUsingFormatter(fromDate, normalizedDate) }}</code>
        <span class="dt-copy" :class="{ 'dt-copy-done': copiedLabel === name }">
          <span v-if="copiedLabel === name">✓</span>
          <icon-mdi-content-copy v-else-if="formatDateUsingFormatter(fromDate, normalizedDate)" />
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dt-tool {
  flex: 1 1 700px;
  max-width: 1200px;
  container-type: inline-size;
}

.dt-terminal {
  background: var(--kt-term-bg, #0a0a0a) var(--kt-grain-img, url('/grain-a12.png')) repeat !important;
  background-size: 256px 256px !important;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.3);
  border-radius: var(--kt-corner);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Input area (outside terminal) ── */
.dt-input-area {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
}

.dt-input-row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.dt-input {
  flex: 1 1 0;
  min-width: 0;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.9);
  line-height: 1.6;
  padding: 7px 12px;
  box-sizing: border-box;
}

.dt-input::placeholder { color: rgba(255, 255, 255, 0.45); }
.dt-input[aria-invalid='true'] { color: #e05555; }

/* ── Format dropdown ── */
.dt-format-wrap {
  flex: 0 0 auto;
}

/* ── Section header ── */
.dt-section-header {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  padding: 5px 12px 3px;
  background: var(--kt-term-bar-bg);
  border-bottom: 1px solid var(--kt-term-bar-border);
  border-top: 1px solid rgba(255, 255, 255, 0.04);
  display: flex;
  align-items: center;
  gap: 10px;
}

.dt-live {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--kt-accent);
  font-size: 0.65rem;
}

.dt-live-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--kt-accent);
  animation: dt-pulse 1.2s ease-in-out infinite;
}

@keyframes dt-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.25; }
}

/* ── Output rows ── */
.dt-row {
  display: grid;
  grid-template-columns: auto 185px 1fr auto;
  align-items: start;
  gap: 12px;
  padding: 7px 12px;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.07);
  cursor: pointer;
  transition: background 0.1s;
  background: transparent !important;
}

.dt-row:last-child { border-bottom: none; }
.dt-row:hover { background: rgba(var(--kt-accent-rgb), 0.05) !important; }

.dt-prompt {
  color: rgba(var(--kt-accent-rgb), 0.75);
  font-weight: 600;
  font-size: 0.75rem;
  user-select: none;
  line-height: 1.6;
}

.dt-label {
  color: rgba(255, 255, 255, 0.65);
  font-size: 0.75rem;
  line-height: 1.6;
  white-space: nowrap;
}

.dt-value {
  color: var(--kt-accent);
  font-size: 0.82rem;
  line-height: 1.6;
  word-break: break-all;
  white-space: pre-wrap;
  min-width: 0;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.dt-copy {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  font-size: 0.75rem;
  color: rgba(var(--kt-accent-rgb), 0.65);
  transition: color 0.12s;
  flex-shrink: 0;
  padding-top: 2px;
}

.dt-row:hover .dt-copy { color: var(--kt-accent); }
.dt-copy-done { color: var(--kt-accent) !important; }

@container (max-width: 580px) {
  .dt-input-row { flex-direction: column; align-items: stretch; gap: 8px; }
  .dt-row { grid-template-columns: auto 1fr auto; gap: 8px; }
  .dt-prompt { display: none; }
  .dt-label { font-size: 0.7rem; }
}

/* Small phones: a long format name wraps beside its value. */
@container (max-width: 340px) {
  .dt-row { grid-template-columns: minmax(0, 120px) minmax(0, 1fr) auto; }
  .dt-label { white-space: normal; overflow-wrap: anywhere; }
}
</style>
