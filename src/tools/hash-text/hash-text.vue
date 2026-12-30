<script setup lang="ts">
import type { lib } from 'crypto-js';
import { enc, MD5, RIPEMD160, SHA1, SHA3, SHA224, SHA256, SHA384, SHA512 } from 'crypto-js';
import KtSelect from '@/components/KtSelect.vue';
import { useQueryParam } from '@/composable/queryParams';
import { convertHexToBin } from './hash-text.service';

const algos = {
  MD5,
  SHA1,
  SHA256,
  SHA224,
  SHA512,
  SHA384,
  SHA3,
  RIPEMD160,
} as const;

type AlgoNames = keyof typeof algos;
type Encoding = keyof typeof enc | 'Bin';
const algoNames = Object.keys(algos) as AlgoNames[];
const encoding = useQueryParam<Encoding>({ defaultValue: 'Hex', name: 'encoding' });
const clearText = ref('');
const copiedAlgo = ref<AlgoNames | null>(null);

function formatWithEncoding(words: lib.WordArray, encoding: Encoding) {
  if (encoding === 'Bin') {
    return convertHexToBin(words.toString(enc.Hex));
  }
  return words.toString(enc[encoding]);
}

const hashText = (algo: AlgoNames, value: string) => formatWithEncoding(algos[algo](value), encoding.value);

async function copyHash(algo: AlgoNames) {
  const value = hashText(algo, clearText.value);
  if (!value) {
    return;
  }
  await navigator.clipboard.writeText(value);
  copiedAlgo.value = algo;
  setTimeout(() => {
    if (copiedAlgo.value === algo) {
      copiedAlgo.value = null;
    }
  }, 2000);
}

const { t } = useI18n();

const encodingOptions = computed<{ label: string, value: Encoding }[]>(() => [
  { label: t('tools.hash-text.ui.encodingBinary'), value: 'Bin' },
  { label: t('tools.hash-text.ui.encodingHex'), value: 'Hex' },
  { label: t('tools.hash-text.ui.encodingBase64'), value: 'Base64' },
  { label: t('tools.hash-text.ui.encodingBase64url'), value: 'Base64url' },
]);
</script>

<template>
  <div class="hash-tool">
    <!-- Input -->
    <c-input-text
      v-model:value="clearText"
      :placeholder="t('tools.hash-text.ui.inputPlaceholder')"
      :rows="3"
      multiline
      raw-text
      autofocus
      mb-3
    />

    <!-- Encoding selector -->
    <div class="hash-encoding-outer" mb-3>
      <span class="hash-enc-outer-label">{{ t('tools.hash-text.ui.encoding') }}</span>
      <div class="hash-enc-select">
        <KtSelect v-model:value="encoding" :options="encodingOptions" :label="t('tools.hash-text.ui.encoding')" />
      </div>
    </div>

    <!-- Output terminal -->
    <div class="hash-terminal kt-terminal">
      <div class="hash-section-header kt-terminal-bar">
        {{ t('tools.hash-text.ui.output') }}
      </div>
      <div
        v-for="algo in algoNames"
        :key="algo"
        class="hash-row"
        @click="copyHash(algo)"
      >
        <span class="hash-prompt">&gt;_</span>
        <span class="hash-label">{{ algo }}</span>
        <code class="hash-value">{{ hashText(algo, clearText) }}</code>
        <span class="hash-copy" :class="{ 'hash-copy-done': copiedAlgo === algo }">
          <span v-if="copiedAlgo === algo">✓</span>
          <icon-mdi-content-copy v-else />
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hash-tool {
  flex: 1 1 900px;
  max-width: 1600px;
  container-type: inline-size;
}

/* ── Terminal container (kt-terminal handles hover border) ── */
.hash-terminal {
  background: var(--kt-term-bg, #0a0a0a) var(--kt-grain-img, url('/grain-a12.png')) repeat !important;
  background-size: 256px 256px !important;
  border-radius: var(--kt-corner);
  overflow: hidden;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* ── Encoding selector (outside terminal) ── */
.hash-encoding-outer {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.hash-enc-outer-label {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.35);
  white-space: nowrap;
  user-select: none;
}

.hash-enc-select {
  flex: 1;
  max-width: 360px;
}

/* ── Section header (kt-terminal-bar handles bg/border/dot/hover) ── */
.hash-section-header {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.55);
  padding: 5px 12px 3px;
}

/* ── Hash rows ── */
.hash-row {
  display: grid;
  grid-template-columns: auto 90px 1fr auto;
  align-items: start;
  gap: 12px;
  padding: 8px 12px;
  border-bottom: 1px solid rgba(var(--kt-accent-rgb), 0.07);
  cursor: pointer;
  transition: background 0.1s;
  background: transparent !important;
}

.hash-row:last-child {
  border-bottom: none;
}

.hash-row:hover {
  background: rgba(var(--kt-accent-rgb), 0.05) !important;
}

.hash-prompt {
  color: rgba(var(--kt-accent-rgb), 0.5);
  font-weight: 600;
  font-size: 0.75rem;
  user-select: none;
  line-height: 1.6;
}

.hash-label {
  color: rgba(255, 255, 255, 0.45);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  line-height: 1.6;
  white-space: nowrap;
}

.hash-value {
  color: var(--kt-accent);
  font-size: 0.82rem;
  line-height: 1.6;
  word-break: break-all;
  white-space: pre-wrap;
  min-width: 0;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.hash-copy {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  font-size: 0.75rem;
  color: rgba(var(--kt-accent-rgb), 0.4);
  transition: color 0.12s;
  flex-shrink: 0;
  align-self: start;
  padding-top: 3px;
}

.hash-row:hover .hash-copy {
  color: rgba(var(--kt-accent-rgb), 0.8);
}

.hash-copy-done {
  color: var(--kt-accent) !important;
}

/* ── Mobile ── */
@container (max-width: 600px) {
  .hash-row {
    grid-template-columns: auto 1fr auto;
    gap: 8px;
    padding: 8px 10px;
  }

  .hash-prompt {
    display: none;
  }

  .hash-label {
    font-size: 0.72rem;
  }

  .hash-value {
    font-size: 0.76rem;
  }
}
</style>
