<script setup lang="ts">
import type { Tool, ToolCategory } from '@/tools/tools.types';
import { useStorage } from '@vueuse/core';
import { useThemeVars } from 'naive-ui';
import { RouterLink, useRoute } from 'vue-router';
import { useStyleStore } from '@/stores/style.store';
import { picture, px } from '@/utils/px';
import { withoutSlash } from '@/utils/without-slash';
import MenuIconItem from './MenuIconItem.vue';

const props = withDefaults(defineProps<{ toolsByCategory?: ToolCategory[] }>(), { toolsByCategory: () => [] });
const { toolsByCategory } = toRefs(props);
const { locale } = useI18n();
const route = useRoute();

// Killer app entries carry their own brand icon + wordmark in the menu
const APP_BRAND: Record<string, { icon: string, wm: string }> = {
  '/killer-pdf': { icon: '/brand/kp-icon.png', wm: 'killerpdf' },
  '/killer-shell': { icon: '/brand/ksh-icon.png', wm: 'killershell' },
  '/killer-scan': { icon: '/brand/ks-icon.png', wm: 'killerscan' },
  '/killer-bench': { icon: '/brand/kb-icon.png', wm: 'killerbench' },
  '/killer-notes': { icon: '/brand/kn-icon.png', wm: 'killernotes' },
  '/killendar': { icon: '/brand/kd-icon.png', wm: 'killendar' },
  '/killer-shot': { icon: '/brand/kst-icon.png', wm: 'killershot' },
  '/mcp': { icon: '/brand/mcp.png?v=c4ff5c1a', wm: 'killermcp' },
};

// The last of the Killer apps here. It has a page of its own and is no tool, so it isn't in the tool list.
type MenuEntry = Pick<Tool, 'name' | 'path' | 'isNew' | 'isUpdated'> & Partial<Pick<Tool, 'icon'>>;
const KILLER_MCP: MenuEntry = { name: 'KillerMCP', path: '/mcp', isNew: false, isUpdated: false };

function makeLabel(tool: MenuEntry) {
  return () => {
    const brand = APP_BRAND[tool.path];
    if (brand) {
      return h(RouterLink, { to: tool.path }, { default: () => [
        h('img', { class: 'wm-menu wm-menu-dark', ...picture(`/brand/${brand.wm}-wordmark-dark.png`, 26, 'h'), alt: tool.name }),
        h('img', { class: 'wm-menu wm-menu-light', ...picture(`/brand/${brand.wm}-wordmark-light.png`, 26, 'h'), alt: tool.name }),
      ] });
    }
    return h(RouterLink, { to: tool.path }, { default: () => tool.name });
  };
}
// Both branches go through MenuIconItem. The brand entries used to return a bare <img>,
// which skipped the isNew dot that component draws - so a new Killer app was the one kind
// of tool that could never show it.
function makeIcon(tool: MenuEntry) {
  return () => {
    const brand = APP_BRAND[tool.path];
    return h(MenuIconItem, brand ? { tool, src: brand.icon } : { tool });
  };
}

const collapsedCategories = useStorage<Record<string, boolean>>(
  'menu-tool-option:collapsed-categories',
  {},
  undefined,
  {
    deep: true,
    serializer: {
      read: v => (v ? JSON.parse(v) : null),
      write: v => JSON.stringify(v),
    },
  },
);

// First visit: every category collapsed except these. A visitor's own
// opens/closes are stored per category and win from then on.
const DEFAULT_OPEN = ['Favorites', 'Windows', 'Network'];

// Collapse state and defaults use the untranslated category key, so they
// survive a language switch.
function toggleCategoryCollapse({ key }: { key: string }) {
  const current = collapsedCategories.value[key] === undefined ? !DEFAULT_OPEN.includes(key) : collapsedCategories.value[key];
  collapsedCategories.value[key] = !current;
}

const menuOptions = computed(() =>
  toolsByCategory.value.map(({ name, key = name, components }) => ({
    name,
    key,
    // A single tool needs no heading, but a single favorite does
    hasHeading: components.length > 1 || key === 'Favorites',
    isCollapsed: collapsedCategories.value[key] === undefined ? !DEFAULT_OPEN.includes(key) : collapsedCategories.value[key],
    tools: [...components, ...(key === 'Killer Apps' ? [KILLER_MCP] : [])].map(tool => ({
      label: makeLabel(tool),
      icon: makeIcon(tool),
      key: tool.path,
    })),
  })),
);

const themeVars = useThemeVars();

const styleStore = useStyleStore();
function onMenuSelect() {
  if (styleStore.isSmallScreen) {
    styleStore.isMenuCollapsed = true;
  }
}
</script>

<template>
  <div v-for="{ name, key, tools, hasHeading, isCollapsed } of menuOptions" :key="`${key}:${locale}`" class="cat-block">
    <div v-if="hasHeading" class="cat-header" ml-6px mt-12px flex cursor-pointer items-center @click="toggleCategoryCollapse({ key })">
      <span class="cat-arrow" :class="{ 'rotate-0': isCollapsed, 'rotate-90': !isCollapsed }" text-16px lh-1 op-30 transition-transform>
        <icon-mdi-chevron-right />
      </span>
      <span class="cat-name">
        {{ name }}
      </span>
    </div>
    <n-collapse-transition :show="!hasHeading || !isCollapsed">
      <div class="menu-wrapper">
        <div v-if="hasHeading" class="toggle-bar" @click="toggleCategoryCollapse({ key })" />
        <n-menu
          class="menu"
          :value="withoutSlash(route.path)"
          :collapsed-width="px(64)"
          :collapsed-icon-size="px(22)"
          :icon-size="px(20)"
          :options="tools"
          :indent="px(8, 'gap')"
          :default-expand-all="true"
          @update:value="onMenuSelect"
        />
      </div>
    </n-collapse-transition>
  </div>
</template>

<style scoped lang="less">
.killerscan-link {
  padding: 6px 0 2px 32px;
  a {
    display: flex;
    align-items: center;
    gap: 6px;
    color: v-bind('themeVars.primaryColor');
    text-decoration: none;
    font-size: 13px;
    font-weight: 500;
    opacity: 0.85;
    transition: opacity 0.15s;
    &:hover {
      opacity: 1;
    }
  }
  .ks-icon {
    font-size: 16px;
  }
  .ks-external {
    font-size: 11px;
    opacity: 0.5;
  }
}
/* NOTE: the first/other category-header top margins are owned by App.vue
   (".sider-content > div..." rules, !important) - adjust them THERE. A rule
   here loses to them silently. */
/* Category headers: family section-header voice (small caps, spaced) on a marker
   stroke, clearly larger than the 16px menu items. The margin keeps the stroke clear
   of the arrow. */
.cat-name {
  margin-inline-start: 12px;
  font-family: var(--kt-font-section);
  font-size: 19px;
  /* A whole number, or every category would lie between two pixels */
  line-height: 30PX;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: var(--kt-accent);
}
/* Beside the first line, for the names that need two */
.cat-arrow {
  display: flex;
  flex: none;
  align-self: flex-start;
  align-items: center;
  height: 30PX;
}
/* A closed category's arrow points at its name, which is on the left in right-to-left languages. */
:global(html[dir='rtl'] .cat-arrow.rotate-0) {
  transform: rotate(180deg);
}

/* Light family nulls text strokes (family rule) + swaps brand wordmarks */
html:not(.dark) .menu-wrapper ::v-deep(.n-menu-item-content-header) {
  text-shadow: none !important;
}
html:not(.dark) .menu-wrapper ::v-deep(.wm-menu-dark) {
  display: none;
}
html:not(.dark) .menu-wrapper ::v-deep(.wm-menu-light) {
  display: block;
}

.menu-wrapper {
  display: flex;
  flex-direction: row;
  .menu {
    flex: 1;
    margin-bottom: -10px;
    /* Tighter rows: naive spaces items 6px apart */
    ::v-deep(.n-menu-item) {
      margin-top: 2px;
      height: auto;
    }
    /* Family voice: menu items in the killer font. A name that doesn't fit in one line has a second one. */
    ::v-deep(.n-menu-item-content-header) {
      padding-block: 3px;
      font-family: var(--kt-font-menu);
      font-size: 16px;
      line-height: 1.25;
      letter-spacing: 0.4px;
      white-space: normal;
      overflow-wrap: anywhere;
    }
    ::v-deep(.n-menu-item-content::before) {
      /* Logical insets so the 7px gap faces the content pane in RTL too */
      inset-inline-start: 0;
      /* 7px: pill end sits 17px from the content pane (8 box + 7 + 2 pane
         gap), matching the 17px on the left (was 13px = 23px total) */
      inset-inline-end: 7px;
    }
    /* The pieces of paper behind the rows are in kt-cut-paper.css */
    ::v-deep(.n-menu-item-content) {
      position: relative;
      height: auto;
      min-height: var(--n-item-height);
    }
    /* Hover: accent lettering gets a stroke on the gray bar */
    ::v-deep(.n-menu-item-content:hover .n-menu-item-content-header) {
      text-shadow: 0 2px 3px rgba(0, 0, 0, 0.7), 0 1px 2px rgba(0, 0, 0, 0.5);
    }

    /* White words on the selected row have a shadow, dark ones never do */
    ::v-deep(.n-menu-item-content--selected .n-menu-item-content-header) {
      text-shadow: var(--kt-selection-shadow) !important;
    }

    /* Killer app entries: brand icon + wordmark sized to sit like text */
    ::v-deep(.menu-app-icon) {
      width: 21px;
      height: 21px;
      object-fit: contain;
      display: block;
    }
    ::v-deep(.wm-menu) {
      /* 26: the "Killer" part reads at the menu text size and the app name
         stands above it. See Killer Branding/make-card-wordmarks.py. */
      height: 26px;
      width: auto;
      display: block;
    }
    ::v-deep(.wm-menu-light) {
      display: none;
    }
  }
  .toggle-bar {
    width: 24px;
    opacity: 0.1;
    transition: opacity ease 0.2s;
    position: relative;
    cursor: pointer;
    &::before {
      width: 2px;
      height: 100%;
      content: ' ';
      background-color: v-bind('themeVars.textColor3');
      position: absolute;
      top: 0;
      inset-inline-start: 14px;
    }
    &:hover {
      opacity: 0.5;
    }
  }
}

@media (min-width: 766px) {
  /* Centered by hand, so that the arrow doesn't lie between two pixels */
  .cat-name { line-height: 28PX; }
  .cat-arrow { height: 28PX; }
  .cat-arrow :deep(svg) { width: 18PX; height: 18PX; }
  /* Two gaps that Naive UI has in its styles and not in its theme */
  .menu :deep(.n-menu-item-content) { padding-inline-end: 16PX !important; }
  .menu :deep(.n-menu-item-content__icon) { margin-inline-end: 7PX !important; }
}
</style>
