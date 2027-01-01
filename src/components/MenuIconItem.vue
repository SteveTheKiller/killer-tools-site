<script setup lang="ts">
import type { Tool } from '@/tools/tools.types';
import KtIcon from './KtIcon.vue';

// The Killer apps' entries have their icon in one picture with their name, so they come here without one. They still
// need this component, because the dot of a new or updated tool is here.
const props = defineProps<{ tool: Pick<Tool, 'isNew' | 'isUpdated'> & Partial<Pick<Tool, 'icon'>> }>();
const { tool } = toRefs(props);
</script>

<template>
  <div class="menu-icon-item" :class="{ 'only-dot': !tool.icon }">
    <KtIcon v-if="tool.icon" :name="tool.icon" alive />
    <div v-if="tool.isNew || tool.isUpdated" class="badge" />
  </div>
</template>

<style lang="less" scoped>
.menu-icon-item {
  position: relative;
  /* As high as the icon, or the middle of the row is between two pixels */
  display: flex;

  &.only-dot {
    height: 21px;
  }

  @media (min-width: 766px) {
    > .kt-icon {
      position: relative;
      top: 0.5PX;
    }
  }

  .badge {
    position: absolute;
    background-color: var(--kt-accent);
    border-radius: 50%;
    line-height: 1;
    top: 3px;
    inset-inline-start: -6px;
    font-size: 10px;

    height: 6px;
    width: 6px;
  }
}
</style>
