<script setup lang="ts">
import { useStorage } from '@vueuse/core';
import JSON5 from 'json5';
import TextareaCopyable from '@/components/TextareaCopyable.vue';
import { useValidation } from '@/composable/validation';
import { withDefaultOnError } from '@/utils/defaults';
import { formatJson } from './json.models';

const { t } = useI18n();
const inputElement = ref<HTMLElement>();

const rawJson = useStorage('json-prettify:raw-json', '{"hello": "world", "foo": "bar"}');
const indentSize = useStorage('json-prettify:indent-size', 3);
const sortKeys = useStorage('json-prettify:sort-keys', true);
const cleanJson = computed(() => withDefaultOnError(() => formatJson({ rawJson, indentSize, sortKeys }), ''));

const rawJsonValidation = useValidation({
  source: rawJson,
  rules: [
    {
      validator: (v: string) => v === '' || JSON5.parse(v),
      message: t('tools.json-viewer.ui.invalidJson'),
    },
  ],
});
</script>

<template>
  <!-- single element root: multi-root pages break the route <transition> -->
  <div style="display: contents">
    <div class="jv-controls">
      <button type="button" class="kt-pill kt-cut kt-cut-choice" :aria-pressed="!!sortKeys" @click="sortKeys = !sortKeys">
        {{ t('tools.json-viewer.ui.sortKeys') }}
      </button>

      <!-- Indent size stepper -->
      <div class="jv-control">
        <span class="jv-control-label">{{ t('tools.json-viewer.ui.indentSize') }}</span>
        <div class="jv-stepper">
          <button class="jv-step-btn kt-cut kt-cut-bare kt-cut-inside" :disabled="indentSize <= 0" @click="indentSize = Math.max(0, indentSize - 1)">
            −
          </button>
          <span class="jv-step-val">{{ indentSize }}</span>
          <button class="jv-step-btn kt-cut kt-cut-bare kt-cut-inside" :disabled="indentSize >= 10" @click="indentSize = Math.min(10, indentSize + 1)">
            +
          </button>
        </div>
      </div>
    </div>

    <div class="jv-panel">
      <div class="kt-section-label">
        {{ t('tools.json-viewer.ui.yourRawJson') }}
      </div>
      <c-input-text
        ref="inputElement"
        v-model:value="rawJson"
        :validation="rawJsonValidation"
        :placeholder="t('tools.json-viewer.ui.pasteRawJsonPlaceholder')"
        rows="20"
        multiline
        autofocus
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        monospace
      />
    </div>
    <div style="flex: 1 1 300px; min-width: 0;">
      <div class="kt-section-label">
        {{ t('tools.json-viewer.ui.prettifiedVersion') }}
      </div>
      <TextareaCopyable :value="cleanJson" language="json" :follow-height-of="inputElement" />
    </div>
  </div>
</template>

<style scoped>
/* ── Content panel: collapse NaiveUI form-item empty label/feedback space ── */
.jv-panel {
  flex: 1 1 300px;
  min-width: 0;
}

.jv-panel ::v-deep(.n-form-item) { margin-bottom: 0 !important; }
.jv-panel ::v-deep(.n-form-item-label) { padding-bottom: 0 !important; min-height: 0 !important; height: 0 !important; overflow: hidden !important; }
.jv-panel ::v-deep(.n-form-item-feedback-wrapper) { min-height: 0 !important; }

/* ── Controls bar ── */
.jv-controls {
  flex: 0 0 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.kt-pill {
  padding: 6px 15px;
}

.jv-control {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.jv-control-label {
  font-size: 0.72rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  color: rgba(255, 255, 255, 0.5);
  white-space: nowrap;
}

/* ── Stepper ── */
.jv-stepper {
  display: inline-flex;
  align-items: center;
  background: #121212;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 5px;
  overflow: hidden;
}

.jv-step-btn {
  width: 28px;
  height: 28px;
  font-size: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.jv-step-val {
  min-width: 28px;
  text-align: center;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: var(--kt-accent);
}

/* ── Light mode ── */
html:not(.dark) .jv-control-label { color: rgba(0, 0, 0, 0.55); }

html:not(.dark) .jv-stepper { background: #f0f0f0; border-color: rgba(0, 0, 0, 0.18); }
html:not(.dark) .jv-step-val { color: var(--kt-accent); }
</style>
