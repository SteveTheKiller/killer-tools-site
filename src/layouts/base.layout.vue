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

// The site's logo, icon and name in one picture: in two lines in the menu, in one line in the low bar, and only the
// words there on phones. It is the same in every theme and accent, with other paint and a lighter shadow on Light.
const look = computed(() => (styleStore.ktTheme === 'exposure' ? 'exposure' : styleStore.isDarkTheme ? 'dark' : 'light'));
const stackedSrc = computed(() => `/brand/killertools-whole-stacked-${look.value}.png`);
const wholeSrc = computed(() => `/brand/killertools-whole-${look.value}.png`);
const wordsSrc = computed(() => `/brand/killertools-wordmark-${look.value}.png`);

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
          <!-- It comes out 216 pixels wide, on phones 203 -->
          <img class="wm" v-bind="picture(stackedSrc, 240)" width="203" height="80" alt="KillerTOOLS">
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
          <img class="tb-brand-whole" v-bind="picture(wholeSrc, 38, 'h')" alt="KillerTOOLS">
          <img class="tb-brand-wm" :src="wordsSrc" alt="KillerTOOLS">
        </RouterLink>

        <!-- The first thing to give up width. It is never narrower than its word and shortcut. -->
        <div class="palette-wrap">
          <command-palette />
        </div>

        <c-tooltip v-if="showSetup" class="tb-tip" :tooltip="t('tools.setup.description')" position="bottom">
          <RouterLink to="/setup" class="tb-app tb-setup" aria-label="KillerSetup">
            <img class="tb-app-mark" v-bind="picture('/brand/killersetup.png?v=16aaf0a3', 28)" alt="">
            <img class="tb-setup-wm on-dark" v-bind="picture('/brand/killersetup-whole-dark.png', 58, 'h')" alt="">
            <img class="tb-setup-wm on-light" v-bind="picture('/brand/killersetup-whole-light.png', 58, 'h')" alt="">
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

/* Only the box, where the bar has no room for the name */
.tb-app-mark {
  display: none;
  flex: none;
  width: 28px;
  height: 28px;
}

/* Box and name in one picture, as high as the app's logo in the landing pages' bar: the art is 38px of the bar's 45.
   The picture has free room above and more of it below. The margins bring the art to the middle, and the bar stays
   as high as it is. */
.tb-setup-wm {
  flex: none;
  width: auto;
  height: 58px;
  margin-block: -6PX -15PX;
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
.setup-as-mark() {
  .tb-app {
    justify-content: center;
    width: 38px;
    margin-inline: 0;
  }

  .tb-app .tb-setup-wm {
    display: none !important;
  }

  .tb-app .tb-app-mark {
    display: block;
  }
}

@media (max-width: 1019px) {
  .tb-row:not(.sider-collapsed) { .setup-as-mark(); }
}
@media (max-width: 949px) {
  .tb-row { .setup-as-mark(); }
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
    position: static;
    pointer-events: auto;
  }

  .tb-brand-icon,
  .tb-brand-wm {
    display: none;
  }

  /* Icon and name in one picture, in the middle like KillerSetup's */
  .tb-brand-whole {
    display: block;
    width: auto;
    height: 38px;
    margin-block: -1px -8px;
  }
}

/* Small screens: the logo fills the room between the menu button and the search
   icon. It is 174px wide where that fits, and it is the only thing in the row that
   gives up width where it doesn't. */
@media (max-width: 765px) {
  .tb-row.sider-collapsed > .tb-brand {
    flex: 0 1 174px;
    min-width: 0;
  }

  .tb-row.sider-collapsed :is(.tb-brand-whole, .tb-brand-wm) {
    width: 100%;
    height: auto;
    /* Of the width, because the height goes with it */
    margin-block: -1.5% -6.6%;
  }
}

/* Step 4: phones have only the words, the same as the landing pages */
@media (max-width: 470px) {
  .tb-row.sider-collapsed > .tb-brand {
    flex-basis: 140px;
  }

  .tb-row.sider-collapsed .tb-brand-whole {
    display: none;
  }

  .tb-row.sider-collapsed .tb-brand-wm {
    display: block;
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

/* Icon and name in one picture, about 80px high on phones. There the start side leaves room for the menu's back arrow. */
.sider-logo {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  height: 87PX;
  padding: 6PX 5PX 0;
  text-decoration: none;

  .wm {
    flex: none;
    display: block;
    width: 203PX;
    height: auto;
  }
}

/* The same picture, a little larger */
@media (min-width: 766px) {
  .sider-logo {
    height: 92PX;

    .wm {
      width: 216PX;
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
}
</style>
