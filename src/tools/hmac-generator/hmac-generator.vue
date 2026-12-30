<script setup lang="ts">
import type { lib } from 'crypto-js';
import {
  enc,
  HmacMD5,
  HmacRIPEMD160,
  HmacSHA1,
  HmacSHA3,
  HmacSHA224,
  HmacSHA256,
  HmacSHA384,
  HmacSHA512,
} from 'crypto-js';
import KtSelect from '@/components/KtSelect.vue';
import { useCopy } from '@/composable/copy';
import { convertHexToBin } from '../hash-text/hash-text.service';

const algos = {
  MD5: HmacMD5,
  RIPEMD160: HmacRIPEMD160,
  SHA1: HmacSHA1,
  SHA3: HmacSHA3,
  SHA224: HmacSHA224,
  SHA256: HmacSHA256,
  SHA384: HmacSHA384,
  SHA512: HmacSHA512,
} as const;

type Encoding = keyof typeof enc | 'Bin';

const { t } = useI18n();

const algoOptions = (Object.keys(algos) as (keyof typeof algos)[]).map(name => ({ label: name, value: name }));

const encodingOptions = computed<{ label: string, value: Encoding }[]>(() => [
  { label: t('tools.hmac-generator.ui.encodingBinary'), value: 'Bin' },
  { label: t('tools.hmac-generator.ui.encodingHex'), value: 'Hex' },
  { label: 'Base64', value: 'Base64' },
  { label: 'Base64url', value: 'Base64url' },
]);

function formatWithEncoding(words: lib.WordArray, encoding: Encoding) {
  if (encoding === 'Bin') {
    return convertHexToBin(words.toString(enc.Hex));
  }
  return words.toString(enc[encoding]);
}

const plainText = ref('');
const secret = ref('');
const hashFunction = ref<keyof typeof algos>('SHA256');
const encoding = ref<Encoding>('Hex');
const hmac = computed(() =>
  formatWithEncoding(algos[hashFunction.value](plainText.value, secret.value), encoding.value),
);
const { copy } = useCopy({ source: hmac, text: t('tools.hmac-generator.ui.copied') });
</script>

<template>
  <div class="hm-wrap">
    <div class="hm-panel">
      <!-- Plain text -->
      <div class="hm-field-col">
        <span class="hm-sublabel">{{ t('tools.hmac-generator.ui.plainText') }}</span>
        <textarea
          v-model="plainText"
          class="hm-textarea kt-field"
          :placeholder="t('tools.hmac-generator.ui.plainTextPlaceholder')"
          rows="4"
          spellcheck="false"
          autofocus
        />
      </div>

      <!-- Secret key -->
      <div class="hm-field-col">
        <span class="hm-sublabel">{{ t('tools.hmac-generator.ui.secretKey') }}</span>
        <div class="hm-input-row kt-field">
          <input
            v-model="secret"
            class="hm-input"
            :placeholder="t('tools.hmac-generator.ui.secretKeyPlaceholder')"
            type="text"
            spellcheck="false"
          >
          <button v-if="secret" class="hm-icon-btn kt-cut kt-cut-bare kt-cut-inside" :title="t('tools.hmac-generator.ui.clear')" :aria-label="t('tools.hmac-generator.ui.clear')" @click="secret = ''">
            <icon-mdi-close />
          </button>
        </div>
      </div>

      <!-- Dropdowns row -->
      <div class="hm-selects-row">
        <!-- Hashing function -->
        <div class="hm-field-col hm-field-col-half">
          <span class="hm-sublabel">{{ t('tools.hmac-generator.ui.hashingFunction') }}</span>
          <KtSelect v-model:value="hashFunction" :options="algoOptions" :label="t('tools.hmac-generator.ui.hashingFunction')" />
        </div>

        <!-- Output encoding -->
        <div class="hm-field-col hm-field-col-half">
          <span class="hm-sublabel">{{ t('tools.hmac-generator.ui.outputEncoding') }}</span>
          <KtSelect v-model:value="encoding" :options="encodingOptions" :label="t('tools.hmac-generator.ui.outputEncoding')" />
        </div>
      </div>

      <!-- HMAC output -->
      <div class="hm-field-col">
        <span class="hm-sublabel">{{ t('tools.hmac-generator.ui.hmacOutput') }}</span>
        <div class="hm-output kt-out">
          <span class="hm-output-text">{{ hmac }}</span>
        </div>
      </div>

      <!-- Actions -->
      <div class="hm-actions">
        <button type="button" class="hm-btn kt-cut kt-cut-main" @click="copy()">
          <icon-mdi-content-copy />
          {{ t('tools.hmac-generator.ui.copyHmac') }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hm-wrap {
  flex: 1 1 540px;
  max-width: 860px;
}

/* ── Panel ── */
.hm-panel {
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.25);
  border-radius: var(--kt-corner);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* ── Field layouts ── */
.hm-field-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 100%;
}

.hm-selects-row {
  display: flex;
  gap: 12px;
}

.hm-field-col-half {
  flex: 1 1 0;
  min-width: 0;
}

/* Small phones: one list under the other, because long names don't fit side by side. */
@media (max-width: 360px) {
  .hm-selects-row { flex-direction: column; }
}

.hm-sublabel {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Textarea ── */
.hm-textarea {
  width: 100%;
  padding: 8px 10px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.85);
  resize: vertical;
  line-height: 1.6;
  box-sizing: border-box;
}

/* ── Input row ── */
.hm-input-row {
  display: flex;
  align-items: center;
  width: 100%;
}

.hm-input {
  flex: 1 1 0;
  min-width: 0;
  padding: 7px 10px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.85);
}

.hm-textarea::placeholder,
.hm-input::placeholder {
  color: rgba(255, 255, 255, 0.45);
}

.hm-icon-btn {
  flex-shrink: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
}

/* ── Output ── */
.hm-output {
  padding: 10px 12px;
  min-height: 42px;
  display: flex;
  align-items: center;
}

.hm-output-text {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.78rem;
  color: var(--kt-accent);
  word-break: break-all;
  line-height: 1.6;
}

/* ── Actions ── */
.hm-actions {
  display: flex;
  gap: 8px;
}

.hm-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 15px;
  font-size: 0.78rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}
</style>
