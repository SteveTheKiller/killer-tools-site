<script setup lang="ts">
import { sentences } from '@/utils/sentences';

// A text with each sentence on its own line: a list where every line is a fact of its own, or plain lines inside a paragraph.
// "code" is a word in the text that is shown as code.
const props = defineProps<{ text: string, list?: boolean, code?: string }>();
const { locale } = useI18n();
const lines = computed(() => sentences(props.text, locale.value).map((line) => {
  const at = props.code ? line.indexOf(props.code) : -1;
  return at < 0 ? { before: line } : { before: line.slice(0, at), code: props.code, after: line.slice(at + props.code!.length) };
}));
</script>

<template>
  <component :is="list ? 'ul' : 'span'" :class="list ? 'text-list' : 'text-lines'">
    <component :is="list ? 'li' : 'span'" v-for="(line, n) in lines" :key="n">
      {{ line.before }}<template v-if="line.code">
        <code dir="ltr">{{ line.code }}</code>{{ line.after }}
      </template>
    </component>
  </component>
</template>

<style scoped>
.text-list { margin: 0 0 12px; padding-inline-start: 20px; font-size: 13px; line-height: 1.6; color: rgba(255, 255, 255, .85); list-style: disc; }
html:not(.dark) .text-list { color: rgba(0, 0, 0, .82); }
.text-list > li { margin: 0; }
.text-list > li + li { margin-top: 5px; }
.text-list > li::marker { color: var(--kt-accent); }
.text-lines, .text-lines > span { display: block; }
.text-lines > span + span { margin-top: 5px; }
.text-list code, .text-lines code { color: var(--kt-accent); overflow-wrap: anywhere; }
</style>
