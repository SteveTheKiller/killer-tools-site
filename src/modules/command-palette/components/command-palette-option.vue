<script setup lang="ts">
import type { PaletteOption } from '../command-palette.types';
import { picture } from '@/utils/px';

const props = withDefaults(defineProps<{ option: PaletteOption, selected?: boolean }>(), {
  selected: false,
});
const emit = defineEmits(['activated']);
const { option } = toRefs(props);

const { selected } = toRefs(props);

// The Killer apps and KillerSetup have their icon and name in one picture
const APP_BRAND: Record<string, string> = {
  '/killer-pdf': 'killerpdf',
  '/killer-shell': 'killershell',
  '/killer-scan': 'killerscan',
  '/killer-bench': 'killerbench',
  '/killer-notes': 'killernotes',
  '/killendar': 'killendar',
  '/killer-shot': 'killershot',
  '/setup': 'killersetup',
};

const brand = computed(() => (typeof option.value.to === 'string' ? APP_BRAND[option.value.to] : undefined));
</script>

<template>
  <div
    role="option"
    :aria-selected="selected"
    class="cp-option"
    :class="{ 'cp-option-selected kt-picked-piece': selected }"
    w-full flex cursor-pointer items-center overflow-hidden
    @click="() => emit('activated', option)"
  >
    <div v-if="brand" min-w-0 flex-1>
      <img class="cp-wm cp-wm-dark" v-bind="picture(`/brand/${brand}-whole-dark.png`, 39, 'h')" :alt="option.name">
      <img class="cp-wm cp-wm-light" v-bind="picture(`/brand/${brand}-whole-light.png`, 39, 'h')" :alt="option.name">

      <div v-if="option.description" truncate lh-tight op-60>
        {{ option.description }}
      </div>
    </div>

    <template v-else>
      <KtIcon v-if="option.icon" :name="option.icon" large alive :run="selected" mr-3 />
      <component :is="option.logo" v-else-if="option.logo" mr-3 h-32px w-32px shrink-0 />

      <div flex-1 overflow-hidden>
        <div truncate font-bold lh-tight op-90>
          {{ option.name }}
        </div>

        <div v-if="option.description" truncate lh-tight op-60>
          {{ option.description }}
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* Each row is a piece of cut paper: gray under the pointer, and in the selection's gradient for the one the keyboard is on */
.cp-option {
  padding: 9px 12px;
  clip-path: polygon(0 1PX, calc(100% - 3PX) 0, 100% calc(100% - 1PX), 2PX 100%);
}

.cp-option:nth-child(2n) {
  clip-path: polygon(3PX 0, 100% 2PX, calc(100% - 1PX) 100%, 0 calc(100% - 1PX));
}

@media (hover: hover) {
  .cp-option:hover {
    background: color-mix(in srgb, #fff 18%, var(--kt-term-bg));
  }

  html:not(.dark) .cp-option:hover {
    background: color-mix(in srgb, #000 14%, var(--kt-bg));
  }
}

.cp-option.cp-option-selected {
  color: var(--kt-selection-text);
}

.cp-option-selected :deep(*) {
  opacity: 1;
}

@media (forced-colors: active) {
  .cp-option-selected {
    outline: 2PX solid Highlight;
    outline-offset: -2PX;
  }
}

/* Icon and name in one picture, one for dark themes and one for Light */
.cp-wm {
  /* The pictures have free room above and below the art (Killer Branding/WORDMARK-SPEC.md), and the
     description moves up into it. */
  height: 39px;
  width: auto;
  display: block;
  margin: -5px 0 -7px;
}

.cp-wm-light {
  display: none;
}

html:not(.dark) .cp-wm-dark {
  display: none;
}

html:not(.dark) .cp-wm-light {
  display: block;
}
</style>
