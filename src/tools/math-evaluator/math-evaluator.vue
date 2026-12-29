<script setup lang="ts">
import { evaluate, format } from 'mathjs';

import { withDefaultOnError } from '@/utils/defaults';

const { t } = useI18n();

const expression = ref('');

// 15 digits, so that 0.1 + 0.2 shows 0.3 and not the rounding of the last digits.
const result = computed(() => withDefaultOnError(() => {
  const value = evaluate(expression.value);
  if (value === undefined) {
    return '';
  }
  return Number.isSafeInteger(value) ? String(value) : format(value, { precision: 15, lowerExp: -7, upperExp: 21 });
}, ''));
</script>

<template>
  <div>
    <c-input-text
      v-model:value="expression"
      rows="1"
      multiline
      :placeholder="t('tools.math-evaluator.ui.placeholder')"
      raw-text
      monospace
      autofocus
      autosize
    />

    <c-card v-if="result !== ''" :title="t('tools.math-evaluator.ui.result')" mt-5>
      {{ result }}
    </c-card>
  </div>
</template>
