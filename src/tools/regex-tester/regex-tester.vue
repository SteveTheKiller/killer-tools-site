<script setup lang="ts">
import type { ShadowRootExpose } from 'vue-shadow-dom';
import { render } from '@regexper/render';
import { useQueryParamOrStorage } from '@/composable/queryParams';
import { useValidation } from '@/composable/validation';
import { matchRegex } from './regex-tester.service';

const { t } = useI18n();

const regex = useQueryParamOrStorage({ name: 'regex', storageName: 'regex-tester:regex', defaultValue: '', persistQuery: false });
const text = ref('');
const global = ref(true);
const ignoreCase = ref(false);
const multiline = ref(false);
const dotAll = ref(true);
const unicode = ref(true);
const unicodeSets = ref(false);
const visualizerSVG = ref<ShadowRootExpose>();

const regexValidation = useValidation({
  source: regex,
  rules: [
    {
      message: 'Invalid regex: {0}',
      validator: (value: string) => new RegExp(value),
      getErrorMessage: (value: string) => {
        const _ = new RegExp(value);
        return '';
      },
    },
  ],
});

const results = computed(() => {
  let flags = 'd';
  if (global.value) {
    flags += 'g';
  }
  if (ignoreCase.value) {
    flags += 'i';
  }
  if (multiline.value) {
    flags += 'm';
  }
  if (dotAll.value) {
    flags += 's';
  }
  if (unicode.value) {
    flags += 'u';
  }
  else if (unicodeSets.value) {
    flags += 'v';
  }

  try {
    return matchRegex(regex.value, text.value, flags);
  }
  catch {
    return [];
  }
});

// The sample is built off the main thread so a pathological pattern can only stall the Worker,
// which is dropped after SAMPLE_TIMEOUT_MS.
const SAMPLE_TIMEOUT_MS = 1000;
const sample = ref('');
let sampleWorker: Worker | undefined;
let sampleTimer: ReturnType<typeof setTimeout> | undefined;
let sampleRequest = 0;

function stopSampleWorker() {
  clearTimeout(sampleTimer);
  sampleWorker?.terminate();
  sampleWorker = undefined;
}

watch(regex, (pattern) => {
  const id = ++sampleRequest;
  clearTimeout(sampleTimer);
  if (!pattern) {
    sample.value = '';
    return;
  }
  if (!sampleWorker) {
    sampleWorker = new Worker(new URL('./regex-sample.worker.ts', import.meta.url), { type: 'module' });
    sampleWorker.onmessage = ({ data }: MessageEvent<{ id: number, sample: string }>) => {
      if (data.id === sampleRequest) {
        clearTimeout(sampleTimer);
        sample.value = data.sample;
      }
    };
    sampleWorker.onerror = () => {
      stopSampleWorker();
      sample.value = '';
    };
  }
  sampleTimer = setTimeout(() => {
    stopSampleWorker();
    sample.value = '';
  }, SAMPLE_TIMEOUT_MS);
  sampleWorker.postMessage({ id, pattern });
}, { immediate: true });

onBeforeUnmount(stopSampleWorker);

watchEffect(
  async () => {
    const regexValue = regex.value;
    const visualizer = visualizerSVG.value?.shadow_root;
    if (visualizer) {
      while (visualizer.lastChild) {
        visualizer.removeChild(visualizer.lastChild);
      }
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      try {
        await render(regexValue, svg);
      }
      catch {
      }
      visualizer.appendChild(svg);
    }
  },
);

const cheatsheet = [
  {
    title: 'Normal characters',
    rows: [
      { expr: '. or [^\\n\\r]', desc: 'Any character excluding newline or carriage return' },
      { expr: '[A-Za-z]', desc: 'Alphabet' },
      { expr: '[a-z]', desc: 'Lowercase alphabet' },
      { expr: '[A-Z]', desc: 'Uppercase alphabet' },
      { expr: '\\d or [0-9]', desc: 'Digit' },
      { expr: '\\D or [^0-9]', desc: 'Non-digit' },
      { expr: '_', desc: 'Underscore' },
      { expr: '\\w or [A-Za-z0-9_]', desc: 'Alphabet, digit or underscore' },
      { expr: '\\W or [^A-Za-z0-9_]', desc: 'Inverse of \\w' },
      { expr: '\\S', desc: 'Inverse of \\s' },
    ],
  },
  {
    title: 'Whitespace',
    rows: [
      { expr: ' ', desc: 'Space' },
      { expr: '\\t', desc: 'Tab' },
      { expr: '\\n', desc: 'Newline' },
      { expr: '\\r', desc: 'Carriage return' },
      { expr: '\\s', desc: 'Space, tab, newline or carriage return' },
    ],
  },
  {
    title: 'Character sets',
    rows: [
      { expr: '[xyz]', desc: 'Either x, y or z' },
      { expr: '[^xyz]', desc: 'Neither x, y nor z' },
      { expr: '[1-3]', desc: 'Either 1, 2 or 3' },
      { expr: '[^1-3]', desc: 'Neither 1, 2 nor 3' },
    ],
  },
  {
    title: 'Escaping (outside set)',
    rows: [
      { expr: '\\.', desc: 'Period' },
      { expr: '\\^', desc: 'Caret' },
      { expr: '\\$', desc: 'Dollar sign' },
      { expr: '\\|', desc: 'Pipe' },
      { expr: '\\\\', desc: 'Backslash' },
      { expr: '\\(  \\)', desc: 'Brackets' },
      { expr: '\\[  \\]', desc: 'Square brackets' },
      { expr: '\\{  \\}', desc: 'Curly brackets' },
    ],
  },
  {
    title: 'Quantifiers',
    rows: [
      { expr: '{2}', desc: 'Exactly 2' },
      { expr: '{2,}', desc: 'At least 2' },
      { expr: '{2,7}', desc: 'At least 2, no more than 7' },
      { expr: '*', desc: '0 or more' },
      { expr: '+', desc: '1 or more' },
      { expr: '?', desc: 'Exactly 0 or 1' },
    ],
  },
  {
    title: 'Boundaries',
    rows: [
      { expr: '^', desc: 'Start of string' },
      { expr: '$', desc: 'End of string' },
      { expr: '\\b', desc: 'Word boundary' },
    ],
  },
  {
    title: 'Matching',
    rows: [
      { expr: 'foo|bar', desc: 'Match foo or bar' },
      { expr: 'foo(?=bar)', desc: 'Match foo if before bar' },
      { expr: 'foo(?!bar)', desc: 'Match foo if NOT before bar' },
      { expr: '(?<=bar)foo', desc: 'Match foo if after bar' },
      { expr: '(?<!bar)foo', desc: 'Match foo if NOT after bar' },
    ],
  },
  {
    title: 'Groups & Capturing',
    rows: [
      { expr: '(foo)', desc: 'Capturing group' },
      { expr: '(?:foo)', desc: 'Non-capturing group' },
      { expr: '(foo)bar\\1', desc: 'Backreference to 1st group' },
    ],
  },
];
</script>

<template>
  <div class="regex-layout" style="flex: 1 1 auto; width: 100%; max-width: 1400px; margin-top: 0; display: flex; gap: 16px; align-items: start;">
    <!-- Left: Tester -->
    <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px;">
      <!-- Regex input -->
      <div class="kt-terminal rt-card">
        <div class="kt-terminal-bar rt-bar">
          <span class="rt-title">{{ t('tools.regex-tester.ui.regexBarTitle') }}</span>
        </div>
        <div class="rt-body">
          <c-input-text
            v-model:value="regex"
            :label="t('tools.regex-tester.ui.regexLabel')"
            :placeholder="t('tools.regex-tester.ui.regexPlaceholder')"
            multiline
            autofocus
            rows="3"
            :validation="regexValidation"
          />
          <div class="kt-pill-row" style="margin-top: 10px;">
            <button type="button" class="kt-pill" :class="{ 'kt-pill-active': global }" :title="t('tools.regex-tester.ui.globalTitle')" @click="global = !global">
              {{ t('tools.regex-tester.ui.globalLabel') }}
            </button>
            <button type="button" class="kt-pill" :class="{ 'kt-pill-active': ignoreCase }" :title="t('tools.regex-tester.ui.ignoreCaseTitle')" @click="ignoreCase = !ignoreCase">
              {{ t('tools.regex-tester.ui.ignoreCaseLabel') }}
            </button>
            <button type="button" class="kt-pill" :class="{ 'kt-pill-active': multiline }" title="Allows ^ and $ to match next to newline characters." @click="multiline = !multiline">
              {{ t('tools.regex-tester.ui.multilineLabel') }}
            </button>
            <button type="button" class="kt-pill" :class="{ 'kt-pill-active': dotAll }" :title="t('tools.regex-tester.ui.singlelineTitle')" @click="dotAll = !dotAll">
              {{ t('tools.regex-tester.ui.singlelineLabel') }}
            </button>
            <button type="button" class="kt-pill" :class="{ 'kt-pill-active': unicode }" :title="t('tools.regex-tester.ui.unicodeTitle')" @click="unicode = !unicode">
              {{ t('tools.regex-tester.ui.unicodeLabel') }}
            </button>
            <button type="button" class="kt-pill" :class="{ 'kt-pill-active': unicodeSets }" :title="t('tools.regex-tester.ui.unicodeSetsTitle')" @click="unicodeSets = !unicodeSets">
              {{ t('tools.regex-tester.ui.unicodeSetsLabel') }}
            </button>
          </div>
          <div class="kt-divider" />
          <c-input-text
            v-model:value="text"
            :label="t('tools.regex-tester.ui.textLabel')"
            :placeholder="t('tools.regex-tester.ui.textPlaceholder')"
            multiline
            rows="5"
          />
        </div>
      </div>

      <!-- Matches -->
      <div class="kt-terminal rt-card">
        <div class="kt-terminal-bar rt-bar">
          <span class="rt-title">{{ t('tools.regex-tester.ui.matchesBarTitle') }}</span>
          <span v-if="results?.length > 0" class="rt-count">{{ results.length }}</span>
        </div>
        <div class="rt-body rt-body-matches">
          <template v-if="results?.length > 0">
            <div class="rt-match-header">
              <span class="rt-match-col-idx">{{ t('tools.regex-tester.ui.matchIndex') }}</span>
              <span class="rt-match-col-val">{{ t('tools.regex-tester.ui.matchValue') }}</span>
              <span class="rt-match-col-cap">{{ t('tools.regex-tester.ui.matchCaptures') }}</span>
              <span class="rt-match-col-grp">{{ t('tools.regex-tester.ui.matchGroups') }}</span>
            </div>
            <div
              v-for="match of results"
              :key="match.index"
              class="rt-match-row"
            >
              <span class="rt-match-col-idx rt-match-idx">{{ match.index }}</span>
              <span class="rt-match-col-val rt-match-val">{{ match.value }}</span>
              <span class="rt-match-col-cap rt-match-meta">
                <span v-for="capture in match.captures" :key="capture.name" class="rt-capture">
                  "{{ capture.name }}" = {{ capture.value }} [{{ capture.start }}-{{ capture.end }}]
                </span>
              </span>
              <span class="rt-match-col-grp rt-match-meta">
                <span v-for="group in match.groups" :key="group.name" class="rt-capture">
                  "{{ group.name }}" = {{ group.value }} [{{ group.start }}-{{ group.end }}]
                </span>
              </span>
            </div>
          </template>
          <div v-else class="rt-no-match">
            <span class="kt-prompt">&gt;_</span> {{ t('tools.regex-tester.ui.noMatch') }}
          </div>
        </div>
      </div>

      <!-- Sample -->
      <div class="kt-terminal rt-card">
        <div class="kt-terminal-bar rt-bar">
          <span class="rt-title">{{ t('tools.regex-tester.ui.sampleBarTitle') }}</span>
        </div>
        <div class="rt-body">
          <pre class="rt-sample">{{ sample || 'N/A' }}</pre>
        </div>
      </div>

      <!-- Diagram -->
      <div class="kt-terminal rt-card">
        <div class="kt-terminal-bar rt-bar">
          <span class="rt-title">{{ t('tools.regex-tester.ui.diagramBarTitle') }}</span>
        </div>
        <div class="rt-body rt-diagram-body">
          <shadow-root ref="visualizerSVG">
&#xa0;
          </shadow-root>
        </div>
      </div>
    </div>

    <!-- Right: Cheatsheet -->
    <div class="cheatsheet-panel">
      <div class="rt-cs-panel">
        <div class="rt-cs-panel-bar kt-terminal-bar">
          <span class="rt-cs-panel-title">{{ t('tools.regex-tester.ui.quickReference') }}</span>
        </div>
        <div class="rt-cheatsheet-body">
          <div
            v-for="section in cheatsheet"
            :key="section.title"
            class="rt-cs-section"
          >
            <div class="rt-cs-header">
              {{ section.title }}
            </div>
            <table style="width: 100%; border-collapse: collapse;">
              <tr
                v-for="row in section.rows"
                :key="row.expr"
                style="border-bottom: 1px solid rgba(255,255,255,0.05);"
              >
                <td style="padding: 3px 8px 3px 0; white-space: nowrap; width: 1%;">
                  <code class="rt-cs-expr">{{ row.expr }}</code>
                </td>
                <td style="padding: 3px 0; font-size: 0.72rem; opacity: 0.7;">
                  {{ row.desc }}
                </td>
              </tr>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kt-terminal-bar { background: var(--kt-term-bar-bg) !important; }

.regex-layout {
  container-type: inline-size;
  min-width: 0;
  max-width: 100%;
  overflow: visible;
}

@media (max-width: 850px) {
  .regex-layout {
    flex-direction: column;
  }

  .cheatsheet-panel {
    width: 100% !important;
    position: static !important;
    max-height: none !important;
  }
}

.cheatsheet-panel {
  width: 340px;
  flex-shrink: 0;
  position: sticky;
  top: 16px;
  max-height: calc(100vh / var(--ui-scale) - 80px);
  overflow-y: auto;
}

.cheatsheet-panel::-webkit-scrollbar {
  width: 4px;
}

.cheatsheet-panel::-webkit-scrollbar-track {
  background: transparent;
}

.cheatsheet-panel::-webkit-scrollbar-thumb {
  background: rgba(var(--kt-accent-rgb), 0.3);
  border-radius: 2px;
}

.cheatsheet-panel::-webkit-scrollbar-thumb:hover {
  background: rgba(var(--kt-accent-rgb), 0.55);
}

.rt-bar {
  padding: 3px 10px !important;
  display: flex;
  align-items: center;
  gap: 8px;
}

.rt-title {
  flex: 1;
  font-size: 0.72rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.75);
  letter-spacing: 0.1em;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.rt-count {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 2px 7px;
  border-radius: 4px;
  background: rgba(var(--kt-accent-rgb), 0.15);
  color: var(--kt-accent);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.3);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.rt-body {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
}

/* Allow flag pills to wrap rather than blow out the card width */
.rt-body .kt-pill-row {
  flex-shrink: 1;
  flex-wrap: wrap;
  width: auto;
  overflow: visible;
  border-radius: 6px;
}

/* Collapse NaiveUI form-item margin inside rt-body */
.rt-body ::v-deep(.n-form-item) { margin-bottom: 0 !important; }
.rt-body ::v-deep(.n-form-item-label) { padding-bottom: 2px !important; }
.rt-body ::v-deep(.n-form-item-feedback-wrapper) { min-height: 0 !important; }

/* Green text inside Regex and Text inputs */
.rt-body ::v-deep(.n-input__textarea-el),
.rt-body ::v-deep(.n-input__input-el) {
  color: var(--kt-accent) !important;
  caret-color: var(--kt-accent);
}

/* Shrink the divider margin in this context */
.rt-body .kt-divider { margin: 4px 0; }

.rt-body-matches {
  padding: 0;
}

.rt-match-header {
  display: grid;
  grid-template-columns: 60px 1fr 1fr 1fr;
  gap: 8px;
  padding: 5px 14px;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.35);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.1);
}

.rt-match-row {
  display: grid;
  grid-template-columns: 60px 1fr 1fr 1fr;
  gap: 8px;
  padding: 7px 14px;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.06);
  font-size: 0.75rem;
  align-items: start;
}

.rt-match-row:last-child {
  border-bottom: none;
}

.rt-match-idx {
  color: rgba(255, 255, 255, 0.4);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.rt-match-val {
  color: var(--kt-accent);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  word-break: break-all;
}

.rt-match-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.rt-capture {
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  word-break: break-all;
}

.rt-no-match {
  padding: 14px;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.3);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  display: flex;
  align-items: center;
  gap: 8px;
}

.rt-sample {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: var(--kt-accent);
  white-space: pre-wrap;
  word-break: break-all;
  margin: 0;
}

.rt-diagram-body {
  overflow-x: auto;
  padding: 12px 14px;
}

/* Cheatsheet panel - matches PS Builder style */
.rt-cs-panel {
  /* Shared card skin: grained panel, chrome border until hover */
  background: var(--kt-term-bg) var(--kt-grain-img, url('/grain-a12.png')) repeat;
  background-size: 256px 256px;
  border: 1px solid var(--kt-chrome-border, #1f1f1f);
  border-radius: 6px;
  transition: border-color 0.15s;
  overflow: hidden;
}
.rt-cs-panel:hover { border-color: var(--kt-accent); }

.rt-cs-panel-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--kt-term-bar-bg);
  border-bottom: 1px solid var(--kt-term-bar-border);
  padding: 6px 12px;
  min-height: 32px;
}

.rt-cs-panel-title {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

html:not(.dark) .rt-cs-panel-title { color: var(--kt-accent); }

.rt-cheatsheet-body {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.rt-cs-section {
  display: flex;
  flex-direction: column;
}

.rt-cs-header {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  opacity: 0.5;
  margin-bottom: 6px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.rt-cs-expr {
  font-size: 0.72rem;
  color: var(--kt-accent);
  background: rgba(var(--kt-accent-rgb), 0.1);
  padding: 1px 4px;
  border-radius: 3px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}
</style>
