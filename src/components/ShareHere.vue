<script setup lang="ts">
// The link button of a lookup tool on a phone, where its results start. The tool has the class has-own-share, so that
// the header of the page leaves its own one out there (tool.layout.vue).
import { useStyleStore } from '@/stores/style.store';

const styleStore = useStyleStore();
</script>

<template>
  <span v-if="styleStore.isSmallScreen" class="share-here">
    <ShareLink />
  </span>
</template>

<style scoped>
.share-here {
  display: flex;
  flex: none;
  margin-inline-start: auto;
}
.share-here:not(:has(.share-link)) { display: none; }
/* What is seen of it ends where the fields do */
.share-here :deep(.share-link) { --cut-in: 2PX; }
</style>
