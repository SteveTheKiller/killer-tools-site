<script setup lang="ts">
import type { IconName } from '@/icons';
import { canRun, FIELD, iconImage, runnerMarkup } from '@/icons';

// Every icon on the site: 20 pixels, or 32 for a large one. They have colors of their own, so they get neither a text color nor an opacity.
// `alive` lets CVE Lookup's bug run while the card or row around it is under the pointer or has the keyboard's focus, `run` from outside.
const props = defineProps<{ name: IconName, large?: boolean, alive?: boolean, run?: boolean }>();

const runner = computed(() => props.alive && canRun(props.name));
const legs = runnerMarkup(useId());

const icon = ref<Element>();
const around = shallowRef<HTMLElement | null>();
const pointed = ref(false);
const focused = ref(false);
onMounted(() => {
  if (runner.value) {
    around.value = icon.value?.closest<HTMLElement>('a, button, [role="option"]');
  }
});
useEventListener(around, 'pointerenter', () => (pointed.value = true));
useEventListener(around, 'pointerleave', () => (pointed.value = false));
useEventListener(around, 'focusin', () => (focused.value = !!around.value?.matches(':focus-visible')));
useEventListener(around, 'focusout', () => (focused.value = false));
</script>

<!-- eslint-disable vue/no-v-html -->
<template>
  <svg v-if="runner" ref="icon" class="kt-icon bug-search-legs" :class="{ 'kt-icon-large': large, 'run': run || pointed || focused }" :viewBox="FIELD" aria-hidden="true" v-html="legs" />
  <img v-else class="kt-icon" :class="{ 'kt-icon-large': large }" :src="iconImage(name)" alt="" aria-hidden="true" decoding="sync" draggable="false">
</template>

<style>
/* One size everywhere, whatever a page says about the pictures in it */
.kt-icon {
  display: inline-block;
  flex: none;
  width: 20PX !important;
  max-width: none !important;
  height: 20PX !important;
  vertical-align: middle;
}

.kt-icon-large {
  width: 32PX !important;
  height: 32PX !important;
}
</style>
