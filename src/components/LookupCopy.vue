<script setup lang="ts">
// A long value in a lookup card, such as a registry key, that a click copies. The words can differ from what is copied.
const props = defineProps<{ value: string, tip: string }>();

const { t } = useI18n();
const copied = ref(false);
let timer = 0;

function copy() {
  navigator.clipboard.writeText(props.value);
  copied.value = true;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    copied.value = false;
  }, 1500);
}
</script>

<template>
  <button type="button" class="lookup-copy kt-cut-tag" :title="copied ? t('components.inputCopyable.copied') : tip" @click="copy">
    <template v-if="copied">
      <kt-icon name="check" /> {{ t('components.inputCopyable.copied') }}
    </template>
    <slot v-else>
      {{ value }}
    </slot>
  </button>
</template>

<style scoped>
.lookup-copy {
  align-self: flex-start;
  max-width: 100%;
  padding: 5px 10px;
  background: rgba(0, 0, 0, 0.4);
  border: 0;
  color: inherit;
  font: inherit;
  font-size: 0.8rem;
  text-align: start;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.lookup-copy:hover { background: rgba(255, 255, 255, 0.16); }
.lookup-copy:focus-visible { outline: 2PX solid var(--kt-accent); outline-offset: -2PX; }
html:not(.dark) .lookup-copy { background: rgba(0, 0, 0, 0.1); }
html:not(.dark) .lookup-copy:hover { background: rgba(0, 0, 0, 0.2); }
</style>
