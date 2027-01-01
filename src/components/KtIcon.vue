<script setup lang="ts">
import type { IconName } from '@/icons';
import { WINDOW } from '@/eight-colors';
import { canRun, FIELD, iconImage, runnerMarkup, silverIcons, whiteOnWindow } from '@/icons';

// Every icon on the site: 20 pixels, or 32 for a large one. They have colors of their own, so they get neither a text color nor an opacity.
// `alive` lets CVE Lookup's bug run while the card or row around it is under the pointer or has the keyboard's focus, `run` from outside.
const props = defineProps<{ name: IconName, large?: boolean, alive?: boolean, run?: boolean }>();

const runner = computed(() => props.alive && canRun(props.name));
const id = useId();
// The bug, and the picture of every other icon
const icon = ref<Element>();
const picture = ref<Element>();
// Known once the icon is in the page
const onWindow = computed(() => whiteOnWindow.value && !!(picture.value ?? icon.value)?.closest(WINDOW));
const silver = computed(() => silverIcons.value && !onWindow.value);
const legs = computed(() => runnerMarkup(id, silver.value));

const pointed = ref(false);
const focused = ref(false);
// The one beside a page's title has nothing around it. It also stays when the page changes and gets the next page's icon.
const around = computed(() => icon.value?.closest<HTMLElement>('a, button, [role="option"], .n-menu-item-content') ?? icon.value);
watch(around, () => (pointed.value = focused.value = false));
useEventListener(around, 'pointerenter', () => (pointed.value = true));
useEventListener(around, 'pointerleave', () => (pointed.value = false));
useEventListener(around, 'focusin', ({ target }) => (focused.value = (target as Element).matches(':focus-visible')));
useEventListener(around, 'focusout', () => (focused.value = false));
</script>

<!-- eslint-disable vue/no-v-html -->
<template>
  <svg v-if="runner" ref="icon" class="kt-icon bug-search-legs" :class="{ 'kt-icon-large': large, 'run': run || pointed || focused }" :viewBox="FIELD" aria-hidden="true" v-html="legs" />
  <img v-else ref="picture" class="kt-icon" :class="{ 'kt-icon-large': large }" :src="iconImage(name, silver)" alt="" aria-hidden="true" decoding="sync" draggable="false">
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
