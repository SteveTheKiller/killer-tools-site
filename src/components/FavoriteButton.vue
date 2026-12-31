<script setup lang="ts">
import type { Tool } from '@/tools/tools.types';
import { useToolStore } from '@/tools/tools.store';
import KtIcon from './KtIcon.vue';

const props = defineProps<{ tool: Tool }>();

const toolStore = useToolStore();

const { tool } = toRefs(props);

const isFavorite = computed(() => toolStore.isToolFavorite({ tool }));

function toggleFavorite(event: MouseEvent) {
  event.preventDefault();

  if (toolStore.isToolFavorite({ tool })) {
    toolStore.removeToolFromFavorites({ tool });
    return;
  }

  toolStore.addToolToFavorites({ tool });
}
</script>

<template>
  <c-tooltip :tooltip="isFavorite ? $t('favoriteButton.remove') : $t('favoriteButton.add') ">
    <c-button
      class="favorite-button"
      variant="text"
      circle
      :pressed="isFavorite"
      :aria-label="$t('favoriteButton.add')"
      @click="toggleFavorite"
    >
      <KtIcon name="heart" />
    </c-button>
  </c-tooltip>
</template>
