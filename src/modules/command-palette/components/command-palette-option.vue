<script setup lang="ts">
import type { PaletteOption } from '../command-palette.types';
import { picture } from '@/utils/px';

const props = withDefaults(defineProps<{ option: PaletteOption, selected?: boolean }>(), {
  selected: false,
});
const emit = defineEmits(['activated']);
const { option } = toRefs(props);

const { selected } = toRefs(props);

// Killer app entries and KillerSetup carry their own brand icon + wordmark
const APP_BRAND: Record<string, { icon: string, wm: string }> = {
  '/killer-pdf': { icon: '/brand/kp-icon.png', wm: 'killerpdf' },
  '/killer-shell': { icon: '/brand/ksh-icon.png', wm: 'killershell' },
  '/killer-scan': { icon: '/brand/ks-icon.png', wm: 'killerscan' },
  '/killer-bench': { icon: '/brand/kb-icon.png', wm: 'killerbench' },
  // killer-notes was missing here while present in the other three maps, so KillerNotes showed
  // a generic icon in the palette only. Added 2026-07-30 alongside killendar.
  '/killer-notes': { icon: '/brand/kn-icon.png', wm: 'killernotes' },
  '/killendar': { icon: '/brand/kd-icon.png', wm: 'killendar' },
  '/killer-shot': { icon: '/brand/kst-icon.png', wm: 'killershot' },
  '/setup': { icon: '/brand/killersetup-icon.png', wm: 'killersetup' },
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
    <template v-if="brand">
      <img v-bind="picture(brand.icon, 30)" alt="" mr-3 h-30px w-30px shrink-0>

      <div flex-1 overflow-hidden>
        <img class="cp-wm cp-wm-dark" v-bind="picture(`/brand/${brand.wm}-wordmark-dark.png`, 30, 'h')" :alt="option.name">
        <img class="cp-wm cp-wm-light" v-bind="picture(`/brand/${brand.wm}-wordmark-light.png`, 30, 'h')" :alt="option.name">

        <div v-if="option.description" truncate lh-tight op-60>
          {{ option.description }}
        </div>
      </div>
    </template>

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

/* Brand wordmarks sized to sit like the option title, dark/light swap */
.cp-wm {
  /* The shared-window wordmarks have empty canvas under the letters, and the description
     moves up into it. See Killer Branding/make-card-wordmarks.py. */
  height: 30px;
  width: auto;
  display: block;
  margin: -0.5px 0 -3px;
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
