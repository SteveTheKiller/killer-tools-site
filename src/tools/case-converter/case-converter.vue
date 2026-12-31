<script setup lang="ts">
import { convertCase } from './case-converter.models';

const { t } = useI18n();

const input = ref('lorem ipsum dolor sit amet');

const formats = computed(() => convertCase(input.value));

const copiedLabel = ref<string | null>(null);
async function copyValue(label: string, value: string) {
  if (!value) {
    return;
  }
  await navigator.clipboard.writeText(value);
  copiedLabel.value = label;
  setTimeout(() => {
    if (copiedLabel.value === label) {
      copiedLabel.value = null;
    }
  }, 2000);
}
</script>

<template>
  <div class="case-tool">
    <c-input-text
      v-model:value="input"
      :placeholder="t('tools.case-converter.ui.inputPlaceholder')"
      raw-text
      autofocus
      mb-3
    />

    <div class="kt-terminal case-terminal">
      <div class="kt-terminal-bar case-section-header">
        {{ t('tools.case-converter.ui.output') }}
      </div>

      <div class="kt-rows">
        <div
          v-for="{ label, value } in formats"
          :key="label"
          class="case-row"
          @click="copyValue(label, value)"
        >
          <span class="case-prompt">&gt;_</span>
          <span class="case-label">{{ label }}</span>
          <code class="case-value">{{ value }}</code>
          <span class="case-copy">
            <kt-icon v-if="copiedLabel === label" name="check" />
            <kt-icon v-else name="copy" />
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.case-tool {
  flex: 1 1 700px;
  /* The field above the list is as wide as a field can be */
  max-width: 860PX;
  container-type: inline-size;
}

.case-row {
  display: grid;
  grid-template-columns: auto 120px 1fr auto;
  align-items: center;
  gap: 10px;
  padding: 7px 12px;
  cursor: pointer;
  transition: background 0.1s;
  background: transparent !important;
}

.case-row:hover { background: rgba(var(--kt-accent-rgb), 0.05) !important; }

.case-prompt {
  color: rgba(var(--kt-accent-rgb), 0.5);
  font-weight: 600;
  font-size: 0.75rem;
  user-select: none;
}

.case-label {
  color: rgba(255, 255, 255, 0.45);
  font-size: 0.75rem;
  white-space: nowrap;
}

.case-value {
  color: var(--kt-accent);
  font-size: 0.82rem;
  word-break: break-all;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.case-copy {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  flex-shrink: 0;
}

@container (max-width: 480px) {
  .case-row { grid-template-columns: 120px 1fr auto; }
  .case-prompt { display: none; }
}
</style>
