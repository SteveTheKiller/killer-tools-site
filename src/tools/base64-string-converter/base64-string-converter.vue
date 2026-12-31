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
          <KtSwitch
            v-model:value="encodeUrlSafe"
            :options="[{ value: false, label: t('tools.base64-string-converter.ui.standard') }, { value: true, label: t('tools.base64-string-converter.ui.urlSafe') }]"
            :aria-label="t('tools.base64-string-converter.ui.encodingLabel')"
          />
        </div>

        <div class="b6-field">
          <span class="b6-label">{{ t('tools.base64-string-converter.ui.stringToEncodeLabel') }}</span>
          <textarea
            v-model="textInput"
            class="b6-textarea kt-field"
            :placeholder="t('tools.base64-string-converter.ui.stringInputPlaceholder')"
            rows="5"
            spellcheck="false"
          />
        </div>

        <div class="b6-field">
          <span class="b6-label">{{ t('tools.base64-string-converter.ui.base64OutputLabel') }}</span>
          <textarea
            class="b6-textarea b6-textarea-output kt-field"
            :value="base64Output"
            :placeholder="t('tools.base64-string-converter.ui.base64OutputPlaceholder')"
            rows="5"
            readonly
            spellcheck="false"
          />
        </div>

        <div class="b6-actions">
          <button class="b6-btn kt-cut kt-cut-main" @click="copyTextBase64()">
            <kt-icon v-if="copiedEncode" name="check" />
            <kt-icon v-else name="copy" />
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
          <KtSwitch
            v-model:value="decodeUrlSafe"
            :options="[{ value: false, label: t('tools.base64-string-converter.ui.standard') }, { value: true, label: t('tools.base64-string-converter.ui.urlSafe') }]"
            :aria-label="t('tools.base64-string-converter.ui.encodingLabel')"
          />
        </div>

        <div class="b6-field">
          <span class="b6-label">{{ t('tools.base64-string-converter.ui.base64ToDecodeLabel') }}</span>
          <textarea
            v-model="base64Input"
            class="b6-textarea kt-field"
            :aria-invalid="!b64IsValid"
            :placeholder="t('tools.base64-string-converter.ui.base64InputPlaceholder')"
            rows="5"
            spellcheck="false"
          />
          <ErrorText v-if="!b64IsValid">
            {{ t('tools.base64-string-converter.ui.invalidBase64') }}
          </ErrorText>
        </div>

        <div class="b6-field">
          <span class="b6-label">{{ t('tools.base64-string-converter.ui.decodedStringLabel') }}</span>
          <textarea
            class="b6-textarea b6-textarea-output kt-field"
            :value="textOutput"
            :placeholder="t('tools.base64-string-converter.ui.decodedOutputPlaceholder')"
            rows="5"
            readonly
            spellcheck="false"
          />
        </div>

        <div class="b6-actions">
          <button class="b6-btn kt-cut kt-cut-main" @click="copyText()">
            <kt-icon v-if="copiedDecode" name="check" />
            <kt-icon v-else name="copy" />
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

.b6-textarea {
  padding: 8px 10px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.75);
  resize: vertical;
  width: 100%;
  box-sizing: border-box;
  line-height: 1.5;
}

.b6-textarea::placeholder { color: rgba(255, 255, 255, 0.45); }
.b6-textarea-output { color: var(--kt-accent); cursor: default; resize: none; }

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
  padding: 8px 19px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.78rem;
}

/* ── Light mode ── */
html:not(.dark) .b6-label { color: rgba(0, 0, 0, 0.60); }

html:not(.dark) .b6-textarea {
  color: rgba(0, 0, 0, 0.85);
}

html:not(.dark) .b6-textarea::placeholder { color: rgba(0, 0, 0, 0.32); }
html:not(.dark) .b6-textarea-output { color: var(--kt-accent); }
</style>
