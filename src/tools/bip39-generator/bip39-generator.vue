<script setup lang="ts">
import {
  chineseSimplifiedWordList,
  chineseTraditionalWordList,
  czechWordList,
  englishWordList,
  frenchWordList,
  generateEntropy,
  italianWordList,
  japaneseWordList,
  koreanWordList,
  portugueseWordList,
  spanishWordList,
} from '@it-tools/bip39';

import KtSelect from '@/components/KtSelect.vue';
import { useCopy } from '@/composable/copy';
import { useValidation } from '@/composable/validation';
import { isNotThrowing } from '@/utils/boolean';
import { withDefaultOnError } from '@/utils/defaults';
import { entropyToMnemonic, isEntropyLength, mnemonicToEntropy } from './bip39-generator.service';

const { t } = useI18n();

const languages = {
  'English': englishWordList,
  'Chinese simplified': chineseSimplifiedWordList,
  'Chinese traditional': chineseTraditionalWordList,
  'Czech': czechWordList,
  'French': frenchWordList,
  'Italian': italianWordList,
  'Japanese': japaneseWordList,
  'Korean': koreanWordList,
  'Portuguese': portugueseWordList,
  'Spanish': spanishWordList,
};

const languageLabelKeys: Record<keyof typeof languages, string> = {
  'English': 'languageEnglish',
  'Chinese simplified': 'languageChineseSimplified',
  'Chinese traditional': 'languageChineseTraditional',
  'Czech': 'languageCzech',
  'French': 'languageFrench',
  'Italian': 'languageItalian',
  'Japanese': 'languageJapanese',
  'Korean': 'languageKorean',
  'Portuguese': 'languagePortuguese',
  'Spanish': 'languageSpanish',
};
function languageLabel(lang: keyof typeof languages) {
  return t(`tools.bip39-generator.ui.${languageLabelKeys[lang]}`);
}

const entropy = ref(generateEntropy());
const passphraseInput = ref('');

const language = ref<keyof typeof languages>('English');
const passphrase = computed({
  get() {
    return withDefaultOnError(() => entropyToMnemonic(entropy.value, languages[language.value]), passphraseInput.value);
  },
  set(value: string) {
    passphraseInput.value = value;
    entropy.value = withDefaultOnError(() => mnemonicToEntropy(value, languages[language.value]), '');
  },
});

const entropyValidation = useValidation({
  source: entropy,
  rules: [
    {
      validator: (value: string) => value === '' || isEntropyLength(value.length),
      message: t('tools.bip39-generator.ui.entropyLengthError'),
    },
    {
      validator: (value: string) => /^[a-f0-9]*$/i.test(value),
      message: t('tools.bip39-generator.ui.entropyHexError'),
    },
  ],
});

const mnemonicValidation = useValidation({
  source: passphrase,
  rules: [
    {
      validator: (value: string) => isNotThrowing(() => mnemonicToEntropy(value, languages[language.value])),
      message: t('tools.bip39-generator.ui.invalidMnemonic'),
    },
  ],
});

function refreshEntropy() {
  entropy.value = generateEntropy();
}

const languageOptions = computed(() => (Object.keys(languages) as (keyof typeof languages)[]).map(lang => ({ label: languageLabel(lang), value: lang })));

const { copy: copyEntropy } = useCopy({ source: entropy, text: t('tools.bip39-generator.ui.entropyCopied') });
const { copy: copyPassphrase } = useCopy({ source: passphrase, text: t('tools.bip39-generator.ui.passphraseCopied') });
</script>

<template>
  <div class="bip-wrap">
    <div class="bip-panel">
      <div class="bip-body">
        <!-- Language -->
        <div class="bip-lang-row">
          <span class="bip-label">{{ t('tools.bip39-generator.ui.languageLabel') }}</span>
          <div class="bip-dropdown">
            <KtSelect v-model:value="language" :options="languageOptions" :label="t('tools.bip39-generator.ui.languageLabel')" />
          </div>
        </div>

        <!-- Entropy -->
        <div class="bip-field bip-field-col">
          <span class="bip-sublabel">{{ t('tools.bip39-generator.ui.entropyHeading') }}</span>
          <div class="bip-input-row kt-field" :aria-invalid="entropyValidation.status === 'error'">
            <input
              v-model="entropy"
              class="bip-input bip-mono"
              :placeholder="t('tools.bip39-generator.ui.entropyPlaceholder')"
              spellcheck="false"
            >
            <button class="bip-icon-btn kt-cut kt-cut-bare kt-cut-inside" :title="t('tools.bip39-generator.ui.regenerate')" :aria-label="t('tools.bip39-generator.ui.regenerate')" @click="refreshEntropy()">
              <icon-mdi-refresh />
            </button>
            <button class="bip-icon-btn kt-cut kt-cut-bare kt-cut-inside" :title="t('tools.bip39-generator.ui.copyEntropy')" :aria-label="t('tools.bip39-generator.ui.copyEntropy')" @click="copyEntropy()">
              <icon-mdi-content-copy />
            </button>
          </div>
          <ErrorText v-if="entropyValidation.message">
            {{ entropyValidation.message }}
          </ErrorText>
        </div>

        <!-- Passphrase -->
        <div class="bip-field bip-field-col">
          <span class="bip-sublabel">{{ t('tools.bip39-generator.ui.passphraseHeading') }}</span>
          <div class="bip-input-row bip-input-row-ta kt-field" :aria-invalid="mnemonicValidation.status === 'error'">
            <textarea
              :value="passphrase"
              class="bip-input bip-mono bip-passphrase"
              :placeholder="t('tools.bip39-generator.ui.passphrasePlaceholder')"
              spellcheck="false"
              rows="3"
              @input="passphrase = ($event.target as HTMLTextAreaElement).value"
            />
            <button class="bip-icon-btn bip-icon-btn-ta kt-cut kt-cut-bare kt-cut-inside" :title="t('tools.bip39-generator.ui.copyPassphrase')" :aria-label="t('tools.bip39-generator.ui.copyPassphrase')" @click="copyPassphrase()">
              <icon-mdi-content-copy />
            </button>
          </div>
          <ErrorText v-if="mnemonicValidation.message">
            {{ mnemonicValidation.message }}
          </ErrorText>
        </div>

        <!-- Word chips -->
        <div v-if="passphrase && !mnemonicValidation.message" class="bip-word-grid bip-word-grid-3col">
          <span
            v-for="(word, i) in passphrase.trim().split(/\s+/)"
            :key="i"
            class="bip-word-chip kt-cut-tag"
          >
            <span class="bip-word-idx">{{ i + 1 }}</span>
            {{ word }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bip-wrap {
  flex: 1 1 540px;
  max-width: 900px;
}

/* ── Panel ── */
.bip-panel {
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.25);
  border-radius: var(--kt-corner);
  overflow: hidden;
}

.bip-panel-header {
  padding: 5px 14px 3px;
  background: rgba(255, 255, 255, 0.02);
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.bip-panel-title {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.3);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.bip-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* ── Language row (inline, auto-width select) ── */
.bip-lang-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* ── Fields ── */
.bip-field {
  display: grid;
  grid-template-columns: 90px 1fr;
  align-items: center;
  gap: 10px;
}

.bip-field-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;
}

.bip-label {
  font-size: 0.72rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  color: rgba(255, 255, 255, 0.4);
  white-space: nowrap;
}

.bip-sublabel {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Language dropdown ── */
.bip-dropdown {
  display: inline-block;
  min-width: 180px;
}

/* ── Input row (input + icon buttons) ── */
.bip-input-row {
  display: flex;
  align-items: center;
  width: 100%;
  box-sizing: border-box;
}

.bip-input-row-ta {
  align-items: flex-start;
}

.bip-input {
  flex: 1 1 0;
  min-width: 0;
  padding: 7px 10px;
  font-size: 0.8rem;
  color: #fff;
  resize: none;
  line-height: 1.5;
}

.bip-mono {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.bip-passphrase {
  color: var(--kt-accent);
}

.bip-input::placeholder {
  color: rgba(255, 255, 255, 0.45);
}

.bip-icon-btn-ta {
  margin-top: 4px;
}

.bip-icon-btn {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
}

/* ── Word chips ── */
.bip-word-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 4px;
}

.bip-word-grid-3col {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.bip-word-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(var(--kt-accent-rgb), 0.16);
  padding: 4px 9px 4px 5px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.78rem;
  color: var(--kt-accent);
}

.bip-word-idx {
  font-size: 0.6rem;
  color: rgba(var(--kt-accent-rgb), 0.45);
  min-width: 14px;
  text-align: right;
}

/* ── Light mode ── */
html:not(.dark) .bip-passphrase       { color: var(--kt-accent); }
html:not(.dark) .bip-input            { color: rgba(0, 0, 0, 0.80); }
html:not(.dark) .bip-input::placeholder { color: rgba(0, 0, 0, 0.30); }

html:not(.dark) .bip-word-chip {
  background: rgba(var(--kt-accent-rgb), 0.10);
  color: var(--kt-accent);
}
html:not(.dark) .bip-word-idx         { color: rgba(var(--kt-accent-rgb), 0.50); }
</style>
