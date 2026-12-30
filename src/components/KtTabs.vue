<script setup lang="ts" generic="V extends string">
// The apps' tabs cut from paper, and the panel they belong to (.kt-tabs in kt-cut-paper.css).
import { ref, useId } from 'vue';

const props = defineProps<{ tabs: { value: V, label: string }[], value: V }>();
const emit = defineEmits<{ (e: 'update:value', value: V): void }>();

const id = useId();
const row = ref<HTMLElement>();

function onKey(e: KeyboardEvent) {
  const forward = document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  const back = document.documentElement.dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
  const last = props.tabs.length - 1;
  const now = props.tabs.findIndex(tab => tab.value === props.value);
  const to = { [forward]: now === last ? 0 : now + 1, [back]: now ? now - 1 : last, Home: 0, End: last }[e.key];
  if (to === undefined) {
    return;
  }
  e.preventDefault();
  emit('update:value', props.tabs[to].value);
  (row.value?.children[to] as HTMLElement).focus();
}
</script>

<template>
  <div class="kt-tabbed">
    <div ref="row" class="kt-tabs" role="tablist" @keydown="onKey">
      <button
        v-for="tab in tabs"
        :id="`${id}-${tab.value}`"
        :key="tab.value"
        type="button"
        class="kt-tab"
        role="tab"
        :aria-selected="tab.value === value"
        :aria-controls="id"
        :tabindex="tab.value === value ? 0 : -1"
        @click="emit('update:value', tab.value)"
      >
        <span class="kt-tab-name">{{ tab.label }}</span>
        <slot name="tab" :value="tab.value" />
      </button>
    </div>
    <div :id="id" class="kt-terminal kt-tab-page kt-no-lift" role="tabpanel" :aria-labelledby="`${id}-${value}`">
      <slot />
    </div>
  </div>
</template>
