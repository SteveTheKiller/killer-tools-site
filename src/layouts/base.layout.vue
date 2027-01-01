<script lang="ts" setup>
import type { ToolCategory } from '@/tools/tools.types';
import { ChevronLeft } from '@vicons/tabler';
import { NIcon, useThemeVars } from 'naive-ui';
import { storeToRefs } from 'pinia';
import { RouterLink } from 'vue-router';
import CollapsibleToolMenu from '@/components/CollapsibleToolMenu.vue';
import NavbarButtons from '@/components/NavbarButtons.vue';
import ThemeDots from '@/components/ThemeDots.vue';
import { useStyleStore } from '@/stores/style.store';
import { useToolStore } from '@/tools/tools.store';
import { isMobileDevice } from '@/utils/mobileDevice';
import { picture } from '@/utils/px';
import MenuLayout from '../components/MenuLayout.vue';

// It runs on Windows and Linux only
const showSetup = !isMobileDevice();

const themeVars = useThemeVars();
const styleStore = useStyleStore();

// The site's name is one logo in every theme and accent. Only its "Killer" is dark on Light.
// It has one line in the low bar, and two beside the large icon in the menu.
const wmSrc = computed(() => `/brand/killertools-wordmark-${styleStore.isDarkTheme ? 'dark' : 'light'}.png`);
const stackedSrc = computed(() => wmSrc.value.replace('wordmark-', 'wordmark-stacked-'));

const { t } = useI18n();

const toolStore = useToolStore();
const { favoriteTools, toolsByCategory } = storeToRefs(toolStore);

const tools = computed<ToolCategory[]>(() => [
  ...(favoriteTools.value.length > 0 ? [{ name: t('tools.categories.favorite-tools'), key: 'Favorites', components: favoriteTools.value }] : []),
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
          class="sider-collapse kt-cut kt-cut-icon"
          :aria-label="t('layouts.base.collapseMenu')"
          @click="styleStore.isMenuCollapsed = true"
        >
          <NIcon size="25" :component="ChevronLeft" />
        </button>
        <RouterLink to="/" class="sider-logo" :aria-label="t('layouts.base.homeLabel')">
          <!-- The icon in front of the name's first stroke. They come out 83 and 158 pixels wide, on phones 78 and 150. -->
          <img class="wm-bg" v-bind="picture('/app-icon-512.png', 92)" width="78" height="78" alt="" aria-hidden="true">
          <img class="wm" v-bind="picture(stackedSrc, 176)" width="150" height="62" alt="KillerTOOLS">
        </RouterLink>

        <CollapsibleToolMenu :tools-by-category="tools" />
      </div>
    </template>

    <!-- Frame system (Grunge): the titlebar is chrome that lives in MenuLayout's
         fixed shell - present on every page, sidebar-toned, with the content pane
         recessed and scrolling beneath it, exactly like the app windows. -->
    <template #titlebar>
      <div class="tb-row" :class="{ 'sider-collapsed': styleStore.isMenuCollapsed || styleStore.isSmallScreen, 'without-setup': !showSetup }" flex items-center gap-2>
        <c-button
          class="keep-circle menu-button"
          circle
          variant="faced"
          :aria-label="$t('home.toggleMenu')"
          @click="styleStore.isMenuCollapsed = !styleStore.isMenuCollapsed"
        >
          <NIcon size="25" :component="ChevronLeft" class="menu-chevron" :class="{ collapsed: styleStore.isMenuCollapsed }" />
        </c-button>

        <!-- Mobile home link while the sidebar logo is hidden. -->
        <RouterLink to="/" class="tb-brand" :aria-label="t('layouts.base.homeLabel')">
          <img class="tb-brand-icon" src="/app-icon-512.png" alt="">
          <img class="tb-brand-wm" v-bind="picture(wmSrc, 36, 'h')" alt="KillerTOOLS">
        </RouterLink>

        <!-- The first thing to give up width. It is never narrower than its word and shortcut. -->
        <div class="palette-wrap">
          <command-palette />
        </div>

        <c-tooltip v-if="showSetup" class="tb-tip" :tooltip="t('tools.setup.description')" position="bottom">
          <RouterLink to="/setup" class="tb-app tb-setup" aria-label="KillerSetup">
            <img class="tb-app-mark" v-bind="picture('/brand/killersetup.png?v=16aaf0a3', 28)" alt="">
            <img class="tb-setup-wm on-dark" v-bind="picture('/brand/killersetup-wordmark-dark.png', 126)" alt="">
            <img class="tb-setup-wm on-light" v-bind="picture('/brand/killersetup-wordmark-light.png', 126)" alt="">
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

@media (min-width: 766px) {
  .palette-wrap {
    flex: 0 1 254PX;
    min-width: max-content;
  }
}

/* The menu button stands over the page's edge while the menu is open. What comes after it is as far away as the
   buttons at the other end are from each other. */
.tb-row > .menu-button {
  margin-inline: -20PX 12px;
}

.tb-row.sider-collapsed > .menu-button {
  margin-inline-start: 0;
}

@media (max-width: 600px) {
  .tb-row > .menu-button {
    margin-inline-end: 0;
  }
}

@media (max-width: 470px) {
  .tb-row > .menu-button {
    margin-inline-end: 4px;
  }
}

/* KillerSetup, its mark and its name at one height, with nothing drawn around them */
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
  border-radius: var(--kt-corner);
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

.tb-setup-wm.on-light,
html:not(.dark) .tb-setup-wm.on-dark {
  display: none;
}

html:not(.dark) .tb-setup-wm.on-light {
  display: block;
}

/* One line at every width: as the bar narrows, controls collapse in steps
   (KillerSetup to its icon, tighter right-hand buttons, no Android button,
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

/* Step 1: KillerSetup keeps only its mark, or the search field has no room */
@media (max-width: 900px) {
  .tb-app {
    justify-content: center;
    width: 38px;
    margin-inline: 0;
  }

  .tb-app .tb-setup-wm {
    display: none !important;
  }
}

/* Step 2: the right-hand buttons sit closer together */
@media (max-width: 600px) {
  .tb-about {
    gap: 8px !important;
  }
}

/* Step 5 (phones): every gap in the row tightens, and the wordmark gets the room */
@media (max-width: 470px) {
  .tb-row {
    gap: 4px;
  }

  .tb-row > .chrome-pickers {
    gap: 4px;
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
}

/* Titlebar brand: shown whenever the sidebar (and its logo) is collapsed or
   in drawer mode, at any width, so the site title is always on screen */
.tb-brand {
  display: none;
}

.tb-row.sider-collapsed {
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
   reads, so the icon comes back in its place. Without KillerSetup's icon there
   is room for it down to 360px. */
.brand-as-icon() {
  > .tb-brand {
    flex: 0 0 auto;
  }

  .tb-brand-wm {
    display: none;
  }

  .tb-brand-icon {
    display: block;
    width: 24px;
    height: 24px;
  }
}

@media (max-width: 411px) {
  .tb-row.sider-collapsed:not(.without-setup) { .brand-as-icon(); }
}
@media (max-width: 359px) {
  .tb-row.sider-collapsed.without-setup { .brand-as-icon(); }
}

/* The narrowest windows have no room for it beside KillerSetup. The way home is the logo in the menu. */
@media (max-width: 345px) {
  .tb-row.sider-collapsed:not(.without-setup) > .tb-brand {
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

/* The icon beside the name, on phones. What can be seen of the icon is 73px high, and the name is
   centered on that, because the picture has clear room at its edges: 2px above, 3px below, 3px left and 4px right.
   The name starts 18px behind the icon, and a drip of its paint hangs 5px below it. On phones the start side leaves room for the menu's back arrow. */
.sider-logo {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  /* Icon and then name on right-to-left pages too, like every logo */
  direction: ltr;
  height: 87PX;
  padding: 6PX 5PX 0;
  text-decoration: none;

  .wm-bg {
    position: relative;
    z-index: 1;
    flex: none;
    width: 78PX;
    height: 78PX;
    margin-inline: -3PX -22PX;
    pointer-events: none;
  }

  .wm {
    flex: none;
    display: block;
    width: 150PX;
    height: auto;
    margin-top: 10PX;
  }
}

/* The same picture, a little larger */
@media (min-width: 766px) {
  .sider-logo {
    height: 92PX;

    .wm-bg {
      width: 83PX;
      height: 83PX;
      margin-inline: -3PX -22PX;
    }

    .wm {
      width: 158PX;
      margin-top: 11PX;
    }
  }
}

@media (max-width: 765px) {
  .sider-logo { padding-left: 46PX; }
  html[dir='rtl'] .sider-logo { padding-inline: 5PX 46PX; }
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
  padding: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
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
  .tb-app { height: 31PX; }
  .tb-setup-wm { margin-top: 6PX; }
}
</style>
