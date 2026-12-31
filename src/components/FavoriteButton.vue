<script setup lang="ts">
import type { Tool } from '@/tools/tools.types';
import { heartOutline } from '@/icons';
import { useStyleStore } from '@/stores/style.store';
import { useToolStore } from '@/tools/tools.store';
import KtIcon from './KtIcon.vue';

const props = defineProps<{ tool: Tool }>();

const toolStore = useToolStore();
const styleStore = useStyleStore();
const { t } = useI18n();

const { tool } = toRefs(props);

const outline = heartOutline();
const isFavorite = computed(() => toolStore.isToolFavorite({ tool }));
// It says what a click does, so it isn't also a switch that is on or off (aria-pressed)
const label = computed(() => isFavorite.value ? t('favoriteButton.remove') : t('favoriteButton.add'));

function toggleFavorite(event: MouseEvent) {
  // The card around it is a link to the tool
  event.preventDefault();

  if (isFavorite.value) {
    toolStore.removeToolFromFavorites({ tool });
    return;
  }

  toolStore.addToolToFavorites({ tool });
}
</script>

<template>
  <c-tooltip :tooltip="label">
    <c-button
      class="favorite-button"
      :class="{ 'kt-cut-picked': isFavorite }"
      variant="text"
      circle
      :aria-label="label"
      @click="toggleFavorite"
    >
      <KtIcon v-if="isFavorite || styleStore.isDarkTheme" name="heart" />
      <img v-else class="kt-icon" :src="outline" alt="" aria-hidden="true" draggable="false">
      <span class="favorite-reach" />
    </c-button>
  </c-tooltip>
</template>

<style scoped>
/* A picked one lies flat until the pointer is on it, like the piece it lies on */
html[data-kt-theme] .favorite-button.kt-cut.kt-cut.kt-cut-picked:is(:not(:hover), :active) {
  translate: 0 0;
}

/* Room for a thumb around it, without a larger piece */
.favorite-reach {
  position: absolute;
  inset: calc(50% - 23PX);
}

@media (min-width: 766px) and (pointer: fine) {
  .favorite-reach { inset: 0; }
}
</style>
