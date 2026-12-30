<script setup lang="ts">
import { Check, Copy } from '@vicons/tabler';
import { stringify as stringifyToml } from 'iarna-toml-esm';
import { parse as parseYaml } from 'yaml';
import { isNotThrowing } from '@/utils/boolean';
import { withDefaultOnError } from '@/utils/defaults';
import { stringifyJson } from '@/utils/exactJson';

const { t } = useI18n();

const input = ref('');
const outputFormat = ref<'json' | 'toml'>('json');
const copied = ref(false);

const isValid = computed(() => {
  if (!input.value.trim()) {
    return true;
  }
  return isNotThrowing(() => parseYaml(input.value));
});

const output = computed(() => {
  if (!input.value.trim()) {
    return '';
  }
  if (!isValid.value) {
    return '';
  }
  return withDefaultOnError(() => {
    const obj = parseYaml(input.value, { merge: true, intAsBigInt: true });
    if (!obj) {
      return '';
    }
    if (outputFormat.value === 'json') {
      return stringifyJson(obj, 2);
    }
    return [stringifyToml(obj as any)].flat().join('\n').trim();
  }, '');
});

function copyOutput() {
  if (!output.value) {
    return;
  }
  navigator.clipboard.writeText(output.value);
  copied.value = true;
  setTimeout(() => {
    copied.value = false;
  }, 1500);
}
</script>

<template>
  <div style="flex: 1 1 900px; max-width: 1400px; margin-top: 0;">
    <div mb-4 flex items-center gap-3>
      <span class="text-sm op-60">{{ t('tools.yaml-converter.ui.convertTo') }}</span>
      <div class="kt-pill-row">
        <button type="button" class="kt-pill kt-cut kt-cut-choice" :aria-pressed="outputFormat === 'json'" @click="outputFormat = 'json'">
          JSON
        </button>
        <button type="button" class="kt-pill kt-cut kt-cut-choice" :aria-pressed="outputFormat === 'toml'" @click="outputFormat = 'toml'">
          TOML
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-12px md:grid-cols-2">
      <div>
        <div class="mb-1 text-xs op-60">
          {{ t('tools.yaml-converter.ui.inputLabel') }}
        </div>
        <c-input-text
          v-model:value="input"
          multiline
          :rows="20"
          autofocus
          :placeholder="t('tools.yaml-converter.ui.inputPlaceholder')"
          raw-text
          font-mono
        />
        <ErrorText v-if="!isValid" class="mt-1">
          {{ t('tools.yaml-converter.ui.invalidYaml') }}
        </ErrorText>
      </div>

      <div>
        <div mb-1 flex items-center justify-between>
          <span class="text-xs op-60">{{ t('tools.yaml-converter.ui.outputLabel', { format: outputFormat.toUpperCase() }) }}</span>
          <c-button
            v-if="output"
            circle
            variant="text"
            style="width: 24px; height: 24px;"
            @click="copyOutput"
          >
            <n-icon size="14" :component="copied ? Check : Copy" />
          </c-button>
        </div>
        <div
          class="rounded"
          style="background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); min-height: 460px; max-height: 460px; overflow: auto; padding: 10px 12px;"
        >
          <pre style="margin: 0; font-size: 0.8rem; white-space: pre; word-break: normal; opacity: 0.9;">{{ output }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>
