<script setup lang="ts">
import { useCopy } from '@/composable/copy';
import {
  arabicToRoman,
  isValidRomanNumber,
  MAX_ARABIC_TO_ROMAN,
  MIN_ARABIC_TO_ROMAN,
  romanToArabic,
} from './roman-numeral-converter.service';

const arabic = ref('42');
const roman = ref('XLII');
let updating = false;

const arabicValid = computed(() => {
  const n = Number.parseInt(arabic.value);
  return !Number.isNaN(n) && n >= MIN_ARABIC_TO_ROMAN && n <= MAX_ARABIC_TO_ROMAN;
});
const romanValid = computed(() => isValidRomanNumber(roman.value));

watch(arabic, (val) => {
  if (updating) {
    return;
  }
  const n = Number.parseInt(val);
  if (!Number.isNaN(n) && n >= MIN_ARABIC_TO_ROMAN && n <= MAX_ARABIC_TO_ROMAN) {
    updating = true;
    roman.value = arabicToRoman(n);
    nextTick(() => {
      updating = false;
    });
  }
});

watch(roman, (val) => {
  if (updating) {
    return;
  }
  if (isValidRomanNumber(val)) {
    updating = true;
    arabic.value = String(romanToArabic(val));
    nextTick(() => {
      updating = false;
    });
  }
});

const { t } = useI18n();

const { copy: copyRoman, isJustCopied: copiedRoman } = useCopy({ source: roman, text: t('tools.roman-numeral-converter.ui.romanCopiedToast') });
const { copy: copyArabic, isJustCopied: copiedArabic } = useCopy({ source: arabic, text: t('tools.roman-numeral-converter.ui.arabicCopiedToast') });
</script>

<template>
  <div class="rn-wrap">
    <div class="rn-panel kt-terminal">
      <div class="rn-panel-bar kt-terminal-bar">
        <span class="kt-terminal-bar-title">{{ t('tools.roman-numeral-converter.ui.converterTitle') }}</span>
      </div>
      <div class="rn-body">
        <!-- Arabic side -->
        <div class="rn-side">
          <span class="rn-sublabel">{{ t('tools.roman-numeral-converter.ui.arabicSideLabel') }}</span>
          <div class="rn-input-wrap" :class="{ 'rn-input-error': arabic && !arabicValid }">
            <input
              v-model="arabic"
              class="rn-input"
              type="number"
              :min="MIN_ARABIC_TO_ROMAN"
              :max="MAX_ARABIC_TO_ROMAN"
              placeholder="1 to 3999"
              autofocus
              spellcheck="false"
            >
          </div>
          <span v-if="arabic && !arabicValid" class="rn-error-msg">
            {{ t('tools.roman-numeral-converter.ui.arabicRangeError', { min: MIN_ARABIC_TO_ROMAN, max: MAX_ARABIC_TO_ROMAN.toLocaleString() }) }}
          </span>
          <button class="rn-copy-btn" :disabled="!arabicValid" @click="copyArabic()">
            <span v-if="copiedArabic">✓ {{ t('tools.roman-numeral-converter.ui.copied') }}</span>
            <template v-else>
              <icon-mdi-content-copy />
              {{ t('tools.roman-numeral-converter.ui.copy') }}
            </template>
          </button>
        </div>

        <!-- Divider -->
        <div class="rn-divider">
          <span class="rn-arrows">⟷</span>
        </div>

        <!-- Roman side -->
        <div class="rn-side">
          <span class="rn-sublabel">{{ t('tools.roman-numeral-converter.ui.romanSideLabel') }}</span>
          <div class="rn-input-wrap" :class="{ 'rn-input-error': roman && !romanValid }">
            <input
              v-model="roman"
              class="rn-input rn-input-roman"
              placeholder="XIV"
              spellcheck="false"
            >
          </div>
          <span v-if="roman && !romanValid" class="rn-error-msg">
            {{ t('tools.roman-numeral-converter.ui.invalidRoman') }}
          </span>
          <button class="rn-copy-btn" :disabled="!romanValid" @click="copyRoman()">
            <span v-if="copiedRoman">✓ {{ t('tools.roman-numeral-converter.ui.copied') }}</span>
            <template v-else>
              <icon-mdi-content-copy />
              {{ t('tools.roman-numeral-converter.ui.copy') }}
            </template>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rn-wrap {
  flex: 1 1 480px;
  max-width: 800px;
}

.rn-panel {
  display: flex;
  flex-direction: column;
}

.rn-panel-bar {
  /* padding inherits from .kt-terminal-bar global (6px 10px) */
}

.rn-body {
  display: flex;
  align-items: flex-start;
  gap: 24px;
  padding: 20px 24px;
}

/* ── Side ── */
.rn-side {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rn-sublabel {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Input ── */
.rn-input-wrap {
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 5px;
  overflow: hidden;
  transition: border-color 0.15s;
}

.rn-input-wrap:focus-within {
  border-color: rgba(var(--kt-accent-rgb), 0.55);
}

.rn-input-error {
  border-color: rgba(224, 85, 85, 0.45) !important;
}

.rn-input {
  width: 100%;
  background: #121212;
  border: none;
  outline: none;
  padding: 10px 12px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 1.4rem;
  font-weight: 600;
  color: var(--kt-accent);
  box-sizing: border-box;
  -moz-appearance: textfield;
  appearance: textfield;
}

.rn-input::-webkit-inner-spin-button,
.rn-input::-webkit-outer-spin-button {
  -webkit-appearance: none;
}

.rn-input::placeholder {
  color: rgba(255, 255, 255, 0.15);
  font-weight: 400;
  font-size: 1rem;
}

/* ── Divider ── */
.rn-divider {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-top: 28px;
  flex-shrink: 0;
}

.rn-arrows {
  font-size: 1.2rem;
  color: rgba(var(--kt-accent-rgb), 0.35);
  user-select: none;
}

/* ── Error ── */
.rn-error-msg {
  font-size: 0.67rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  color: #e05555;
}

/* ── Copy button ── */
.rn-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  align-self: flex-start;
  padding: 5px 12px;
  border-radius: 5px;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.35);
  background: rgba(var(--kt-accent-rgb), 0.08);
  color: rgba(var(--kt-accent-rgb), 0.8);
  font-size: 0.75rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  cursor: pointer;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}

.rn-copy-btn:hover:not(:disabled) {
  background: rgba(var(--kt-accent-rgb), 0.18);
  border-color: var(--kt-accent);
  color: var(--kt-accent);
}

.rn-copy-btn:disabled {
  opacity: 0.3;
  cursor: default;
}

/* ── Light mode ── */
html:not(.dark) .rn-sublabel { color: rgba(0, 0, 0, 0.55); }

html:not(.dark) .rn-arrows { color: rgba(var(--kt-accent-rgb), 0.45); }

/* .rn-input-wrap matches systemic [class*="-input"] → keep bg transparent (input inside gets f0f0f0) */
html:not(.dark) .rn-input-wrap { background: transparent !important; border-color: rgba(var(--kt-accent-rgb), 0.25); }
html:not(.dark) .rn-input-wrap:focus-within { border-color: rgba(var(--kt-accent-rgb), 0.55); }

html:not(.dark) .rn-input {
  background: #f0f0f0;
  color: var(--kt-accent);
}

html:not(.dark) .rn-input::placeholder { color: rgba(0, 0, 0, 0.25); }

html:not(.dark) .rn-copy-btn {
  background: rgba(var(--kt-accent-rgb), 0.08);
  border-color: rgba(var(--kt-accent-rgb), 0.30);
  color: var(--kt-accent);
}

html:not(.dark) .rn-copy-btn:hover:not(:disabled) {
  background: rgba(var(--kt-accent-rgb), 0.15);
}
</style>
