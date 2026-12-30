<script setup lang="ts" generic="T extends unknown">
import type { CLabelProps } from '../c-label/c-label.types';
import type { CSelectOption } from './c-select.types';
import KtSelect from '@/components/KtSelect.vue';

const props = withDefaults(
  defineProps<{
    options?: CSelectOption<T>[] | string[]
    value?: T
    placeholder?: string
    searchable?: boolean
  } & CLabelProps>(),
  {
    options: () => [],
    value: undefined,
    placeholder: undefined,
    searchable: false,
  },
);

const emits = defineEmits<{ (e: 'update:value', value: T): void }>();

const items = computed(() => props.options.map(option => (typeof option === 'string' ? { label: option, value: option as T } : option)));
</script>

<template>
  <c-label v-bind="props">
    <KtSelect :value="value" :options="items" :placeholder="placeholder" :label="label" :searchable="searchable" @update:value="picked => emits('update:value', picked)" />
  </c-label>
</template>
