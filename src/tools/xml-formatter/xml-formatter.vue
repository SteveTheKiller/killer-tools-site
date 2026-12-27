<script setup lang="ts">
import type { UseValidationRule } from '@/composable/validation';
import { formatXml, isValidXML } from './xml-formatter.service';

const defaultValue = '<hello><world>foo</world><world>bar</world></hello>';
const indentSize = useStorage('xml-formatter:indent-size', 2);
const collapseContent = useStorage('xml-formatter:collapse-content', true);

function transformer(value: string) {
  return formatXml(value, {
    indentation: ' '.repeat(indentSize.value),
    collapseContent: collapseContent.value,
    lineSeparator: '\n',
  });
}

const { t } = useI18n();

const rules: UseValidationRule<string>[] = [
  {
    validator: isValidXML,
    message: t('tools.xml-formatter.ui.invalidXml'),
  },
];
</script>

<template>
  <!-- single element root: multi-root pages break the route <transition> -->
  <div style="display: contents">
    <div class="xf-controls">
      <button type="button" class="kt-pill" :class="{ 'kt-pill-active': collapseContent }" @click="collapseContent = !collapseContent">
        {{ t('tools.xml-formatter.ui.collapse') }}
      </button>
      <div class="xf-control">
        <span class="xf-control-label">{{ t('tools.xml-formatter.ui.indentSize') }}</span>
        <div class="xf-stepper">
          <button class="xf-step-btn" :disabled="indentSize <= 0" @click="indentSize = Math.max(0, indentSize - 1)">
            −
          </button>
          <span class="xf-step-val">{{ indentSize }}</span>
          <button class="xf-step-btn" :disabled="indentSize >= 10" @click="indentSize = Math.min(10, indentSize + 1)">
            +
          </button>
        </div>
      </div>
    </div>

    <format-transformer
      :input-label="t('tools.xml-formatter.ui.inputLabel')"
      :input-placeholder="t('tools.xml-formatter.ui.inputPlaceholder')"
      :output-label="t('tools.xml-formatter.ui.outputLabel')"
      output-language="xml"
      :input-validation-rules="rules"
      :transformer="transformer"
      :input-default="defaultValue"
    />
  </div>
</template>

<style scoped>
.xf-controls {
  flex: 0 0 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.kt-pill {
  border-radius: 6px !important;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.3) !important;
}

.xf-control {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.xf-control-label {
  font-size: 0.72rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  color: rgba(255, 255, 255, 0.5);
  white-space: nowrap;
}

.xf-stepper {
  display: inline-flex; align-items: center;
  background: #121212; border: 1px solid rgba(var(--kt-accent-rgb), 0.2); border-radius: 5px; overflow: hidden;
}
.xf-step-btn {
  width: 28px; height: 28px; background: transparent; border: none;
  border-right: 1px solid rgba(var(--kt-accent-rgb), 0.12); color: var(--kt-accent); font-size: 1rem;
  cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.12s;
}
.xf-step-btn:last-child { border-right: none; border-left: 1px solid rgba(var(--kt-accent-rgb), 0.12); }
.xf-step-btn:hover:not(:disabled) { background: rgba(var(--kt-accent-rgb), 0.1); }
.xf-step-btn:disabled { opacity: 0.3; cursor: default; }
.xf-step-val {
  min-width: 28px; text-align: center;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace; font-size: 0.82rem; color: var(--kt-accent);
}

/* ── Light mode ── */
html:not(.dark) .xf-control-label { color: rgba(0, 0, 0, 0.55); }

html:not(.dark) .xf-stepper { background: #f0f0f0; border-color: rgba(0, 0, 0, 0.18); }
html:not(.dark) .xf-step-btn { color: var(--kt-accent); border-color: rgba(0, 0, 0, 0.10); }
html:not(.dark) .xf-step-btn:last-child { border-color: rgba(0, 0, 0, 0.10); }
html:not(.dark) .xf-step-btn:hover:not(:disabled) { background: rgba(var(--kt-accent-rgb), 0.08); }
html:not(.dark) .xf-step-val { color: var(--kt-accent); }
</style>
