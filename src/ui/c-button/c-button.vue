<script lang="ts" setup>
// A button cut from paper (kt-cut-paper.css). type="primary" is the main one of a page, the others are gray, and
// variant="text" has no face until the pointer is on it. pressed makes it a choice that can be on or off.
import type { RouteLocationRaw } from 'vue-router';

const props = withDefaults(
  defineProps<{
    type?: 'default' | 'primary'
    variant?: 'basic' | 'text' | 'faced'
    disabled?: boolean
    circle?: boolean
    pressed?: boolean
    href?: string
    to?: RouteLocationRaw
    size?: 'small' | 'medium' | 'large'
  }>(),
  {
    type: 'default',
    variant: 'basic',
    disabled: false,
    circle: false,
    pressed: undefined,
    href: undefined,
    to: undefined,
    size: 'medium',
  },
);
const emits = defineEmits(['click']);

const { variant, disabled, circle, pressed, href, type, to, size } = toRefs(props);

function handleClick(event: MouseEvent) {
  if (!disabled.value) {
    emits('click', event);
  }
}

const tag = computed(() => {
  if (href.value) {
    return 'a';
  }
  if (to.value) {
    return 'router-link';
  }
  return 'button';
});

const role = computed(() => {
  if (variant.value === 'text') {
    return 'kt-cut-bare';
  }
  // The bar's own quiet piece, which only the menu button has
  if (variant.value === 'faced') {
    return undefined;
  }
  if (pressed.value !== undefined) {
    return 'kt-cut-choice';
  }
  return type.value === 'primary' ? 'kt-cut-main' : 'kt-cut-gray';
});
</script>

<template>
  <component
    :is="tag"
    :href="href ?? to"
    class="c-button kt-cut"
    :class="[role, size, { disabled, circle, 'kt-cut-icon': circle }]"
    :to="to"
    :type="tag === 'button' ? 'button' : undefined"
    :disabled="(tag === 'button' && disabled) || undefined"
    :aria-pressed="pressed"
    @click="handleClick"
  >
    <slot />
  </component>
</template>

<style lang="less" scoped>
.c-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  height: 34px;
  padding: 0 14px;
  font-family: inherit;
  font-size: 14px;
  font-weight: 400;
  line-height: 1;
  text-align: center;

  &.circle {
    width: 34px;
    padding: 0;
  }

  &.small {
    height: 28px;
    font-size: 12px;

    &.circle {
      width: 28px;
    }
  }

  &.large {
    height: 40px;
    font-size: 16px;

    &.circle {
      width: 40px;
    }
  }
}
</style>
