<script setup lang="ts">
import { IconBrandReddit } from '@tabler/icons-vue';
import { useStyleStore } from '@/stores/style.store';
import { px } from '@/utils/px';

const { t } = useI18n();
const styleStore = useStyleStore();
const { isMenuCollapsed, isSmallScreen } = toRefs(styleStore);
const siderPosition = computed(() => (isSmallScreen.value ? 'absolute' : 'static'));
// Footer starts at the sider's right edge so it never sits under the sidebar
// (0 when the sider is collapsed or overlaid on a small screen)
const footerLeft = computed(() => (isMenuCollapsed.value || isSmallScreen.value ? '0px' : `${px(260)}px`));

// KillerUI ShadowScrollViewer: an edge cue shows only while more content lies
// past that edge (ScrollEdgeVisibilityConverter, 0.5px threshold).
const contentEl = ref<{ $el: HTMLElement } | null>(null);
const cueTop = ref(false);
const cueBottom = ref(false);
let scroller: HTMLElement | null = null;
let resizeObs: ResizeObserver | null = null;
let mutationObs: MutationObserver | null = null;
function updateCues() {
  if (!scroller) {
    return;
  }
  const offset = scroller.scrollTop;
  const extent = scroller.scrollHeight - scroller.clientHeight;
  cueTop.value = offset > 0.5;
  cueBottom.value = extent - offset > 0.5;
}
function watchChildren() {
  if (!scroller || !resizeObs) {
    return;
  }
  resizeObs.disconnect();
  resizeObs.observe(scroller);
  for (const child of Array.from(scroller.children)) {
    resizeObs.observe(child);
  }
  updateCues();
}
onMounted(() => {
  scroller = contentEl.value?.$el.querySelector<HTMLElement>(':scope > .n-layout-scroll-container') ?? null;
  if (!scroller) {
    return;
  }
  scroller.addEventListener('scroll', updateCues, { passive: true });
  resizeObs = new ResizeObserver(updateCues);
  mutationObs = new MutationObserver(watchChildren);
  mutationObs.observe(scroller, { childList: true, subtree: true });
  watchChildren();
});
onBeforeUnmount(() => {
  scroller?.removeEventListener('scroll', updateCues);
  resizeObs?.disconnect();
  mutationObs?.disconnect();
});
</script>

<template>
  <div class="kt-frame">
    <n-layout has-sider class="kt-main-row">
      <n-layout-sider
        id="kt-sider"
        collapse-mode="transform"
        :collapsed-width="0"
        :width="px(260)"
        :collapsed="isMenuCollapsed"
        :show-trigger="false"
        :native-scrollbar="false"
        :position="siderPosition"
        :class="{ 'sider-overlay': isSmallScreen }"
      >
        <slot name="sider" />
      </n-layout-sider>
      <n-layout class="content-col">
        <!-- Frame titlebar: chrome, OUTSIDE the scroll container, so the content pane
           scrolls beneath a fixed frame (sticky dies inside Naive's nested scrollers). -->
        <div v-if="$slots.titlebar" class="kt-titlebar-shell">
          <slot name="titlebar" />
        </div>
        <n-layout ref="contentEl" class="content" :class="{ 'has-titlebar': $slots.titlebar, 'no-sider': isMenuCollapsed || isSmallScreen }">
          <slot name="content" />
          <div v-show="cueTop" class="scroll-cue scroll-cue-top" aria-hidden="true" />
          <div v-show="cueBottom" class="scroll-cue scroll-cue-bottom" aria-hidden="true" />
          <transition name="fade">
            <div v-if="isSmallScreen && !isMenuCollapsed" class="overlay" @click="isMenuCollapsed = true" />
          </transition>
        </n-layout>
      </n-layout>
    </n-layout>
    <!-- Statusbar: offset right by the sider width so the footer never sits
         under the sidebar (the sider runs full height to own the corner) -->
    <div class="kt-statusbar" :style="{ marginInlineStart: footerLeft }">
      <a class="sb-link reddit-community" href="https://www.reddit.com/r/KillerTools/" aria-label="r/KillerTools" target="_blank" rel="noopener noreferrer">
        <IconBrandReddit :size="px(16)" :stroke-width="1.8" aria-hidden="true" />
        <span>r/KillerTools</span>
      </a>
      <span class="sb-right">
        <span class="sb-xtra">GPLv3 - <a class="sb-link" href="https://github.com/SteveTheKiller/killer-tools-site" target="_blank" rel="noopener">{{ t('layouts.menuLayout.sourceOnGithub') }}</a> &middot; &copy;{{ new Date().getFullYear() }}</span>
        <span class="sb-sep">&middot;</span>
        <a class="sb-link" href="https://thekiller.net" target="_blank" rel="noopener">Steve the Killer</a>
      </span>
      <div class="kt-grip" aria-hidden="true" />
    </div>
  </div>
</template>

<style lang="less" scoped>
.n-layout-sider {
  /* The FULL property list naive-ui animates, not transform alone: a scoped
     transition shorthand REPLACES naive's own (min/max-width included), so a
     transform-only list made the width snap open/closed instantly and the only
     thing left animating was the content pane's 2px->8px margin - the "snaps,
     then drifts about 8px" collapse (2026-08-16). */
  transition: min-width 0.3s cubic-bezier(0.4, 0, 0.2, 1), max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1), width 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  flex-shrink: 0 !important;
}

/* Small screens: the sider becomes a drawer OVER the content pane. Without
   this it paints UNDER the content-col (z-index 2) and looks broken. */
.n-layout-sider.sider-overlay {
  z-index: 6 !important;
  box-shadow: 6px 0 24px rgba(0, 0, 0, 0.45);
}
/* Right to left puts the menu button on the right, so the drawer opens from there. */
:global(html[dir='rtl'] .n-layout-sider.sider-overlay) {
  left: auto;
  right: 0;
  box-shadow: -6px 0 24px rgba(0, 0, 0, 0.45);
}

.overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: #00000080;
  cursor: pointer;
  transition: opacity 0.3s ease;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.content {
  // background-color: #f1f5f9;
  ::v-deep(.n-layout-scroll-container) {
    /* KillerUI card spacing: 8px from the pane edge, 8px between cards */
    padding: 8px;
    scrollbar-gutter: stable;

    @media (max-width: 640px) {
      padding: 12px 6px;
    }
  }
}

/* Frame column: main row (sider + content) on top, statusbar rail across the
   full width underneath - the sidebar is enclosed by the frame like the apps */
.kt-frame {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.kt-main-row {
  flex: 1 1 auto;
  min-height: 0;
  height: calc(100vh - 25px);
  /* Above the statusbar in paint order, so the pane's shadow lands ON the
     footer; overflow released on the wrapper AND its scroll container so
     the shadow is never clipped */
  position: relative;
  z-index: 2;
  overflow: visible !important;

  ::v-deep(> .n-layout-scroll-container) {
    overflow: visible !important;
  }
}

.content-col {
  height: 100%;
  /* Allow the column to shrink below its content's min width on phones;
     otherwise the frame overflows horizontally and the pane clips right */
  min-width: 0;
  /* Above the sider in paint order, so the pane's shadow lands ON the
     sidebar; same overflow release for the shadow */
  position: relative;
  z-index: 2;
  overflow: visible !important;
  /* Chrome background lives in App.vue (html.dark .n-layout.content-col):
     it must out-specify the global n-layout pane-tone rule */

  ::v-deep(> .n-layout-scroll-container) {
    overflow: visible !important;
    display: flex;
    flex-direction: column;
  }
}

.content {
  /* Inset pane: a grained chrome gutter lines all four sides, fully
     enclosing the pane (KillerFind results-pane style) */
  height: calc(100% - 8px);
  /* 2px left: the pane (and its shadow) hugs the sidebar so the selected
     menu pill reads directly against the content edge. No bottom margin:
     the statusbar text then sits 4px from the pane and 4px from the window
     edge, evenly (was 8px above / 4px below). */
  margin: 8px 0 0;
  margin-inline: 2px 8px;
  transition: margin-inline-start 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  /* The two edges of raised paper (kt-cut-paper.css). The light is on the left in every language. */
  border: 1PX solid;
  border-color: var(--kt-pane-edge-light) var(--kt-edge-dark) var(--kt-edge-dark) var(--kt-pane-edge-light);
  border-radius: var(--kt-corner);
  overflow: hidden;
  /* Raised pane: the shadow falls OUTWARD onto the sidebar, top bar, and
     footer, so the chrome reads lower than the content */
  position: relative;
  z-index: 2;
  /* Strong enough to read inside the 8px chrome gutter on dark themes */
  box-shadow: 0 0 18px 3px rgba(0, 0, 0, 0.55);
}

/* KillerUI scroll cues (ScrollTopCue 24px, ScrollBottomCue 28px): pinned to
   the pane edges over the scrolling content, never hit-testable. */
.scroll-cue {
  position: absolute;
  left: 0;
  right: 0;
  pointer-events: none;
  z-index: 5;
}
.scroll-cue-top {
  top: 0;
  height: 24px;
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0.22) 35%, rgba(0, 0, 0, 0) 100%);
}
.scroll-cue-bottom {
  bottom: 0;
  height: 28px;
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.22) 65%, rgba(0, 0, 0, 0.5) 100%);
}

html:not(.dark) .content {
  box-shadow: 0 0 16px 1px rgba(0, 0, 0, 0.26);
}

/* No sidebar hugging the pane (collapsed, or drawer mode on small screens):
   match the right-side gutter so the frame reads even on both edges */
.content.no-sider {
  margin-inline-start: 8px;

  /* On phones the sidebar lies over the page, and the light line on the left would stand there alone. The pane starts
     one pixel later in its place, so nothing in it moves. */
  @media (max-width: 765px) {
    border-left-width: 0;
    margin-left: 9px;
  }
}

/* ── Frame titlebar shell (Grunge chrome): sidebar tone + grain + frame edge ── */
.kt-titlebar-shell {
  /* Skinny band: search bar keeps 8px of air above and below (was 19/19 at
     64px; centered contents lose 11px per side) */
  height: auto;
  min-height: 42px;
  display: flex;
  align-items: center;
  /* 8px top offset: the search button's visual field is top-aligned in its
     34px box, so box gaps 8/0 read as an even 8px above and below */
  padding: 8px 26px 0;

  /* Phones keep tighter gutters and the same control sizes. */
  @media (max-width: 700px) {
    /* The pane's top margin supplies the space below the header. */
    align-items: center;
    box-sizing: border-box;
    height: auto;
    min-height: 36px;
    padding: 0 10px;
  }
  /* IDENTICAL background construction to #kt-sider so the rails and the
     sidebar always blend - one chrome, one pre-dimmed grain tile. No border:
     the frame line lives on the content pane, not between chrome pieces.
     --kt-chrome-bg is a gradient on the grunge themes, painted fixed at
     viewport size so all the rails show one aligned gradient. */
  background: var(--kt-grain-img, url('/grain-a12.png')) repeat, var(--kt-chrome-bg, var(--kt-chrome, #000000));
  background-size: 256px 256px, 100vw 100vh;
  background-attachment: scroll, fixed;
  position: relative;
  flex-shrink: 0;
  > * {
    position: relative;
    /* Above the content pane (z 2): the command-palette modal renders inside
       this stacking context, and must not paint behind the pane */
    z-index: 10;
    width: 100%;
  }

  @media (max-width: 640px) {
    padding: 0 10px;
  }
}

/* The pane fills the space left by the header, including wrapped rows. */
.content.has-titlebar {
  flex: 1 1 0;
  min-height: 0;
  height: auto !important;
}

/* ── Statusbar: black grained chrome rail with the frame line on top ── */
.kt-statusbar {
  height: 25px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  overflow: hidden;
  justify-content: space-between;
  gap: 16px;
  padding: 0 16px;
  background: var(--kt-grain-img, url('/grain-a12.png')) repeat, var(--kt-chrome-bg, var(--kt-chrome, #000000));
  background-size: 256px 256px, 100vw 100vh;
  background-attachment: scroll, fixed;
  position: relative;
  transition: margin-inline-start 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  font-family: Consolas, monospace;
  font-size: 11px;
  color: var(--kt-rail-text, #888);

  > * {
    position: relative;
    z-index: 1;
  }

  /* footer grip clearance, family standard.
     Flex with shrink priorities: when space runs out the GPLv3/Github middle
     ellipsizes first, then the site name. "Steve the Killer" NEVER trims. */
  .sb-right {
    margin-inline-start: auto;
    margin-right: 14px;
    white-space: nowrap;
    min-width: 0;
    display: inline-flex;
    align-items: center;
  }

  .sb-xtra {
    flex: 0 50 auto;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  .sb-site {
    flex: 0 10 auto;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  .kt-ver,
  .sb-right > a {
    flex: 0 0 auto;
  }

  /* Separator dots: explicit items with breathing room (flex strips the
     whitespace around loose text nodes) */
  .sb-sep {
    flex: 0 0 auto;
    margin: 0 5px;
  }

  .sb-xtra {
    margin-inline-start: 5px;
  }

  /* Phones: the flex shrink weights above ellipsize the middle gracefully;
     only genuinely tight widths drop the GPLv3/(c) middle entirely. The site
     name stays as long as it fits (it only ellipsizes as a last resort). */
  @media (max-width: 520px) {
    .sb-xtra,
    .sb-xtra + .sb-sep {
      display: none;
    }
  }

  .reddit-community {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex: none;
    white-space: nowrap;

    svg {
      flex: none;
      width: 16px;
      height: 16px;
    }
  }

  .sb-link {
    color: inherit;
    text-decoration: none;
    transition: color 0.15s;

    &:hover {
      color: var(--kt-accent);
    }
  }
}

/* Corner triangle grip dots (family standard, bottom-right) */
.kt-grip {
  position: absolute;
  right: 4px;
  bottom: 3px;
  width: 13px;
  height: 13px;
  z-index: 1;
  background-image: radial-gradient(circle, #4a4a4a 1.1px, transparent 1.6px);
  background-size: 4.5px 4.5px;
  background-position: bottom right;
  clip-path: polygon(100% 0, 100% 100%, 0 100%);
  pointer-events: none;
}

/* Right to left: the grip stays in the window's bottom-right corner, so the
   14px clearance moves from the GPLv3 group to the r/KillerTools link. */
:global(html[dir='rtl'] .kt-statusbar .sb-right) {
  margin-right: auto;
  margin-left: 0;
}
:global(html[dir='rtl'] .kt-statusbar .reddit-community) {
  margin-right: 14px;
}

html:not(.dark) .kt-statusbar .kt-grip {
  background-image: radial-gradient(circle, #8a8a8a 1.1px, transparent 1.6px);
}

/* ── Version easter-egg trigger + toast ── */
.kt-ver {
  cursor: pointer;
  transition: color 0.15s;
}
.kt-ver:hover {
  color: var(--kt-accent, #35a854);
}

.kt-egg-toast {
  position: fixed;
  left: 50%;
  bottom: 42px;
  transform: translateX(-50%);
  background: var(--kt-modal, #141414);
  color: #e8e8e8;
  border: 1px solid var(--kt-accent, #35a854);
  border-radius: var(--kt-corner);
  padding: 11px 20px;
  font-family: Consolas, monospace;
  font-size: 13px;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.5);
  z-index: 301;
  pointer-events: none;
}
html:not(.dark) .kt-egg-toast {
  background: #eaeaea;
  color: #1a1a1a;
}

.kt-egg-fade-enter-active,
.kt-egg-fade-leave-active {
  transition: opacity 0.3s;
}
.kt-egg-fade-enter-from,
.kt-egg-fade-leave-to {
  opacity: 0;
}
</style>

<!-- Global (unscoped): drips are appended to <body>, so their styles and the
     keyframes must not be scoped to this component -->
<style>
.kt-drip {
  position: fixed;
  top: -60px;
  width: 6px;
  border-radius: 0 0 3px 3px;
  background: #df1d1d;
  z-index: 300;
  pointer-events: none;
}
@keyframes kt-dripfall {
  to {
    transform: translateY(112vh);
  }
}
</style>
