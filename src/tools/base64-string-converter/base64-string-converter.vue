<script setup lang="ts">
import { useCopy } from '@/composable/copy';
import { base64ToText, isValidBase64, textToBase64 } from '@/utils/base64';
import { withDefaultOnError } from '@/utils/defaults';

const { t } = useI18n();

const encodeUrlSafe = useStorage('base64-string-converter--encode-url-safe', false);
const decodeUrlSafe = useStorage('base64-string-converter--decode-url-safe', false);

const textInput = ref('');
const base64Output = computed(() => textToBase64(textInput.value, { makeUrlSafe: encodeUrlSafe.value }));
const { copy: copyTextBase64, isJustCopied: copiedEncode } = useCopy({ source: base64Output, text: t('tools.base64-string-converter.ui.base64CopiedToClipboard') });

const base64Input = ref('');
const b64IsValid = computed(() =>
  base64Input.value === '' || isValidBase64(base64Input.value.trim(), { makeUrlSafe: decodeUrlSafe.value }),
);
const textOutput = computed(() =>
  withDefaultOnError(() => base64ToText(base64Input.value.trim(), { makeUrlSafe: decodeUrlSafe.value }), ''),
);
const { copy: copyText, isJustCopied: copiedDecode } = useCopy({ source: textOutput, text: t('tools.base64-string-converter.ui.stringCopiedToClipboard') });
</script>

<template>
  <div class="b6-layout">
    <!-- Encode panel -->
    <div class="b6-panel kt-terminal">
      <div class="b6-panel-header kt-terminal-bar">
        <span class="b6-panel-title kt-terminal-bar-title">{{ t('tools.base64-string-converter.ui.stringToBase64Title') }}</span>
      </div>
      <div class="b6-body">
        <div class="b6-pill-row">
          <span class="b6-label">{{ t('tools.base64-string-converter.ui.encodingLabel') }}</span>
          <div class="b6-pills">
            <button type="button" class="b6-pill" :class="{ 'b6-pill-active': !encodeUrlSafe }" @click="encodeUrlSafe = false">
              {{ t('tools.base64-string-converter.ui.standard') }}
            </button>
            <button type="button" class="b6-pill" :class="{ 'b6-pill-active': encodeUrlSafe }" @click="encodeUrlSafe = true">
              {{ t('tools.base64-string-converter.ui.urlSafe') }}
            </button>
          </div>
        </div>

        <div class="b6-field">
          <span class="b6-label">{{ t('tools.base64-string-converter.ui.stringToEncodeLabel') }}</span>
          <textarea
            v-model="textInput"
            class="b6-textarea"
            :placeholder="t('tools.base64-string-converter.ui.stringInputPlaceholder')"
            rows="5"
            spellcheck="false"
          />
        </div>

        <div class="b6-field">
          <span class="b6-label">{{ t('tools.base64-string-converter.ui.base64OutputLabel') }}</span>
          <textarea
            class="b6-textarea b6-textarea-output"
            :value="base64Output"
            :placeholder="t('tools.base64-string-converter.ui.base64OutputPlaceholder')"
            rows="5"
            readonly
            spellcheck="false"
          />
        </div>

        <div class="b6-actions">
          <button class="b6-btn b6-btn-accent" @click="copyTextBase64()">
            <icon-mdi-check v-if="copiedEncode" />
            <icon-mdi-content-copy v-else />
            {{ copiedEncode ? t('tools.base64-string-converter.ui.copied') : t('tools.base64-string-converter.ui.copyBase64') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Decode panel -->
    <div class="b6-panel kt-terminal">
      <div class="b6-panel-header kt-terminal-bar">
        <span class="b6-panel-title kt-terminal-bar-title">{{ t('tools.base64-string-converter.ui.base64ToStringTitle') }}</span>
      </div>
      <div class="b6-body">
        <div class="b6-pill-row">
          <span class="b6-label">{{ t('tools.base64-string-converter.ui.encodingLabel') }}</span>
          <div class="b6-pills">
            <button type="button" class="b6-pill" :class="{ 'b6-pill-active': !decodeUrlSafe }" @click="decodeUrlSafe = false">
              {{ t('tools.base64-string-converter.ui.standard') }}
            </button>
            <button type="button" class="b6-pill" :class="{ 'b6-pill-active': decodeUrlSafe }" @click="decodeUrlSafe = true">
              {{ t('tools.base64-string-converter.ui.urlSafe') }}
            </button>
          </div>
        </div>

        <div class="b6-field">
          <span class="b6-label">{{ t('tools.base64-string-converter.ui.base64ToDecodeLabel') }}</span>
          <textarea
            v-model="base64Input"
            class="b6-textarea"
            :class="{ 'b6-textarea-error': !b64IsValid }"
            :placeholder="t('tools.base64-string-converter.ui.base64InputPlaceholder')"
            rows="5"
            spellcheck="false"
          />
          <span v-if="!b64IsValid" class="b6-error-msg">{{ t('tools.base64-string-converter.ui.invalidBase64') }}</span>
        </div>

        <div class="b6-field">
          <span class="b6-label">{{ t('tools.base64-string-converter.ui.decodedStringLabel') }}</span>
          <textarea
            class="b6-textarea b6-textarea-output"
            :value="textOutput"
            :placeholder="t('tools.base64-string-converter.ui.decodedOutputPlaceholder')"
            rows="5"
            readonly
            spellcheck="false"
          />
        </div>

        <div class="b6-actions">
          <button class="b6-btn b6-btn-accent" @click="copyText()">
            <icon-mdi-check v-if="copiedDecode" />
            <icon-mdi-content-copy v-else />
            {{ copiedDecode ? t('tools.base64-string-converter.ui.copied') : t('tools.base64-string-converter.ui.copyDecodedString') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ── Layout ── */
.b6-layout {
  flex-wrap: wrap;
  display: flex;
  gap: 16px;
  align-items: flex-start;
  width: 100%;
  flex: 1 1 100% !important;
  max-width: 100% !important;
  min-width: 0;
}

/* ── Panel ── */
.b6-panel {
  display: flex;
  flex-direction: column;
  flex: 1 1 300px;
  min-width: 0;
}

.b6-panel-header {
  padding: 8px 12px;
}

.b6-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  flex: 1 1 300px;
}

.b6-label {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.b6-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.b6-pill-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.b6-pills {
  display: flex;
  background: #121212;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 5px;
  overflow: hidden;
}

.b6-pill {
  padding: 5px 14px;
  background: transparent;
  border: none;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  border-right: 1px solid rgba(var(--kt-accent-rgb), 0.15);
}

.b6-pill:last-child { border-right: none; }
.b6-pill:hover:not(.b6-pill-active) { background: rgba(var(--kt-accent-rgb), 0.07); color: rgba(255, 255, 255, 0.65); }
.b6-pill-active { background: rgba(var(--kt-accent-rgb), 0.15); color: var(--kt-accent); }

.b6-textarea {
  background: #121212;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 5px;
  padding: 8px 10px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.75);
  outline: none;
  resize: vertical;
  transition: border-color 0.15s;
  width: 100%;
  box-sizing: border-box;
  line-height: 1.5;
}

.b6-textarea:focus { border-color: rgba(var(--kt-accent-rgb), 0.5); }
.b6-textarea::placeholder { color: rgba(255, 255, 255, 0.38); }
.b6-textarea-output { color: var(--kt-accent); cursor: default; resize: none; }
.b6-textarea-error { border-color: rgba(200, 50, 50, 0.5) !important; }

.b6-error-msg {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.7rem;
  color: #e05555;
}

.b6-actions {
  display: flex;
  justify-content: center;
  margin-top: auto;
  padding-top: 4px;
}

.b6-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 18px;
  background: #121212;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.3);
  border-radius: 5px;
  color: rgba(255, 255, 255, 0.65);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.78rem;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}

.b6-btn:hover { background: rgba(var(--kt-accent-rgb), 0.1); border-color: rgba(var(--kt-accent-rgb), 0.5); color: #fff; }
.b6-btn-accent { border-color: rgba(var(--kt-accent-rgb), 0.5); color: var(--kt-accent); }
.b6-btn-accent:hover { background: rgba(var(--kt-accent-rgb), 0.15); color: var(--kt-accent); }

/* ── Light mode ── */
html:not(.dark) .b6-label { color: rgba(0, 0, 0, 0.60); }

html:not(.dark) .b6-pills {
  background: #f0f0f0;
  border-color: rgba(0, 0, 0, 0.20);
}

html:not(.dark) .b6-pill {
  color: rgba(0, 0, 0, 0.50);
  border-right-color: rgba(0, 0, 0, 0.12);
}

html:not(.dark) .b6-pill:hover:not(.b6-pill-active) {
  background: rgba(var(--kt-accent-rgb), 0.08);
  color: rgba(0, 0, 0, 0.75);
}

html:not(.dark) .b6-pill-active {
  background: rgba(var(--kt-accent-rgb), 0.18);
  color: var(--kt-accent);
}

html:not(.dark) .b6-textarea {
  background: #f0f0f0;
  border-color: rgba(0, 0, 0, 0.20);
  color: rgba(0, 0, 0, 0.85);
}

html:not(.dark) .b6-textarea::placeholder { color: rgba(0, 0, 0, 0.32); }
html:not(.dark) .b6-textarea:focus { border-color: rgba(var(--kt-accent-rgb), 0.55); }
html:not(.dark) .b6-textarea-output { color: var(--kt-accent); }

html:not(.dark) .b6-btn {
  background: rgba(0, 0, 0, 0.08);
  border-color: rgba(0, 0, 0, 0.22);
  color: rgba(0, 0, 0, 0.70);
}

html:not(.dark) .b6-btn:hover {
  background: rgba(0, 0, 0, 0.14);
  border-color: rgba(var(--kt-accent-rgb), 0.50);
  color: rgba(0, 0, 0, 0.90);
}

html:not(.dark) .b6-btn-accent {
  border-color: rgba(var(--kt-accent-rgb), 0.55);
  color: #083d1a;
}

html:not(.dark) .b6-btn-accent:hover {
  background: rgba(var(--kt-accent-rgb), 0.14);
  color: #052d12;
}
</style>
