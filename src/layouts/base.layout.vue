<script lang="ts" setup>
import type { ToolCategory } from '@/tools/tools.types';
import { ChevronLeft, Home2 } from '@vicons/tabler';
import { NIcon, useThemeVars } from 'naive-ui';
import { storeToRefs } from 'pinia';
import { RouterLink } from 'vue-router';
import CollapsibleToolMenu from '@/components/CollapsibleToolMenu.vue';
import NavbarButtons from '@/components/NavbarButtons.vue';
import ThemeDots from '@/components/ThemeDots.vue';
import { config } from '@/config';
import { useStyleStore } from '@/stores/style.store';
import { ACCENT_THEMES, THEME_DEFAULT_ACCENT } from '@/themes';
import { useToolStore } from '@/tools/tools.store';
import { picture } from '@/utils/px';
import MenuLayout from '../components/MenuLayout.vue';

const themeVars = useThemeVars();
const styleStore = useStyleStore();

// Generated wordmark art. The marker stroke behind "Tools" is in the live accent,
// or in the theme's own color where a theme has no accents.
const wmSrc = computed(() => {
  const t = styleStore.ktTheme;
  if (!ACCENT_THEMES.includes(t)) {
    return `/brand/killertools-wordmark-${t}.png`;
  }
  return `/brand/killertools-wordmark-${styleStore.activeAccent || THEME_DEFAULT_ACCENT[t]}-${t}.png`;
});

const { t } = useI18n();

const toolStore = useToolStore();
const { favoriteTools, toolsByCategory } = storeToRefs(toolStore);

const tools = computed<ToolCategory[]>(() => [
  ...(favoriteTools.value.length > 0 ? [{ name: t('tools.categories.favorite-tools'), components: favoriteTools.value }] : []),
  ...toolsByCategory.value,
]);
</script>

<template>
  <MenuLayout class="menu-layout" :class="{ isSmallScreen: styleStore.isSmallScreen }">
    <template #sider>
      <div class="sider-content">
        <!-- Mobile: the drawer covers the topbar chevron, so it gets its own
             collapse button beside the logo -->
        <button
          v-if="styleStore.isSmallScreen"
          type="button"
          class="sider-collapse"
          :aria-label="t('layouts.base.collapseMenu')"
          @click="styleStore.isMenuCollapsed = true"
        >
          <NIcon size="25" :component="ChevronLeft" />
        </button>
        <RouterLink to="/" class="sider-logo" :aria-label="t('layouts.base.homeLabel')">
          <!-- Brand icon: large behind the wordmark, fading toward the bottom -->
          <img class="wm-bg" v-bind="picture('/app-icon-512.png', 150)" alt="" aria-hidden="true">
          <!-- Generated beveled wordmark art (per-accent files) -->
          <img class="wm" v-bind="picture(wmSrc, 236)" alt="KillerTOOLS">
        </RouterLink>

        <CollapsibleToolMenu :tools-by-category="tools" />
      </div>
    </template>

    <!-- Frame system (Grunge): the titlebar is chrome that lives in MenuLayout's
         fixed shell - present on every page, sidebar-toned, with the content pane
         recessed and scrolling beneath it, exactly like the app windows. -->
    <template #titlebar>
      <div class="tb-row" :class="{ 'sider-collapsed': styleStore.isMenuCollapsed || styleStore.isSmallScreen }" flex items-center gap-2>
        <c-button
          class="keep-circle"
          circle
          variant="text"
          :aria-label="$t('home.toggleMenu')"
          @click="styleStore.isMenuCollapsed = !styleStore.isMenuCollapsed"
        >
          <NIcon size="25" :component="ChevronLeft" class="menu-chevron" :class="{ collapsed: styleStore.isMenuCollapsed }" />
        </c-button>

        <c-tooltip class="tb-home" :tooltip="$t('home.home')" position="bottom">
          <c-button to="/" circle variant="text" :aria-label="$t('home.home')">
            <NIcon size="25" :component="Home2" />
          </c-button>
        </c-tooltip>

        <!-- Mobile home link while the sidebar logo is hidden. -->
        <RouterLink to="/" class="tb-brand" :aria-label="t('layouts.base.homeLabel')">
          <img class="tb-brand-icon" src="/app-icon-512.png" alt="">
          <img class="tb-brand-wm" :src="wmSrc" alt="KillerTOOLS">
        </RouterLink>

        <c-tooltip class="tb-uilib" :tooltip="$t('home.uiLib')" position="bottom">
          <c-button v-if="config.app.env === 'development'" to="/c-lib" circle variant="text" :aria-label="$t('home.uiLib')">
            <icon-mdi:brush-variant text-20px />
          </c-button>
        </c-tooltip>

        <!-- The search field is as wide as its word and shortcut in every language. -->
        <div class="palette-wrap">
          <command-palette />
        </div>

        <c-tooltip class="tb-tip" :tooltip="t('tools.setup.description')" position="bottom">
          <RouterLink to="/setup" class="tb-app tb-setup" aria-label="KillerSetup">
            <img class="tb-app-mark" v-bind="picture('/brand/killersetup.png?v=71e9955f', 28)" alt="">
            <img class="tb-setup-wm on-dark" v-bind="picture('/brand/killersetup-wordmark-dark.png', 126)" alt="">
            <img class="tb-setup-wm on-light" v-bind="picture('/brand/killersetup-wordmark-light.png', 126)" alt="">
          </RouterLink>
        </c-tooltip>
        <c-tooltip class="tb-tip" tooltip="KillerMCP" position="bottom">
          <RouterLink to="/mcp" class="tb-app" aria-label="KillerMCP">
            <img class="tb-app-mark" v-bind="picture('/brand/mcp.png?v=c11f3506', 28)" alt="">
            <span class="tb-mcp-wm mcp-wordmark" aria-hidden="true">Killer<span class="on-marker">MCP</span></span>
          </RouterLink>
        </c-tooltip>
        <div class="tb-spacer" flex-1 />
        <ThemeDots />
        <NavbarButtons class="tb-about" />
      </div>
    </template>

    <template #content>
      <slot />
    </template>
  </MenuLayout>
</template>

<style lang="less" scoped>
/* Titlebar shell (position, chrome color, grain) lives in MenuLayout.vue;
   this only shapes the row's contents. */
.palette-wrap {
  flex: none;
  white-space: nowrap;
}

.tb-row > .keep-circle:first-child {
  margin-inline-start: -42px;
}

.tb-row.sider-collapsed > .keep-circle:first-child {
  margin-inline-start: 0;
}

/* KillerSetup and KillerMCP, each its mark and its name at one height, with nothing drawn around them */
.tb-tip,
.tb-tip > :deep(div:first-child) {
  display: flex;
}

.tb-app {
  display: flex;
  align-items: center;
  gap: 4px;
  /* A brand lockup: mark then name, even on right-to-left pages */
  direction: ltr;
  height: 36px;
  margin-inline: 6px;
  text-decoration: none;
  transition: transform 0.12s;
}

/* The family pop, as on the cards */
.tb-app:hover {
  transform: translateY(-3px);
}

.tb-app:focus-visible {
  border-radius: 6px;
  outline: 2px solid var(--kt-accent);
  outline-offset: 2px;
}

.tb-app-mark {
  flex: none;
  width: 28px;
  height: 28px;
}

/* The art has more room under the ink than above it, which the top margin evens out */
.tb-setup-wm {
  width: 126px;
  height: auto;
  margin-top: 6px;
}

/* The same letters as the KillerSetup art, which draws "Killer" as high as this size does */
.tb-mcp-wm {
  display: flex;
  align-items: baseline;
  color: var(--kt-text, #fff);
  font-family: var(--kt-font-wordmark);
  font-size: 18px;
  line-height: 1;
  white-space: nowrap;

  span {
    position: relative;
    font-family: var(--kt-font-accent);
    font-size: 1.28em;
  }
}

html:not(.dark) .tb-mcp-wm {
  color: var(--kt-text, #111);
}

.tb-setup-wm.on-light,
html:not(.dark) .tb-setup-wm.on-dark {
  display: none;
}

html:not(.dark) .tb-setup-wm.on-light {
  display: block;
}

/* One line at every width: as the bar narrows, controls collapse in steps
   (KillerSetup and KillerMCP to their icons, tighter right-hand buttons, no Android button,
   no brand wordmark) instead of wrapping onto a second row. */
.tb-row {
  position: relative;
  width: 100%;
  flex-wrap: nowrap;
}

.tb-row > :not(.palette-wrap) {
  flex-shrink: 0;
}

.tb-row > .tb-spacer {
  display: none;
}

.tb-row > .chrome-pickers {
  margin-inline-start: auto;
}

.tb-about {
  flex-wrap: nowrap;
}

/* Step 1: KillerSetup and KillerMCP keep only their marks, or the search field has no room */
@media (max-width: 900px) {
  .tb-app {
    justify-content: center;
    width: 38px;
    margin-inline: 0;
  }

  .tb-app :is(.tb-setup-wm, .tb-mcp-wm) {
    display: none !important;
  }
}

/* Step 2: the right-hand buttons sit closer together */
@media (max-width: 600px) {
  .tb-about {
    gap: 8px !important;
  }

  .tb-about :deep(.n-button) {
    margin-right: 0 !important;
  }
}

/* Step 5 (phones): every gap in the row tightens, and the wordmark gets the room */
@media (max-width: 470px) {
  .tb-row {
    gap: 4px;
  }

  .tb-row > .chrome-pickers {
    gap: 8px;
    margin-inline-end: 0;
    padding-inline-start: 4px;
  }

  .tb-about {
    gap: 4px !important;
  }
}

@media (max-width: 700px) {
  .tb-row {
    top: 0;
  }

  .tb-row > .keep-circle:first-child {
    margin-left: 0;
  }
}

/* Titlebar brand: shown whenever the sidebar (and its logo) is collapsed or
   in drawer mode, at any width, so the site title is always on screen */
.tb-brand {
  display: none;
}

.tb-row.sider-collapsed {
  .tb-home {
    display: none; /* brand link doubles as home */
  }

  .tb-brand {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 7px;
    position: static;
    pointer-events: auto;
  }

  .tb-brand-icon {
    width: 27px;
    height: 27px;
  }

  .tb-brand-wm {
    /* 36px art height renders the "Tools" ink at ~27px, matching the
       .tb-brand-icon beside it so the lockup reads even */
    height: 36px;
    display: block;
  }
}

/* Small screens: the wordmark fills the room between the menu button and the search
   icon. It is 140px wide where that fits, and it is the only thing in the row that
   gives up width where it doesn't. */
@media (max-width: 765px) {
  .tb-row.sider-collapsed > .tb-brand {
    flex: 0 1 174px; /* 27px icon, 7px gap, 140px wordmark */
    min-width: 0;
  }

  .tb-row.sider-collapsed .tb-brand-icon {
    flex-shrink: 0;
  }

  .tb-row.sider-collapsed .tb-brand-wm {
    flex: 0 1 140px;
    min-width: 0;
    height: auto;
    /* The art is transparent above and below the letters, so that part can
       overhang the row and the bar keeps its height */
    margin-block: -6px;
  }

  /* The component library button exists in development only, but its empty wrapper
     still took a gap beside the wordmark */
  .tb-uilib {
    display: none;
  }
}

/* Step 4: phones keep the wordmark and drop the brand icon, the same as the
   landing pages */
@media (max-width: 470px) {
  .tb-row.sider-collapsed > .tb-brand {
    flex-basis: 140px;
  }

  .tb-row.sider-collapsed .tb-brand-icon {
    display: none;
  }
}

/* Under 412px the wordmark no longer fits beside the buttons at a size that
   reads, so the icon comes back in its place. */
@media (max-width: 411px) {
  .tb-row.sider-collapsed > .tb-brand {
    flex: 0 0 auto;
  }

  .tb-row.sider-collapsed .tb-brand-wm {
    display: none;
  }

  .tb-row.sider-collapsed .tb-brand-icon {
    display: block;
    width: 24px;
    height: 24px;
  }
}

/* The smallest phones have no room for it. The way home is the logo in the menu. */
@media (max-width: 345px) {
  .tb-row.sider-collapsed > .tb-brand {
    display: none;
  }
}

/* Menu fold chevron: points left (fold) when open, flips right when collapsed */
.menu-chevron {
  transition: transform 0.25s ease;

  &.collapsed {
    transform: rotate(180deg);
  }
}

/* Right to left puts this button and the phone drawer on the right, so their chevrons turn around. */
html[dir='rtl'] .menu-chevron,
html[dir='rtl'] .sider-collapse .n-icon {
  transform: rotate(180deg);
}

html[dir='rtl'] .menu-chevron.collapsed {
  transform: none;
}

/* Sider wordmark: chrome block at the top of the sidebar, matching the titlebar
   band height so the frame line runs continuously across the corner */
.sider-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  /* Top padding sets how far the taller wordmark sits below the brand icon's
     top edge so the icon still shows; 8px below so the art's baked shadow
     never touches the clip edge */
  padding: 64px 3px 6px;
  text-decoration: none;
  position: relative;
  overflow: hidden;
  /* Hard guarantee: the block is always taller than the icon's fade extent
     (10px top + 150px x 86% mask = 139px), so the icon can NEVER flat-cut
     against the clip edge no matter how the wordmark sizing changes */
  min-height: 140px;

  /* Brand icon behind the wordmark: large, dimmed, anchored to the top of the
     block (never clipped) and fading out toward the bottom */
  .wm-bg {
    position: absolute;
    left: 50%;
    top: 10px;
    transform: translateX(-50%);
    width: 150px;
    height: 150px;
    object-fit: contain;
    opacity: 0.85;
    pointer-events: none;
    /* Fade must reach FULL transparency before the container's clip edge
       (~147px block now that the wordmark art is a ~77px-tall image), otherwise
       the icon flat-cuts at the bottom */
    -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 1) 48%, rgba(0, 0, 0, 0) 86%);
    mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 1) 48%, rgba(0, 0, 0, 0) 86%);
    z-index: 0;
  }

  /* Generated wordmark art (shadow + bevel baked into the PNG) */
  .wm {
    position: relative;
    z-index: 1;
    display: block;
    /* Leaves the menu's own margin on both sides */
    width: 236px;
    height: auto;
  }
}

.sider-content {
  padding-top: 0;
  /* Just enough tail room below the last item (the 200px reservation was
     for the old sidebar footer, long gone) */
  padding-bottom: 16px;
  position: relative;
}

/* Mobile drawer collapse chevron: in the logo's top corner, on the side the drawer opens from */
.sider-collapse {
  position: absolute;
  top: 8px;
  inset-inline-start: 8px;
  z-index: 2;
  background: none;
  border: none;
  padding: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: rgba(255, 255, 255, 0.82);
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.6));
  transition: color 0.12s;

  &:hover {
    color: var(--kt-accent);
  }
}

html:not(.dark) .sider-collapse {
  color: #1a1a1a;
  filter: none;
}

.hero-wrapper {
  position: absolute;
  display: block;
  left: 0;
  width: 100%;
  z-index: 30;  /* was 10 */
  overflow: hidden;

  .gradient {
    margin-top: -65px;
  }

  .text-wrapper {
    position: absolute;
    left: 0;
    width: 100%;
    text-align: center;
    top: 16px;
    color: #fff;

    .title {
      font-size: 25px;
      font-weight: 600;
    }

    .divider {
      width: 50px;
      height: 2px;
      border-radius: 4px;
      background-color: v-bind('themeVars.primaryColor');
      margin: 0 auto 5px;
    }

    .subtitle {
      font-size: 16px;
    }
  }
}

/* Centered by hand, so that no picture lies between two pixels */
@media (min-width: 766px) {
  .tb-app { height: 30PX; }
  .sider-logo .wm-bg { left: 46PX; transform: none; }
}
</style>
