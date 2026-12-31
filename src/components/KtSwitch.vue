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
// The piece, the half of it that is dark along its edge, and the face on both
const piece = ref({ '--piece': NOWHERE, '--piece-dark': NOWHERE, '--piece-face': NOWHERE });
// The piece is in its first place at once and slides from there
const moves = ref(false);

function place() {
  const row = words.value;
  const button = row?.children[props.options.findIndex(option => option.value === props.value)] as HTMLElement | undefined;
  if (!row || !button?.offsetWidth) {
    piece.value = { '--piece': NOWHERE, '--piece-dark': NOWHERE, '--piece-face': NOWHERE };
    return;
  }
  const left = Math.max(button.offsetLeft, GAP + LEAN);
  const right = Math.min(button.offsetLeft + button.offsetWidth, row.clientWidth - GAP - LEAN);
  const bottom = row.clientHeight - GAP;
  const lean = getComputedStyle(row).direction === 'rtl' ? -LEAN : LEAN;
  const corners = (edge: number) => [
    `${left + lean + edge}px ${GAP + 0.5 + edge}px`,
    `${right + lean - edge}px ${GAP + edge}px`,
    `${right - lean - edge}px ${bottom - edge}px`,
    `${left - lean + edge}px ${bottom - edge}px`,
  ];
  const [, topRight, bottomRight, bottomLeft] = corners(0);
  piece.value = {
    '--piece': `polygon(${corners(0).join(', ')})`,
    // Four corners as well, so it slides along
    '--piece-dark': `polygon(${[topRight, bottomRight, bottomRight, bottomLeft].join(', ')})`,
    '--piece-face': `polygon(${corners(1).join(', ')})`,
  };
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
      <div class="kt-switch-words kt-switch-piece" :class="{ 'kt-switch-moves': moves }" :style="piece" aria-hidden="true">
        <span v-for="option in options" :key="String(option.value)" class="kt-switch-word">{{ option.label }}</span>
      </div>
    </div>
  </div>
</template>
