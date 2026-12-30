<script setup lang="ts">
import { AES, enc, Rabbit, RC4, TripleDES } from 'crypto-js';
import KtSelect from '@/components/KtSelect.vue';
import { computedCatch } from '@/composable/computed/catchedComputed';

const { t } = useI18n();

const algos = { AES, TripleDES, Rabbit, RC4 };
const algoOptions = (Object.keys(algos) as (keyof typeof algos)[]).map(name => ({ label: name, value: name }));

const cypherInput = ref('Lorem ipsum dolor sit amet');
const cypherAlgo = ref<keyof typeof algos>('AES');
const cypherSecret = ref('my secret key');
const cypherOutput = computed(() =>
  algos[cypherAlgo.value].encrypt(cypherInput.value, cypherSecret.value).toString(),
);

const decryptInput = ref('U2FsdGVkX1/EC3+6P5dbbkZ3e1kQ5o2yzuU0NHTjmrKnLBEwreV489Kr0DIB+uBs');
const decryptAlgo = ref<keyof typeof algos>('AES');
const decryptSecret = ref('my secret key');
const [decryptOutput, decryptError] = computedCatch(
  () => algos[decryptAlgo.value].decrypt(decryptInput.value, decryptSecret.value).toString(enc.Utf8),
  { defaultValue: '', defaultErrorMessage: t('tools.encryption.ui.decryptError') },
);
</script>

<template>
  <div class="en-wrap" style="flex: 1 1 900px; max-width: 1400px;">
    <!-- Encrypt panel -->
    <div class="en-panel kt-terminal">
      <div class="kt-terminal-bar">
        <span class="kt-terminal-bar-title">{{ t('tools.encryption.ui.encryptTitle') }}</span>
      </div>
      <div class="en-body">
        <div class="en-row">
          <div class="en-field en-field-grow">
            <span class="en-label">{{ t('tools.encryption.ui.yourText') }}</span>
            <textarea
              v-model="cypherInput"
              class="en-textarea kt-field"
              rows="5"
              :placeholder="t('tools.encryption.ui.encryptPlaceholder')"
              spellcheck="false"
            />
          </div>
          <div class="en-field-col">
            <div class="en-field">
              <span class="en-label">{{ t('tools.encryption.ui.yourSecretKey') }}</span>
              <input
                v-model="cypherSecret"
                class="en-input kt-field"
                type="text"
                :placeholder="t('tools.encryption.ui.secretKeyPlaceholder')"
                spellcheck="false"
              >
            </div>
            <div class="en-field">
              <span class="en-label">{{ t('tools.encryption.ui.algorithm') }}</span>
              <KtSelect v-model:value="cypherAlgo" :options="algoOptions" :label="t('tools.encryption.ui.algorithm')" />
            </div>
          </div>
        </div>
        <div class="en-field">
          <span class="en-label">{{ t('tools.encryption.ui.encryptedOutput') }}</span>
          <textarea class="en-textarea en-textarea-output kt-field" :value="cypherOutput" rows="3" readonly spellcheck="false" />
        </div>
      </div>
    </div>

    <!-- Decrypt panel -->
    <div class="en-panel kt-terminal">
      <div class="kt-terminal-bar">
        <span class="kt-terminal-bar-title">{{ t('tools.encryption.ui.decryptTitle') }}</span>
      </div>
      <div class="en-body">
        <div class="en-row">
          <div class="en-field en-field-grow">
            <span class="en-label">{{ t('tools.encryption.ui.yourEncryptedText') }}</span>
            <textarea
              v-model="decryptInput"
              class="en-textarea kt-field"
              rows="5"
              :placeholder="t('tools.encryption.ui.decryptPlaceholder')"
              spellcheck="false"
            />
          </div>
          <div class="en-field-col">
            <div class="en-field">
              <span class="en-label">{{ t('tools.encryption.ui.yourSecretKey') }}</span>
              <input
                v-model="decryptSecret"
                class="en-input kt-field"
                type="text"
                :placeholder="t('tools.encryption.ui.secretKeyPlaceholder')"
                spellcheck="false"
              >
            </div>
            <div class="en-field">
              <span class="en-label">{{ t('tools.encryption.ui.algorithm') }}</span>
              <KtSelect v-model:value="decryptAlgo" :options="algoOptions" :label="t('tools.encryption.ui.algorithm')" />
            </div>
          </div>
        </div>
        <ErrorText v-if="decryptError" class="en-error">
          {{ decryptError }}
        </ErrorText>
        <div v-else class="en-field">
          <span class="en-label">{{ t('tools.encryption.ui.decryptedOutput') }}</span>
          <textarea class="en-textarea en-textarea-output kt-field" :value="decryptOutput" rows="3" readonly spellcheck="false" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Outer wrapper: 2-col grid at wide viewports */
.en-wrap {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  align-items: start;
  width: 100%;
}

@media (max-width: 765px) {
  .en-wrap {
    grid-template-columns: 1fr;
  }
}

/* Panel */
.en-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.en-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  flex: 1;
}

/* Row */
.en-row {
  display: flex;
  gap: 14px;
}

.en-field-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}

/* Fields */
.en-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.en-field-grow {
  flex: 1.2;
}

/* Label */
.en-label {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* Textarea */
.en-textarea {
  padding: 8px 10px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.75);
  resize: vertical;
  width: 100%;
  box-sizing: border-box;
  line-height: 1.5;
}

.en-textarea::placeholder { color: rgba(255, 255, 255, 0.45); }

.en-textarea-output {
  color: var(--kt-accent);
  cursor: default;
  resize: none;
}

/* Input */
.en-input {
  height: 32px;
  padding: 0 10px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.75);
  width: 100%;
  box-sizing: border-box;
}

.en-input::placeholder { color: rgba(255, 255, 255, 0.45); }

/* Error */
.en-error {
  padding: 10px 12px;
  background: rgba(200, 50, 50, 0.1);
  border: 1px solid rgba(200, 50, 50, 0.3);
  border-radius: var(--kt-corner);
  font-size: 0.8rem;
}
</style>
