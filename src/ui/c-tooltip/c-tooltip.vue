<script setup lang="ts">
// The tooltip itself is the site's one floating element (utils/tips.ts)
withDefaults(defineProps<{ tooltip?: string, position?: 'top' | 'bottom' | 'left' | 'right' }>(), {
  tooltip: undefined,
  position: 'top',
});
</script>

<template>
  <div relative inline-block>
    <div :data-tip="tooltip || undefined" :data-tip-side="position">
      <slot />
    </div>
  </div>
</template>
