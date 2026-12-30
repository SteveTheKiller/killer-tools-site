<script setup lang="ts">
import { useEventListener } from '@vueuse/core';

const { t } = useI18n();

const event = ref<KeyboardEvent>();

useEventListener(document, 'keydown', (e) => {
  event.value = e;
});

const fields = computed(() => [
  { label: t('tools.keycode-info.ui.key'), value: event.value?.key ?? '' },
  { label: t('tools.keycode-info.ui.keycode'), value: event.value ? String(event.value.keyCode) : '' },
  { label: t('tools.keycode-info.ui.code'), value: event.value?.code ?? '' },
  { label: t('tools.keycode-info.ui.location'), value: event.value ? String(event.value.location) : '' },
  {
    label: t('tools.keycode-info.ui.modifiers'),
    value: event.value
      ? [
          event.value.metaKey && 'Meta',
          event.value.shiftKey && 'Shift',
          event.value.ctrlKey && 'Ctrl',
          event.value.altKey && 'Alt',
        ].filter(Boolean).join(' + ')
      : '',
  },
]);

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
  <div class="kc-wrap">
    <!-- Key display -->
    <div class="kc-display">
      <div class="kc-key-area">
        <span v-if="event && event.key.length === 1" class="kc-key-char">{{ event.key }}</span>
        <span v-else-if="event" class="kc-key-name">{{ event.key }}</span>
        <span v-else class="kc-key-placeholder">N/A</span>
      </div>
      <span class="kc-hint">
        <span class="kc-cursor">▋</span>
        {{ t('tools.keycode-info.ui.pressAnyKey') }}
      </span>
    </div>

    <!-- Fields terminal (always rendered) -->
    <div class="kc-terminal">
      <div
        v-for="{ label, value } in fields"
        :key="label"
        class="kc-row"
        :class="{ 'kc-row-empty': !value }"
        @click="copyValue(label, value)"
      >
        <span class="kc-prompt">&gt;_</span>
        <span class="kc-label">{{ label }}</span>
        <span class="kc-value">{{ value || 'N/A' }}</span>
        <span class="kc-copy-icon" :class="{ 'kc-copy-done': copiedLabel === label }">
          <span v-if="copiedLabel === label">✓</span>
          <icon-mdi-content-copy v-else-if="value" />
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kc-wrap {
  flex: 1 1 500px;
  max-width: 800px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ── Key display ── */
.kc-display {
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.25);
  border-radius: var(--kt-corner);
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 120px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  text-align: center;
}

.kc-key-area {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 52px;
}

.kc-key-char {
  font-size: 3rem;
  font-weight: 600;
  color: var(--kt-accent);
  line-height: 1;
}

.kc-key-name {
  font-size: 1.6rem;
  font-weight: 600;
  color: var(--kt-accent);
  line-height: 1;
}

.kc-key-placeholder {
  font-size: 2rem;
  color: rgba(255, 255, 255, 0.15);
  line-height: 1;
}

.kc-hint {
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.35);
  display: flex;
  align-items: center;
  gap: 6px;
}

.kc-cursor {
  color: rgba(var(--kt-accent-rgb), 0.6);
  animation: kc-blink 1.1s step-end infinite;
}

@keyframes kc-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

/* ── Terminal rows ── */
.kc-terminal {
  background: var(--kt-term-bg, #0a0a0a) var(--kt-grain-img, url('/grain-a12.png')) repeat !important;
  background-size: 256px 256px !important;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.3);
  border-radius: var(--kt-corner);
  overflow: hidden;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.kc-row {
  display: grid;
  grid-template-columns: auto 120px 1fr auto;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.07);
  cursor: pointer;
  transition: background 0.1s;
  background: transparent !important;
}

.kc-row:last-child {
  border-bottom: none;
}

.kc-row:hover {
  background: rgba(var(--kt-accent-rgb), 0.05) !important;
}

.kc-row-empty {
  cursor: default;
}

.kc-prompt {
  color: rgba(var(--kt-accent-rgb), 0.5);
  font-weight: 600;
  font-size: 0.75rem;
  user-select: none;
}

.kc-label {
  color: rgba(255, 255, 255, 0.45);
  font-size: 0.75rem;
  white-space: nowrap;
}

.kc-value {
  color: var(--kt-accent);
  font-size: 0.85rem;
  word-break: break-all;
  min-width: 0;
}

.kc-copy-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  font-size: 0.75rem;
  color: rgba(var(--kt-accent-rgb), 0.4);
  transition: color 0.12s;
  flex-shrink: 0;
}

.kc-row:hover .kc-copy-icon {
  color: rgba(var(--kt-accent-rgb), 0.8);
}

.kc-copy-done {
  color: var(--kt-accent) !important;
}

/* ── Light mode ── */
html:not(.dark) .kc-display {
  background: var(--kt-term-bg, #cccccc);
  border-color: rgba(var(--kt-accent-rgb), 0.25);
}

html:not(.dark) .kc-key-placeholder { color: rgba(0, 0, 0, 0.18); }
html:not(.dark) .kc-key-char  { color: var(--kt-accent); }
html:not(.dark) .kc-key-name  { color: var(--kt-accent); }
html:not(.dark) .kc-hint      { color: rgba(0, 0, 0, 0.40); }

html:not(.dark) .kc-terminal {
  background: var(--kt-term-bg, #cccccc) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.25);
}

html:not(.dark) .kc-label     { color: rgba(0, 0, 0, 0.50); }
html:not(.dark) .kc-value     { color: var(--kt-accent); }
html:not(.dark) .kc-copy-icon { color: rgba(var(--kt-accent-rgb), 0.35); }
html:not(.dark) .kc-row:hover .kc-copy-icon { color: rgba(var(--kt-accent-rgb), 0.75); }
html:not(.dark) .kc-copy-done { color: var(--kt-accent) !important; }
</style>
