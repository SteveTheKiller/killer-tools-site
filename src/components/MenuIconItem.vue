<script setup lang="ts">
import type { Tool } from '@/tools/tools.types';
import { picture } from '@/utils/px';
import KtIcon from './KtIcon.vue';

// `src` is the Killer app entries' own brand icon. They render an <img> instead of the
// tool's icon, but they still have to go through this component rather than around it -
// the isNew dot lives here, and an entry that skipped it lost its dot (KillerShell and
// KillerNotes were both new and both undotted).
const props = defineProps<{ tool: Pick<Tool, 'isNew' | 'isUpdated'> & Partial<Pick<Tool, 'icon'>>, src?: string }>();
const { tool } = toRefs(props);
</script>

<template>
  <div class="menu-icon-item">
    <img v-if="src" class="menu-app-icon" v-bind="picture(src, 21)" alt="">
    <KtIcon v-else-if="tool.icon" :name="tool.icon" alive />
    <div v-if="tool.isNew || tool.isUpdated" class="badge" />
  </div>
</template>

<style lang="less" scoped>
.menu-icon-item {
  position: relative;
  /* As high as the icon, or the middle of the row is between two pixels */
  display: flex;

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
