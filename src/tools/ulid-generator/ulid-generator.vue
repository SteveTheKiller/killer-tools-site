<script setup lang="ts">
import { computedRefreshable } from '@/composable/computedRefreshable';
import { useCopy } from '@/composable/copy';
import { generateUlids } from './ulid-generator.service';

const { t } = useI18n();

const amount = useStorage('ulid-generator-amount', 1);
const format = useStorage<'raw' | 'json'>('ulid-generator-format', 'raw');

const [ulids, refreshUlids] = computedRefreshable(() => {
  const ids = generateUlids(amount.value);
  if (format.value === 'json') {
    return JSON.stringify(ids, null, 2);
  }
  return ids.join('\n');
});

const { copy } = useCopy({ source: ulids, text: t('tools.ulid-generator.ui.copiedMessage') });
</script>

<template>
  <div class="ul-wrap">
    <div class="ul-panel">
      <!-- Controls -->
      <div class="ul-controls">
        <div class="ul-field">
          <span class="ul-sublabel">{{ t('tools.ulid-generator.ui.quantity') }}</span>
          <div class="ul-stepper kt-field">
            <button class="ul-step-btn kt-cut kt-cut-bare kt-cut-inside" :disabled="amount <= 1" @click="amount = Math.max(1, amount - 1)">
              −
            </button>
            <span class="ul-step-val">{{ amount }}</span>
            <button class="ul-step-btn kt-cut kt-cut-bare kt-cut-inside" :disabled="amount >= 100" @click="amount = Math.min(100, amount + 1)">
              +
            </button>
          </div>
        </div>

        <div class="ul-field">
          <span class="ul-sublabel">{{ t('tools.ulid-generator.ui.format') }}</span>
          <KtSwitch
            v-model:value="format"
            :options="[{ value: 'raw', label: t('tools.ulid-generator.ui.formatRaw') }, { value: 'json', label: t('tools.ulid-generator.ui.formatJson') }]"
            :aria-label="t('tools.ulid-generator.ui.format')"
          />
        </div>
      </div>

      <!-- Output -->
      <div class="ul-output-wrap">
        <span class="ul-sublabel">{{ t('tools.ulid-generator.ui.output') }}</span>
        <div class="ul-output kt-out" data-test-id="ulids">
          <pre class="ul-output-text">{{ ulids }}</pre>
        </div>
      </div>

      <!-- Actions -->
      <div class="ul-actions">
        <button type="button" class="ul-btn kt-cut kt-cut-main" @click="copy()">
          <icon-mdi-content-copy />
          {{ t('tools.ulid-generator.ui.copy') }}
        </button>
        <button type="button" class="ul-btn kt-cut kt-cut-gray" data-test-id="refresh" @click="refreshUlids()">
          <icon-mdi-refresh />
          {{ t('tools.ulid-generator.ui.refresh') }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ul-wrap {
  flex: 1 1 480px;
  max-width: 720px;
}

.ul-panel {
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.25);
  border-radius: var(--kt-corner);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ul-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-start;
}

.ul-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.ul-sublabel {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Stepper ── */
.ul-stepper {
  display: flex;
  align-items: center;
}

.ul-step-btn {
  width: 30px;
  height: 32px;
  font-size: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.ul-step-val {
  min-width: 40px;
  text-align: center;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: var(--kt-accent);
  padding: 0 4px;
}

/* ── Toggle pills ── */
/* ── Output ── */
.ul-output-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.ul-output {
  padding: 10px 14px;
  min-height: 42px;
}

.ul-output-text {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: var(--kt-accent);
  margin: 0;
  white-space: pre-wrap;
  word-break: break-all;
  line-height: 1.7;
}

/* ── Actions ── */
.ul-actions {
  display: flex;
  gap: 8px;
}

.ul-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 15px;
  font-size: 0.78rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}
</style>
