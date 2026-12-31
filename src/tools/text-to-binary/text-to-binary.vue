<script setup lang="ts">
import { useCopy } from '@/composable/copy';
import { isNotThrowing } from '@/utils/boolean';
import { withDefaultOnError } from '@/utils/defaults';
import { convertAsciiBinaryToText, convertTextToAsciiBinary } from './text-to-binary.models';

const { t } = useI18n();

const text = ref('');
const binary = ref('');
let updating = false;

const binaryValid = computed(() =>
  binary.value === '' || isNotThrowing(() => convertAsciiBinaryToText(binary.value)),
);

watch(text, (val) => {
  if (updating) {
    return;
  }
  updating = true;
  binary.value = convertTextToAsciiBinary(val);
  nextTick(() => {
    updating = false;
  });
});

watch(binary, (val) => {
  if (updating) {
    return;
  }
  if (val === '' || isNotThrowing(() => convertAsciiBinaryToText(val))) {
    updating = true;
    text.value = withDefaultOnError(() => convertAsciiBinaryToText(val), '');
    nextTick(() => {
      updating = false;
    });
  }
});

const { copy: copyText, isJustCopied: copiedText } = useCopy({ source: text, text: t('tools.text-to-binary.ui.textCopied') });
const { copy: copyBinary, isJustCopied: copiedBinary } = useCopy({ source: binary, text: t('tools.text-to-binary.ui.binaryCopied') });
</script>

<template>
  <div class="tb-wrap">
    <div class="tb-panel kt-terminal">
      <div class="tb-panel-bar kt-terminal-bar">
        <span class="kt-terminal-bar-title">{{ t('tools.text-to-binary.ui.panelTitle') }}</span>
      </div>
      <div class="tb-body">
        <!-- Text side -->
        <div class="tb-side">
          <div class="tb-side-header">
            <span class="tb-sublabel">{{ t('tools.text-to-binary.ui.textLabel') }}</span>
            <button class="tb-copy-btn kt-cut kt-cut-main" :disabled="!text" @click="copyText()">
              <template v-if="copiedText">
                <kt-icon name="check" />
                {{ t('tools.text-to-binary.ui.copied') }}
              </template>
              <template v-else>
                <kt-icon name="copy" />
                {{ t('tools.text-to-binary.ui.copy') }}
              </template>
            </button>
          </div>
          <textarea
            v-model="text"
            class="tb-textarea kt-field"
            :placeholder="t('tools.text-to-binary.ui.textPlaceholder')"
            rows="8"
            spellcheck="false"
            autofocus
            data-test-id="text-to-binary-input"
          />
        </div>

        <!-- Divider -->
        <div class="tb-divider">
          <span class="tb-arrows">⟷</span>
          <span class="tb-divider-label">ASCII<br>BIN</span>
        </div>

        <!-- Binary side -->
        <div class="tb-side">
          <div class="tb-side-header">
            <span class="tb-sublabel">{{ t('tools.text-to-binary.ui.binaryLabel') }}</span>
            <button class="tb-copy-btn kt-cut kt-cut-main" :disabled="!binary || !binaryValid" @click="copyBinary()">
              <template v-if="copiedBinary">
                <kt-icon name="check" />
                {{ t('tools.text-to-binary.ui.copied') }}
              </template>
              <template v-else>
                <kt-icon name="copy" />
                {{ t('tools.text-to-binary.ui.copy') }}
              </template>
            </button>
          </div>
          <textarea
            v-model="binary"
            class="tb-textarea tb-textarea-binary kt-field"
            :aria-invalid="!!binary && !binaryValid"
            placeholder="e.g. 01001000 01100101 01101100 01101100 01101111"
            rows="8"
            spellcheck="false"
            data-test-id="binary-to-text-input"
          />
          <ErrorText v-if="binary && !binaryValid">
            {{ t('tools.text-to-binary.ui.invalidBinary') }}
          </ErrorText>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tb-wrap {
  flex: 1 1 700px;
  max-width: 1200px;
}

.tb-panel {
  display: flex;
  flex-direction: column;
}

.tb-panel-bar {
  /* padding inherits from .kt-terminal-bar global (6px 10px) */
}

.tb-body {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 16px;
}

/* ── Side ── */
.tb-side {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tb-side-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.tb-sublabel {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Textarea ── */
.tb-textarea {
  width: 100%;
  padding: 10px 12px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.85);
  resize: vertical;
  line-height: 1.65;
  box-sizing: border-box;
}

.tb-textarea::placeholder {
  color: rgba(255, 255, 255, 0.45);
}

.tb-textarea-binary {
  color: var(--kt-accent);
  font-size: 0.75rem;
  word-break: break-all;
}

/* ── Divider ── */
.tb-divider {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding-top: 28px;
  flex-shrink: 0;
}

.tb-arrows {
  font-size: 1.1rem;
  color: rgba(var(--kt-accent-rgb), 0.35);
  user-select: none;
}

.tb-divider-label {
  font-size: 0.55rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: rgba(255, 255, 255, 0.2);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  text-align: center;
  line-height: 1.4;
}

/* ── Copy button ── */
.tb-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  font-size: 0.7rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Responsive: single column ── */
@media (max-width: 500px) {
  .tb-body {
    flex-direction: column;
    align-items: stretch;
  }

  .tb-divider {
    flex-direction: row;
    padding-top: 0;
    width: 100%;
    justify-content: center;
    gap: 8px;
  }
}

/* ── Light mode ── */
html:not(.dark) .tb-sublabel { color: rgba(0, 0, 0, 0.55); }

html:not(.dark) .tb-arrows { color: rgba(var(--kt-accent-rgb), 0.45); }

html:not(.dark) .tb-divider-label { color: rgba(0, 0, 0, 0.30); }

html:not(.dark) .tb-textarea {
  color: rgba(0, 0, 0, 0.85);
}

html:not(.dark) .tb-textarea::placeholder { color: rgba(0, 0, 0, 0.25); }
html:not(.dark) .tb-textarea-binary { color: var(--kt-accent); }
</style>
