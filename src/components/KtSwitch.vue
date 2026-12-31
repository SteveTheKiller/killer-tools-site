<script setup lang="ts" generic="V extends string | number | boolean">
// One of a few words: a long piece of paper with a second one in it that slides to what is picked (KillerUI's switch).
// The words lie there twice. The upper ones are on the sliding piece, which is a clip over all of them, so a word changes
// its color exactly where the piece covers it.
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps<{ options: { value: V, label: string }[], value: V }>();
const emit = defineEmits<{ (e: 'update:value', value: V): void }>();

const NOWHERE = 'polygon(0 0, 0 0, 0 0, 0 0)';
const GAP = 3;
const LEAN = 2;

const words = ref<HTMLElement>();
const piece = ref(NOWHERE);
// The piece is in its first place at once and slides from there
const moves = ref(false);

function place() {
  const row = words.value;
  const button = row?.children[props.options.findIndex(option => option.value === props.value)] as HTMLElement | undefined;
  if (!row || !button?.offsetWidth) {
    piece.value = NOWHERE;
    return;
  }
  const left = Math.max(button.offsetLeft, GAP + LEAN);
  const right = Math.min(button.offsetLeft + button.offsetWidth, row.clientWidth - GAP - LEAN);
  const bottom = row.clientHeight - GAP;
  const lean = getComputedStyle(row).direction === 'rtl' ? -LEAN : LEAN;
  piece.value = `polygon(${left + lean}px ${GAP + 0.5}px, ${right + lean}px ${GAP}px, ${right - lean}px ${bottom}px, ${left - lean}px ${bottom}px)`;
}

// Another language, a font that has come or a turned phone moves the words
const sizes = new ResizeObserver(place);

onMounted(async () => {
  [...words.value!.children].forEach(word => sizes.observe(word));
  place();
  await document.fonts?.ready;
  place();
  requestAnimationFrame(() => (moves.value = true));
});
onBeforeUnmount(() => sizes.disconnect());
watch(() => props.value, place, { flush: 'post' });
</script>

<template>
  <div class="kt-switch-room" role="group">
    <div class="kt-switch">
      <div ref="words" class="kt-switch-words">
        <button
          v-for="option in options"
          :key="String(option.value)"
          type="button"
          class="kt-switch-word"
          :aria-pressed="option.value === value"
          @click="emit('update:value', option.value)"
        >
          {{ option.label }}
        </button>
      </div>
      <div class="kt-switch-words kt-switch-piece" :class="{ 'kt-switch-moves': moves }" :style="{ clipPath: piece }" aria-hidden="true">
        <span v-for="option in options" :key="String(option.value)" class="kt-switch-word">{{ option.label }}</span>
      </div>
    </div>
  </div>
</template>
