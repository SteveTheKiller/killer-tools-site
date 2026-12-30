<script setup lang="ts">
import { BusyError, createTransport, limits, measureLatency, measureSpeed } from './speed-test.service';

const { t, locale } = useI18n();

type Phase = 'latency' | 'download' | 'upload';
const phase = ref<Phase | null>(null);
const share = ref(0);
const latency = ref<number | null>(null);
const jitter = ref<number | null>(null);
const download = ref<number | null>(null);
const upload = ref<number | null>(null);
// The MB at which a direction ended early, added up when both did.
const stoppedAt = ref(0);
const error = ref<'busy' | 'failed' | null>(null);

const running = computed(() => phase.value !== null);
const done = computed(() => !running.value && upload.value !== null && !error.value);
const phaseNames = computed<Record<Phase, string>>(() => ({
  latency: t('tools.speed-test.ui.latency'),
  download: t('tools.speed-test.ui.download'),
  upload: t('tools.speed-test.ui.upload'),
}));

function format(value: number | null, digits: number) {
  return value === null ? '-' : value.toLocaleString(locale.value, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
const cells = computed(() => [
  { id: 'download', label: t('tools.speed-test.ui.download'), value: format(download.value, 1), unit: 'Mbps' },
  { id: 'upload', label: t('tools.speed-test.ui.upload'), value: format(upload.value, 1), unit: 'Mbps' },
  { id: 'latency', label: t('tools.speed-test.ui.latency'), value: format(latency.value, 0), unit: 'ms' },
  { id: 'jitter', label: t('tools.speed-test.ui.jitter'), value: format(jitter.value, 0), unit: 'ms' },
]);

let stop: AbortController | undefined;
onBeforeUnmount(() => stop?.abort());

async function start() {
  const control = new AbortController();
  stop = control;
  latency.value = jitter.value = download.value = upload.value = error.value = null;
  stoppedAt.value = 0;
  share.value = 0;
  phase.value = 'latency';
  // Lets the page show that it runs before the upload's bytes are made.
  await new Promise(resolve => setTimeout(resolve, 50));
  try {
    const transport = createTransport();
    ({ latency: latency.value, jitter: jitter.value } = await measureLatency(transport.ping, control.signal));
    for (const [name, speed] of [['download', download], ['upload', upload]] as const) {
      phase.value = name;
      share.value = 0;
      const result = await measureSpeed(transport[name], limits[name], control.signal, (mbps, part) => {
        speed.value = mbps;
        share.value = part;
      });
      speed.value = result.mbps;
      if (result.endedEarly) {
        stoppedAt.value += limits[name].maxBytes / 1e6;
      }
    }
  }
  catch (problem) {
    // What was measured before a stop stays, but half a measurement doesn't.
    if (phase.value === 'download') {
      download.value = null;
    }
    upload.value = null;
    if (!control.signal.aborted) {
      error.value = problem instanceof BusyError ? 'busy' : 'failed';
    }
  }
  finally {
    phase.value = null;
  }
}
</script>

<template>
  <div class="st-wrap">
    <div class="st-card">
      <div class="st-cells">
        <div v-for="cell in cells" :key="cell.id" class="st-cell" :class="{ 'st-cell-on': phase === cell.id }" :data-test-id="cell.id">
          <span class="st-label">{{ cell.label }}</span>
          <span class="st-value"><bdi>{{ cell.value }}</bdi> <span class="st-unit">{{ cell.unit }}</span></span>
        </div>
      </div>

      <div class="st-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(share * 100)" :aria-label="phase ? phaseNames[phase] : t('tools.speed-test.title')">
        <div class="st-bar-fill" :style="{ width: `${share * 100}%` }" />
      </div>

      <div class="st-row">
        <button type="button" class="st-button" @click="running ? stop?.abort() : start()">
          {{ running ? t('tools.speed-test.ui.stop') : t('tools.speed-test.ui.start') }}
        </button>
        <span class="st-note" role="status">{{ phase ? phaseNames[phase] : t('tools.speed-test.ui.dataUse') }}</span>
      </div>

      <div v-if="error" class="st-note st-message">
        <ErrorText>{{ t(`tools.speed-test.ui.${error}`) }}</ErrorText>
      </div>
      <div v-if="stoppedAt && !running" class="st-note st-message">
        {{ t('tools.speed-test.ui.endedEarly', { limit: format(stoppedAt, 0) }) }}
      </div>
      <div v-if="done" class="st-note st-message">
        {{ t('tools.speed-test.ui.about') }}
      </div>
    </div>

    <div class="st-note st-message">
      {{ t('tools.speed-test.ui.fastLine') }}
      <router-link to="/killer-scan" class="st-more">
        {{ t('tools.speed-test.ui.killerScan') }}
      </router-link>
    </div>
  </div>
</template>

<style scoped>
.st-wrap {
  flex: 1 1 480px;
  max-width: 720px;
}

.st-card {
  padding: 12px;
  background: var(--kt-term-bg) var(--kt-grain-img, url('/grain-a12.png')) repeat;
  background-size: 256px 256px;
  border: 1px solid var(--kt-chrome-border, #1f1f1f);
  border-radius: 6px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  transition: border-color 0.15s;
}

.st-card:hover {
  border-color: var(--kt-accent);
}

.st-cells {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.st-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 10px 12px;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid transparent;
  border-radius: 5px;
}

.st-cell-on {
  border-color: rgba(var(--kt-accent-rgb), 0.45);
}

.st-label {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.6);
}

.st-value {
  font-size: 1.7rem;
  font-weight: 700;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  color: var(--kt-accent);
}

.st-unit {
  font-size: 0.8rem;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.6);
}

.st-bar {
  height: 6px;
  margin: 12px 0;
  overflow: hidden;
  background: rgba(var(--kt-accent-rgb), 0.12);
  border-radius: 3px;
}

.st-bar-fill {
  height: 100%;
  background: var(--kt-accent);
}

.st-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.st-button {
  min-width: 118px;
  height: 34px;
  padding: 0 14px;
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.45);
  border-radius: 5px;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--kt-accent);
  cursor: pointer;
  transition: border-color 0.15s;
}

.st-button:hover {
  border-color: var(--kt-accent);
}

.st-note {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.75rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.6);
}

.st-message {
  margin-top: 10px;
}

.st-more {
  color: var(--kt-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: color 0.15s;
}

.st-more:hover {
  color: var(--kt-accent-2);
}

/* In Light the word is dark and the ink is its underline. */
html[data-kt-theme='light'] .st-more {
  text-decoration-color: var(--kt-accent-sel);
  text-decoration-thickness: 2px;
}

html:not(.dark) .st-cell {
  background: rgba(255, 255, 255, 0.45);
}

html:not(.dark) .st-label,
html:not(.dark) .st-unit,
html:not(.dark) .st-note {
  color: rgba(0, 0, 0, 0.65);
}
</style>
