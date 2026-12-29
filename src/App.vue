<script setup lang="ts">
import {
  darkTheme,
  dateSlSI,
  NGlobalStyle,
  NMessageProvider,
  NNotificationProvider,
  slSI,
  unstableAlertRtl,
  unstableBadgeRtl,
  unstableButtonGroupRtl,
  unstableButtonRtl,
  unstableCardRtl,
  unstableCheckboxRtl,
  unstableCollapseRtl,
  unstableCollapseTransitionRtl,
  unstableDataTableRtl,
  unstableDialogRtl,
  unstableDrawerRtl,
  unstableDynamicInputRtl,
  unstableFlexRtl,
  unstableInputNumberRtl,
  unstableInputRtl,
  unstableListRtl,
  unstableMessageRtl,
  unstableNotificationRtl,
  unstablePaginationRtl,
  unstablePopoverRtl,
  unstableRadioRtl,
  unstableRowRtl,
  unstableScrollbarRtl,
  unstableSelectRtl,
  unstableSpaceRtl,
  unstableStatisticRtl,
  unstableTableRtl,
  unstableTabsRtl,
  unstableTagRtl,
  unstableThingRtl,
  unstableUploadsRtl,
} from 'naive-ui';
import { RouterView, useRoute } from 'vue-router';
import { layouts } from './layouts';
import { useStyleStore } from './stores/style.store';
import { buildOverridesFor } from './themes';
import { isDesktop } from './utils/px';
import { realNaive } from './utils/real-naive';

const route = useRoute();
const layout = computed(() => route?.meta?.layout ?? layouts.base);
const styleStore = useStyleStore();

const theme = computed(() => (styleStore.isDarkTheme ? darkTheme : null));
const themeOverrides = computed(() => {
  const own = buildOverridesFor(styleStore.ktTheme, styleStore.activeAccent);
  return isDesktop.value ? realNaive(own) : own;
});

const { availableLocales, locale } = useI18n({ useScope: 'global' });
const componentLocale = computed(() => locale.value === 'sl' ? slSI : undefined);
const componentDateLocale = computed(() => locale.value === 'sl' ? dateSlSI : undefined);
const storedLocale = useStorage('locale', 'en');
if (availableLocales.includes(storedLocale.value)) {
  locale.value = storedLocale.value;
}
// Arabic, Hebrew, Persian and Urdu read right to left. The page mirrors through
// dir="rtl" on <html>, and Naive UI components get their own RTL styles so their
// internals (input suffixes, select arrows, tab bars) mirror too.
const rtlLocales = ['ar', 'he', 'fa', 'ur'];
const isRtl = computed(() => rtlLocales.includes(locale.value));
const rtlStyles = [
  unstableAlertRtl,
  unstableBadgeRtl,
  unstableButtonGroupRtl,
  unstableButtonRtl,
  unstableCardRtl,
  unstableCheckboxRtl,
  unstableCollapseRtl,
  unstableCollapseTransitionRtl,
  unstableDataTableRtl,
  unstableDialogRtl,
  unstableDrawerRtl,
  unstableDynamicInputRtl,
  unstableFlexRtl,
  unstableInputNumberRtl,
  unstableInputRtl,
  unstableListRtl,
  unstableMessageRtl,
  unstableNotificationRtl,
  unstablePaginationRtl,
  unstablePopoverRtl,
  unstableRadioRtl,
  unstableRowRtl,
  unstableScrollbarRtl,
  unstableSelectRtl,
  unstableSpaceRtl,
  unstableStatisticRtl,
  unstableTableRtl,
  unstableTabsRtl,
  unstableTagRtl,
  unstableThingRtl,
  unstableUploadsRtl,
];
// The terminal look sets 'Cascadia Code' on hundreds of rules, and Cascadia
// carries Arabic and Hebrew letters stretched to fixed monospace widths. For the
// script languages a small @font-face override keeps Cascadia for Latin and
// sends the script's own letters to a proportional face. English never gets it.
const scriptRanges = {
  arabic: 'U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF',
  hebrew: 'U+0590-05FF, U+FB1D-FB4F',
  devanagari: 'U+0900-097F, U+A8E0-A8FF, U+1CD0-1CFF',
  thai: 'U+0E00-0E7F',
};
const scriptFaces = {
  arabic: ['Segoe UI', 'SegoeUI', 'Noto Sans Arabic', 'Noto Naskh Arabic', 'Tahoma'],
  hebrew: ['Segoe UI', 'SegoeUI', 'Noto Sans Hebrew', 'Arial'],
  devanagari: ['Nirmala UI', 'NirmalaUI', 'Noto Sans Devanagari', 'Mangal'],
  thai: ['Leelawadee UI', 'LeelawadeeUI', 'Noto Sans Thai', 'Thonburi', 'Tahoma'],
};
const scriptByLocale: Record<string, keyof typeof scriptRanges> = { ar: 'arabic', fa: 'arabic', ur: 'arabic', he: 'hebrew', hi: 'devanagari', th: 'thai' };
const monoFamilies = ['Cascadia Code', 'Cascadia Mono', 'Fira Code'];
function scriptMonoCss(script: keyof typeof scriptRanges) {
  const local = (names: string[]) => names.map(n => `local('${n}')`).join(', ');
  return monoFamilies.map(family => [
    `@font-face { font-family: '${family}'; src: ${local([family, family.replace(' ', '')])}; font-weight: 100 900; unicode-range: U+0000-058F, U+1E00-206F, U+20A0-2BFF, U+E000-F8FF; }`,
    `@font-face { font-family: '${family}'; src: ${local(scriptFaces[script])}; font-weight: 100 900; unicode-range: ${scriptRanges[script]}; }`,
  ].join('\n')).join('\n');
}
watch(locale, (value) => {
  storedLocale.value = value;
  document.documentElement.lang = value;
  if (rtlLocales.includes(value)) {
    document.documentElement.setAttribute('dir', 'rtl');
  }
  else {
    document.documentElement.removeAttribute('dir');
  }
  document.getElementById('kt-script-mono')?.remove();
  const script = scriptByLocale[value];
  if (script) {
    const style = document.createElement('style');
    style.id = 'kt-script-mono';
    style.textContent = scriptMonoCss(script);
    document.head.appendChild(style);
  }
}, { immediate: true });

// Native title tooltips are unstylable OS chrome (they read as a stray black
// bar over our dark UI). Convert every title attribute into data-tip, which
// kt-terminal.css renders as a themed tooltip (pane-border, rounded, grain).
// NaiveUI select internals get theirs stripped outright: their labels are
// already fully visible and a tooltip there just cuts across the open menu.
onMounted(() => {
  const convertTitles = () => {
    document.querySelectorAll('[title]').forEach((el) => {
      const title = el.getAttribute('title');
      if (!title) {
        return;
      }
      el.removeAttribute('title');
      if (!el.closest('.n-base-selection, .n-base-select-menu')) {
        (el as HTMLElement).dataset.tip = title;
      }
    });
  };
  const observer = new MutationObserver(convertTitles);
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['title'],
  });
  convertTitles();
});

// KillerUI Bevel.cs: the edge is one device pixel at any zoom or DPI.
const bevelDepth = ref(1);
let dprQuery: MediaQueryList | null = null;
function watchDpr() {
  dprQuery?.removeEventListener('change', watchDpr);
  bevelDepth.value = 1 / (window.devicePixelRatio || 1);
  dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
  dprQuery.addEventListener('change', watchDpr);
}
onMounted(watchDpr);
</script>

<template>
  <n-config-provider :theme="theme" :theme-overrides="themeOverrides" :locale="componentLocale" :date-locale="componentDateLocale" :rtl="isRtl ? rtlStyles : undefined">
    <NGlobalStyle />
    <NMessageProvider placement="bottom">
      <NNotificationProvider placement="bottom-right">
        <component :is="layout">
          <!-- NO route transition. Every wrapper we tried (CSS fade, explicit
               duration, JS hooks) can wedge Vue's out-in state machine when
               rAF or timers stall (hidden/occluded tabs) or roots are
               display:contents, leaving pages permanently blank. Instant
               swap cannot break; the theme cross-fade is handled separately
               via the View Transitions API in style.store. -->
          <RouterView />
        </component>
      </NNotificationProvider>
    </NMessageProvider>
  </n-config-provider>
  <!-- Family bevel (KillerUI Bevel.cs shader): the text keeps its own color,
       its upper-left edge moves 12% toward white and its lower-right edge 22%
       toward black, so headings read as raised lettering. -->
  <svg class="kt-bevel-defs" width="0" height="0" aria-hidden="true" focusable="false">
    <filter id="kt-bevel" color-interpolation-filters="sRGB">
      <feOffset in="SourceAlpha" :dx="bevelDepth" :dy="bevelDepth" result="before" />
      <feComposite in="SourceAlpha" in2="before" operator="arithmetic" k2="1" k3="-1" result="lit" />
      <feOffset in="SourceAlpha" :dx="-bevelDepth" :dy="-bevelDepth" result="after" />
      <feComposite in="SourceAlpha" in2="after" operator="arithmetic" k2="1" k3="-1" result="dark" />
      <feFlood flood-color="#ffffff" flood-opacity="0.12" />
      <feComposite in2="lit" operator="in" result="litTone" />
      <feFlood flood-color="#000000" flood-opacity="0.22" />
      <feComposite in2="dark" operator="in" result="darkTone" />
      <feComposite in="litTone" in2="SourceGraphic" operator="atop" result="lifted" />
      <feComposite in="darkTone" in2="lifted" operator="atop" />
    </filter>
  </svg>
</template>

<style>
/* Every size in these styles is the one phones show. Desktop pages, from 766px up, are 85% of that: the build
   works out the real whole-pixel sizes and writes them into the CSS (utils/real-sizes.ts). Never size the page with
   zoom or a transform, or every letter and line lands between two pixels and blurs. */
@media (min-width: 766px) {
  /* Naive UI has these sizes in its own code, not in its theme. First the bar under a picture shown large. */
  .n-image-preview-container .n-image-preview-toolbar { bottom: 34PX; height: 41PX; padding: 0 10PX; }
  .n-image-preview-container .n-image-preview-toolbar .n-base-icon { padding: 0 7PX; font-size: 24PX; }
  /* The color picker. Its round handles stay at 12px, which its script counts with. */
  .n-color-picker-panel.n-color-picker-panel { width: 204PX; }
  .n-color-picker-panel .n-color-picker-control { padding: 10PX; }
  .n-color-picker-panel .n-color-picker-pallete { height: 153PX; margin-bottom: 7PX; }
  .n-color-picker-panel .n-color-picker-slider { margin-bottom: 7PX; }
  .n-color-picker-panel .n-color-picker-input__mode { width: 61PX; }
}

body {
  min-height: 100%;
  margin: 0;
  padding: 0;
  background: var(--kt-bg, #e0e0e0);
}

html.dark body {
  background: var(--kt-bg, #1c1c1c);
}

/* Family faces, with their licenses beside the files in public/brand. Text
   wordmarks pair Punktype (KtPunk, commercial license) for "Killer" with Lacquer
   (KtAccent, OFL) for the app name, as the apps do. Headings and chrome use
   Killer Sans (KtKiller, OFL). Killer Sans draws small for its em, so size-adjust
   brings its line widths back to what the old typewriter face set and existing
   font sizes keep their layout; KtPunk is scaled so its "K" matches a KtKiller
   capital. */
@font-face {
  font-family: 'KtKiller';
  src: url('/brand/KillerSans-Regular.ttf') format('truetype');
  font-display: swap;
  size-adjust: 110%;
}
@font-face {
  font-family: 'KtPunk';
  src: url('/brand/Punktype.ttf') format('truetype');
  font-display: swap;
  size-adjust: 78.2%;
}
@font-face {
  font-family: 'KtAccent';
  src: url('/brand/Lacquer-Regular.ttf') format('truetype');
  font-display: swap;
}

/* Header font roles. Lacquer is the primary heading face (page titles) and
   Killer Sans the secondary one; swap a role between the two to try it. Wordmark spans use
   var(--kt-font-wordmark) and var(--kt-font-accent) directly, never a role. In a
   wordmark the app name is set at 1.28em with no lift, which makes its capitals
   1.55x the height of the "Killer" capitals with no gap between them. */
:root {
  --kt-font-killer: 'KtKiller', 'Courier New', monospace;
  --kt-font-wordmark: 'KtPunk', 'KtKiller', 'Courier New', monospace;
  --kt-font-accent: 'KtAccent', 'KtKiller', 'Courier New', monospace;
  --kt-font-page-title: var(--kt-font-accent);   /* tool page titles, About and Android h1, MCP h2 */
  --kt-font-card-title: var(--kt-font-accent);   /* card and terminal titles, home and About section heads */
  --kt-font-section: var(--kt-font-accent);      /* section rows and category headers, including the sidebar's */
  --kt-font-menu: var(--kt-font-killer);         /* sidebar menu items, tabs and card buttons */
  --kt-font-code: var(--kt-font-killer);         /* large ids: error hex, ports, event ids, NDR codes, acronyms */
  --kt-font-ui: var(--kt-font-killer);           /* small chrome such as the titlebar KillerMCP button */
}

/* Arabic, Hebrew, Persian, Urdu, Hindi and Thai, as on the landing pages. The brand
   faces carry Latin only, and their Courier New fallback has Arabic and Hebrew
   letters, so without this those scripts come out in monospace. Each stack keeps
   the brand face first for any Latin in a string, then a proper face for the
   script. Hindi and Thai need no mirroring, only a face of their own ahead of the fallback. */
html:lang(ar), html:lang(fa), html:lang(ur) {
  --kt-script: 'Segoe UI', 'Noto Sans Arabic', 'Noto Naskh Arabic', Tahoma, Arial, sans-serif;
}
html:lang(he) { --kt-script: 'Segoe UI', 'Noto Sans Hebrew', 'Arial Hebrew', Arial, sans-serif; }
html:lang(hi) { --kt-script: 'Nirmala UI', 'Noto Sans Devanagari', 'Kohinoor Devanagari', Mangal, sans-serif; }
html:lang(th) { --kt-script: 'Leelawadee UI', 'Noto Sans Thai', Thonburi, Tahoma, sans-serif; }
html:lang(ar), html:lang(fa), html:lang(ur), html:lang(he), html:lang(hi), html:lang(th) {
  --kt-font-killer: 'KtKiller', var(--kt-script);
  --kt-font-wordmark: 'KtPunk', 'KtKiller', var(--kt-script);
  --kt-font-accent: 'KtAccent', 'KtKiller', var(--kt-script);
}
html:lang(ar) body, html:lang(fa) body, html:lang(ur) body, html:lang(he) body, html:lang(hi) body, html:lang(th) body {
  font-family: var(--kt-script);
}
/* Arabic-script, Devanagari and Thai marks sit above and below the Latin line box. */
html:lang(ar) body, html:lang(fa) body, html:lang(ur) body, html:lang(hi) body, html:lang(th) body { line-height: 1.75; }
/* Letter-spacing pulls joined Arabic letters apart, breaks Devanagari clusters
   and moves Thai marks off their letters, so those scripts set it to normal everywhere. */
:is(html:lang(ar), html:lang(fa), html:lang(ur), html:lang(hi), html:lang(th)) body * {
  letter-spacing: normal !important;
}
/* Right to left: App.vue sets dir="rtl" on <html>, and flex and grid rows mirror
   on their own. Wordmarks, code and locale tags stay left to right, or the bidi
   algorithm reorders them. */
html[dir='rtl'] :is(code, pre, kbd, samp, .locale-code) {
  direction: ltr;
  unicode-bidi: isolate;
}
html[dir='rtl'] pre { text-align: left; }
/* Sign for horizontal nudges (hover slides) so they move toward the reading end. */
html[dir='rtl'] { --kt-dir: -1; }
/* Naive UI's popover layer (vueuc) positions with a transform from an unset
   left, which in RTL starts at the right edge and throws every dropdown, select
   and tooltip off screen. Pin it to the left like LTR. */
html[dir='rtl'] .v-binder-follower-content { left: 0; }

/* ── Theme engine CSS variables (six families, ported from the landing pages).
   The chrome vars drive the frame rails (titlebar, sidebar, statusbar); bg
   drives the content pane. data-kt-theme is set by the style store. ── */
html[data-kt-theme='black']    { --kt-bg: #161616; --kt-chrome: #000000; --kt-chrome-border: #2a2a2a; --kt-panel: #000000; --kt-modal: #202020; --kt-accent: #0AFFE7; --kt-accent-2: #08CCB9; --kt-accent-sel: #003832; --kt-accent-rgb: 10, 255, 231; --kt-rail-text: #888888; --kt-grain-img: url('/grain-a17-highlights.png'); }
html[data-kt-theme='dark']     { --kt-bg: #333333; --kt-chrome: #1c1c1c; --kt-chrome-border: #2e2e2e; --kt-panel: #3a3a3a; --kt-modal: #141414; --kt-accent: #50AEE8; --kt-accent-2: #3E93C9; --kt-accent-sel: #1C3B5E; --kt-accent-rgb: 80, 174, 232; --kt-rail-text: #9a9a9a; --kt-grain-img: url('/grain-a17.png'); }
html[data-kt-theme='light']    { --kt-bg: #e0e0e0; --kt-chrome: #cccccc; --kt-chrome-border: #b0b0b0; --kt-panel: #e6e6e6; --kt-modal: #d6d6d6; --kt-accent: #24231C; --kt-accent-2: #24231C; --kt-accent-sel: #5CC4FF; --kt-accent-rgb: 36, 35, 28; --kt-rail-text: #555555; --kt-grain-img: url('/grain-a28.png'); }
/* Colored themes: accent = the warm family cream (KillerPDF voice), off-white
   #fffde8 is the TEXT tone (accent-2), never the accent */
html[data-kt-theme='blood']    { --kt-bg: #4c2328; --kt-chrome: #240c0d; --kt-chrome-border: #401d1d; --kt-panel: #2c1012; --kt-modal: #160607; --kt-accent: #f8c99e; --kt-accent-2: #fffde8; --kt-accent-sel: rgba(255, 255, 255, 0.27); --kt-accent-rgb: 248, 201, 158; --kt-rail-text: #b09e9c; --kt-grain-img: url('/grain-a17.png'); }
html[data-kt-theme='greed']    { --kt-bg: #00462d; --kt-chrome: #002115; --kt-chrome-border: #0f4a30; --kt-panel: #002e1c; --kt-modal: #00140c; --kt-accent: #e0d49a; --kt-accent-2: #fffde8; --kt-accent-sel: rgba(255, 255, 255, 0.27); --kt-accent-rgb: 224, 212, 154; --kt-rail-text: #a6a99a; --kt-grain-img: url('/grain-a17.png'); }
html[data-kt-theme='cyanotic'] { --kt-bg: #003a5a; --kt-chrome: #001a28; --kt-chrome-border: #183450; --kt-panel: #00263a; --kt-modal: #000f1a; --kt-accent: #e0d49a; --kt-accent-2: #fffde8; --kt-accent-sel: rgba(255, 255, 255, 0.27); --kt-accent-rgb: 224, 212, 154; --kt-rail-text: #9ba3ac; --kt-grain-img: url('/grain-a17.png'); }
/* Grunge themes (landing-page kp.css palettes): unlike blood/greed/cyanotic they
   carry a real accent of their own, so accent-2 is the pressed shade like the
   neutral rows, not a cream text tone */
html[data-kt-theme='ectoplasm'] { --kt-bg: #293c3f; --kt-chrome: #314548; --kt-chrome-bg: linear-gradient(90deg, #5e1764 0%, #25232b 100%); --kt-chrome-border: #096366; --kt-panel: #293c3f; --kt-modal: #1c292b; --kt-accent: #ead900; --kt-accent-2: #beb109; --kt-accent-sel: rgba(234, 217, 0, 0.42); --kt-accent-rgb: 234, 217, 0; --kt-rail-text: #b4b6b1; --kt-grain-img: url('/grain-a17.png'); }
html[data-kt-theme='decay']     { --kt-bg: #403f3b; --kt-chrome: #514e48; --kt-chrome-bg: linear-gradient(90deg, #3b3f46 0%, #50564b 100%); --kt-chrome-border: #5c554c; --kt-panel: #403f3b; --kt-modal: #2b2d32; --kt-accent: #d1c8aa; --kt-accent-2: #9a8f68; --kt-accent-sel: #8a8a78; --kt-accent-rgb: 209, 200, 170; --kt-rail-text: #b5ad9e; --kt-grain-img: url('/grain-a17.png'); }
/* Malaise (Themes/Malaise.xaml in KillerUI): peach #ffb199 primary, mint
   #a0ffe6 header/tab edges, teal #365b58 slider fills. The page is KillerUI's
   ContentPaneBrush, lighter than its PaneBrush. Field hover stays
   on the peach (Steve 2026-11-23), not KillerUI's sand InputHoverBrush. */
html[data-kt-theme='malaise']   { --kt-bg: #303638; --kt-chrome: #3f4947; --kt-chrome-bg: linear-gradient(90deg, #563343 0%, #365b58 100%); --kt-chrome-border: #394742; --kt-panel: #303638; --kt-modal: #171c1d; --kt-accent: #ffb199; --kt-accent-2: #e85e80; --kt-accent-sel: #365b58; --kt-tab-edge: #a0ffe6; --kt-heading: #ffb199; --kt-accent-rgb: 255, 177, 153; --kt-rail-text: #b6ad9e; --kt-grain-img: url('/grain-a17.png'); }
html[data-kt-theme='sepulchre'] { --kt-bg: #3a352f; --kt-chrome: #454039; --kt-chrome-bg: linear-gradient(90deg, #25282b 0%, #2c5458 100%); --kt-chrome-border: #4d3d2b; --kt-panel: #3a352f; --kt-modal: #242729; --kt-accent: #8ccac8; --kt-accent-2: #458d8c; --kt-accent-sel: rgba(140, 202, 200, 0.42); --kt-accent-rgb: 140, 202, 200; --kt-rail-text: #b4b6b1; --kt-grain-img: url('/grain-a17.png'); }
html[data-kt-theme='delirium']  { --kt-bg: #343344; --kt-chrome: #3e3c50; --kt-chrome-bg: linear-gradient(90deg, #641d25 0%, #2f2853 100%); --kt-chrome-border: #5c527d; --kt-panel: #343344; --kt-modal: #24212b; --kt-accent: #f29200; --kt-accent-2: #b47009; --kt-accent-sel: #cf1020; --kt-accent-rgb: 242, 146, 0; --kt-rail-text: #b4b6b1; --kt-grain-img: url('/grain-a17.png'); }
html[data-kt-theme='mourning']  { --kt-bg: #554c5d; --kt-chrome: #3b3642; --kt-chrome-border: #756b79; --kt-panel: #554c5d; --kt-modal: #2b2730; --kt-accent: #ffa9bd; --kt-accent-2: #e85e80; --kt-accent-sel: rgba(255, 169, 189, 0.42); --kt-accent-rgb: 255, 169, 189; --kt-outline-btn: #ffb199; --kt-outline-btn-rgb: 255, 177, 153; --kt-rail-text: #b4b6b1; --kt-grain-img: url('/grain-a17.png'); }
/* Trash Polka (KillerUI Themes/TrashPolka.xaml): accent vars come inline from the
   style store (its own accent family, Red by default); the ink lives in kt-trash-polka.css */
html[data-kt-theme='trashpolka'] { --kt-bg: #333333; --kt-chrome: #000000; --kt-chrome-border: #2e2e2e; --kt-panel: #3a3a3a; --kt-modal: #121212; --kt-accent: #D7263D; --kt-accent-2: #D7263D; --kt-accent-sel: #4A1218; --kt-accent-rgb: 215, 38, 61; --kt-rail-text: #bdbdbd; --kt-grain-img: url('/grain-a17.png'); }

/* The wordmarks, and large text and icons (24px and up, or 18.66px and bold), keep the accent itself.
   Everything smaller may get a lighter one (accent-text.ts). */
:is(
  .tool-title-compact, .site-title, .mcp-page h2, .km-title, .ks-acronym,
  .bf-drop-icon, .cr-message-icon, .sig-dropzone-icon, .kc-key-char, .kc-key-name, .otp-token-digits, .ts-stat-value,
  .dc-result-time, .dc-timer-countdown, .dc-timer-done-check, .dof-hf-value, .nd-result-time, .rc-result-time
) { --kt-accent-text: var(--kt-accent); --kt-accent-text-rgb: var(--kt-accent-rgb); }

/* Menu and flyout border: the apps' neutral MenuBorderBrush. Menus, flyouts
   and the accent bar never take an accent border. */
html[data-kt-theme='black']     { --kt-menu-border: #303030; --kt-menu-hover: #333333; }
html[data-kt-theme='dark']      { --kt-menu-border: #404040; --kt-menu-hover: #404040; }
html[data-kt-theme='light']     { --kt-menu-border: #a8a8a8; --kt-menu-hover: #b2b2b2; }
html[data-kt-theme='blood']     { --kt-menu-border: #633030; --kt-menu-hover: #54201f; }
html[data-kt-theme='greed']     { --kt-menu-border: #07371f; --kt-menu-hover: #00593a; }
html[data-kt-theme='cyanotic']  { --kt-menu-border: #093250; --kt-menu-hover: #0a5478; }
html[data-kt-theme='ectoplasm'] { --kt-menu-border: #526466; --kt-menu-hover: #ead900; --kt-menu-hover-text: #111111; }
html[data-kt-theme='decay']     { --kt-menu-border: #5c554c; --kt-menu-hover: #596554; }
html[data-kt-theme='malaise']   { --kt-menu-border: #394742; --kt-menu-hover: #6b705c; }
html[data-kt-theme='sepulchre'] { --kt-menu-border: #4d3d2b; --kt-menu-hover: #407b7b; }
html[data-kt-theme='delirium']  { --kt-menu-border: #5c527d; --kt-menu-hover: #9c630e; }
html[data-kt-theme='mourning']  { --kt-menu-border: #756b79; --kt-menu-hover: #b2556c; }
html[data-kt-theme='trashpolka'] { --kt-menu-border: #404040; --kt-menu-hover: #404040; }

/* The selected row of the side menu, in the theme's own fill (selectionVars in themes.ts) */
html[data-kt-theme] .n-menu .n-menu-item-content--selected::before { background: var(--kt-selection) !important; }

/* Film Grain switch (theme flyout, family app behavior): off empties the grain
   layer every surface draws from, whatever theme or accent is active. */
html[data-kt-grain='off'] { --kt-grain-img: none !important; }
html[data-kt-grain='off'] body { background-image: none !important; }

/* Grain boost overlay removed: n-layout already carries grain background.
   The overlay was at z-index 99999 and rendered over n-select input boxes,
   causing visible stripe artifacts on custom UI components. */

html {
  height: 100%;
  margin: 0;
  padding: 0;
  /* no scrollbar-gutter: the frame is a fixed 100vh column that never scrolls;
     a reserved root gutter just paints a body-colored stripe on the right */
  overflow: hidden;
}

* {
  box-sizing: border-box;
}

/* ── Tool header: explicit dark colors for light mode: opacity alone is not enough ── */
html:not(.dark) .tool-title-compact  { color: var(--kt-accent) !important; opacity: 1 !important; }
html:not(.dark) .tool-desc-compact   { color: rgba(0, 0, 0, 0.75) !important; opacity: 1 !important; }
html:not(.dark) .tool-layout .n-h1   { color: rgba(0, 0, 0, 0.92) !important; opacity: 1 !important; }
html:not(.dark) .tool-layout .description { color: rgba(0, 0, 0, 0.75) !important; opacity: 1 !important; }
html:not(.dark) .tool-header-link          { color: rgba(0, 0, 0, 0.60) !important; opacity: 1 !important; }
html:not(.dark) .tool-header-link:hover    { color: rgba(0, 0, 0, 0.88) !important; }

/* ── Page fade: every route change fades like the app windows ── */
.page-fade-enter-active {
  transition: opacity 0.2s ease;
}
.page-fade-leave-active {
  transition: opacity 0.12s ease;
}
.page-fade-enter-from,
.page-fade-leave-to {
  opacity: 0;
}

/* ── Sidebar: NaiveUI menu injects its own background: force transparent so sider color shows ── */
.n-menu { background-color: transparent !important; }

/* ── NaiveUI select dropdown menus: family menu chrome (grained modal
   surface, menu border, rounded, drop shadow: the palette/dd-menu rule) ── */
.n-base-select-menu,
.n-dropdown-menu {
  background: var(--kt-modal, #111111) var(--kt-grain-img, url('/grain-a12.png')) repeat !important;
  background-size: 256px 256px !important;
  border: 1px solid var(--kt-menu-border, #404040);
  border-radius: 8px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45) !important;
}

/* ── Titlebar search: solid panel tone so the chrome grain does not show
   through the translucent button background ── */
.kt-titlebar-shell .palette-wrap .c-button {
  background-color: var(--kt-panel, #141414) !important;
}

/* ── Sidebar: chrome tone + family grain at the app's per-theme opacity.
   Grain layer first, then --kt-chrome-bg: a solid on most themes, a gradient
   on the grunge ones - painted fixed at viewport size so every chrome rail
   shows the same aligned gradient (landing-page --chrome-bg mechanism) ── */
#kt-sider {
  background: var(--kt-grain-img, url('/grain-a12.png')) repeat, var(--kt-chrome-bg, var(--kt-chrome, #000000)) !important;
  background-size: 256px 256px, 100vw 100vh !important;
  background-attachment: scroll, fixed !important;
  /* Run full height so the sider owns the bottom-left corner; the statusbar is
     offset right (MenuLayout) so the footer never sits under the sidebar. */
  height: 100vh !important;
}

/* ── Body: grain texture in light mode ── */
html:not(.dark) body {
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='0.10'/%3E%3C/svg%3E");
  background-repeat: repeat;
  background-size: 200px 200px;
}

/* ── Sidebar: clear child element backgrounds so sider color shows through ── */
#kt-sider .n-scrollbar,
#kt-sider .n-scrollbar-container,
#kt-sider .n-scrollbar-content,
#kt-sider .n-layout-sider-scroll-container {
  background: transparent !important;
  background-color: transparent !important;
}

/* ── Sidebar in Firefox: the scrolling menu repeats the sider's background, because
   Firefox draws ClearType only where the layer that scrolls is solid. Chrome doesn't
   need it, and with it draws the text of the page without ClearType ── */
@supports (-moz-appearance: none) {
  #kt-sider .n-scrollbar,
  #kt-sider .n-scrollbar-container,
  #kt-sider .n-scrollbar-content {
    background: inherit !important;
  }

  /* A gradient pinned to the window doesn't count as solid. The gradients run from
     left to right only, so they look the same when they scroll with the menu. */
  html:not([data-kt-theme='trashpolka']) #kt-sider .n-scrollbar-content {
    background-attachment: scroll, scroll !important;
  }
  html[dir='rtl']:not([data-kt-theme='trashpolka']) #kt-sider .n-scrollbar-content {
    background-position: 0 0, right 0 top 0 !important;
  }
}

/* ── Sidebar: active: inset pill style (selected only, not hover) ── */
.dark .n-menu-item-content--selected,
.dark .n-menu-item-content--selected:hover {
  border-radius: 6px !important;
  margin: 0 8px !important;
  width: calc(100% - 16px) !important;
}

/* ── Light: accents are highlighter inks. Thin things are dark (themes.ts), headings
   stand on a marker stroke (public/landing-ink.js), filled things take the ink ── */
html[data-kt-theme='light'] :is(.on-marker, .n-layout h2, .site-title, .home-all-tools, .home-newest) {
  --marker: 1;
  --accent: var(--kt-accent-sel);
  width: fit-content;
  padding: 1px 6px;
  text-shadow: none !important;
}

/* The stroke's right end needs room before the sort buttons */
html[data-kt-theme='light'] .home-all-tools-row {
  column-gap: 34px !important;
}

/* KillerMCP's name has its own magenta in every theme and accent, like the other apps' names, which are pictures.
   In Light, the magenta is the marker stroke behind it. */
.mcp-wordmark span,
.killermcp-wordmark span {
  color: #FF2BBD;
}

html[data-kt-theme='light'] .mcp-wordmark {
  isolation: isolate;
}

html[data-kt-theme='light'] .killermcp-wordmark span {
  color: inherit;
  text-shadow: none !important;
  -webkit-text-stroke: 0 !important;
}

html[data-kt-theme='light'] .mcp-wordmark .on-marker {
  --accent: #FF7AD0;
  padding: 0 4px;
  color: #24231C;
  isolation: auto;
}

html[data-kt-theme='light'] .kts-opt-selected {
  background: var(--kt-accent-sel) !important;
  color: #24231C !important;
}

/* ── Global pill button ─────────────────────────────────────────────── */
.kt-pill-row {
  display: flex;
  align-items: center;
  border: 1px solid rgba(var(--kt-accent-rgb),0.3);
  border-radius: 6px;
  overflow: hidden;
  flex-shrink: 0;
  background: rgba(0, 0, 0, 0.35);
  width: fit-content;
}

.kt-pill {
  font-size: 0.72rem;
  font-weight: 500;
  line-height: 1.5;
  padding: 5px 14px;
  border-radius: 0;
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.55);
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s, color 0.12s;
  font-family: inherit;
}

.kt-pill:hover {
  background: rgba(var(--kt-accent-rgb),0.1);
  color: var(--kt-accent);
}

.kt-pill-active {
  background: rgba(var(--kt-accent-rgb),0.18) !important;
  color: var(--kt-accent) !important;
}

.kt-pill:disabled {
  opacity: 0.35;
  cursor: default;
  pointer-events: none;
}

/* On narrow screens, break connected pill rows into individually-bordered pills */
@media (max-width: 640px) {
  .kt-pill-row,
  html:not(.dark) .kt-pill-row {
    flex-wrap: wrap;
    overflow: visible;
    border: none !important;
    border-radius: 0;
    background: transparent !important;
    box-shadow: none !important;
    gap: 4px;
    flex-shrink: 1;
  }

  .kt-pill-row .kt-pill,
  html:not(.dark) .kt-pill-row .kt-pill {
    border: 1px solid rgba(var(--kt-accent-rgb),0.3) !important;
    border-radius: 5px !important;
  }

  .kt-pill-row .kt-pill-active,
  html:not(.dark) .kt-pill-row .kt-pill-active {
    border-color: var(--kt-accent) !important;
  }
}

/* ── Global tags / badges ───────────────────────────────────────────── */
.kt-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.68rem;
  font-weight: 600;
  padding: 1px 8px;
  border-radius: 10px;
  border: 1px solid;
  white-space: nowrap;
  line-height: 1.7;
  vertical-align: middle;
}

.kt-tag-default {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.18);
  color: rgba(255, 255, 255, 0.5);
}

.kt-tag-success {
  /* Semantic indicator green (Pass / healthy), deliberately NOT theme-accent -
     matches the fixed amber warning and red error tags */
  background: rgba(30, 165, 76, 0.1);
  border-color: rgba(30, 165, 76, 0.45);
  color: #4dd07a;
}

.kt-tag-warning {
  background: rgba(200, 140, 0, 0.1);
  border-color: rgba(200, 140, 0, 0.45);
  color: rgba(255, 195, 55, 0.9);
}

.kt-tag-error {
  background: rgba(200, 50, 50, 0.1);
  border-color: rgba(200, 50, 50, 0.45);
  color: rgba(255, 110, 110, 0.9);
}

.kt-tag-info {
  background: rgba(60, 140, 210, 0.1);
  border-color: rgba(60, 140, 210, 0.45);
  color: rgba(110, 185, 255, 0.9);
}

.kt-tag-primary {
  background: rgba(var(--kt-accent-rgb),0.12);
  border-color: rgba(var(--kt-accent-rgb),0.45);
  color: var(--kt-accent);
}

/* ── Global alerts ──────────────────────────────────────────────────── */
.kt-alert {
  border-radius: 6px;
  padding: 10px 14px;
  font-size: 0.82rem;
  line-height: 1.5;
}

.kt-alert-info {
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(var(--kt-accent-rgb),0.4);
  color: rgba(255, 255, 255, 0.65);
}

.kt-alert-warning {
  background: rgba(200, 140, 0, 0.1);
  border: 1px solid rgba(200, 140, 0, 0.45);
  color: rgba(255, 200, 60, 0.9);
}

.kt-alert-error {
  background: rgba(200, 50, 50, 0.1);
  border: 1px solid rgba(200, 50, 50, 0.45);
  color: rgba(255, 110, 110, 0.9);
}

.kt-alert-success {
  /* Semantic indicator green, deliberately NOT theme-accent (see kt-tag-success) */
  background: rgba(30, 165, 76, 0.1);
  border: 1px solid rgba(30, 165, 76, 0.5);
  color: #4dd07a;
}

.kt-alert-title {
  font-weight: 700;
  margin-bottom: 6px;
  font-size: 0.85rem;
}

.kt-alert-close {
  float: right;
  background: transparent;
  border: none;
  cursor: pointer;
  color: inherit;
  opacity: 0.6;
  font-size: 1rem;
  line-height: 1;
  padding: 0 0 0 8px;
}
.kt-alert-close:hover { opacity: 1; }

/* ── Global section label ───────────────────────────────────────────── */
.kt-section-label {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.45);
  margin-bottom: 8px;
}

/* ── Global divider ─────────────────────────────────────────────────── */
.kt-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.08);
  margin: 12px 0;
}

html:not(.dark) .kt-divider {
  background: rgba(0, 0, 0, 0.1);
}

/* Terminal-style section labels: white text is invisible on light backgrounds.
   All terminal tools use a single class ending in "-section-label" with no
   other classes on the same element, so [class$=] is safe here. */
html:not(.dark) [class$="-section-label"] {
  color: rgba(0, 0, 0, 0.45) !important;
}

/* ── General light mode: opacity-based text is unreadable on gray ── */

/* UnoCSS op-*: opacity: N% kills contrast on gray surfaces */
html:not(.dark) .op-80,
html:not(.dark) .op-70,
html:not(.dark) .op-60,
html:not(.dark) .op-50,
html:not(.dark) .op-45,
html:not(.dark) .op-35 {
  opacity: 1 !important;
  color: #485060 !important;
}

/* Tailwind / UnoCSS neutral text utilities */
html:not(.dark) .text-neutral-400,
html:not(.dark) .text-neutral-500,
html:not(.dark) .text-gray-400,
html:not(.dark) .text-gray-500 {
  color: #485060 !important;
}

/* KillerPDF feature card descriptions */
html:not(.dark) .feature-desc {
  color: #2e3440 !important;
}

/* Group Policy Reference: cyan registry keys invisible on light */
.gpr-registry-key {
  color: cyan;
}
html:not(.dark) .gpr-registry-key {
  color: #007a8a !important;
}

/* ── Terminal output blocks: always dark regardless of theme ── */
/* Outer containers */
.command-block,
.record-box,
.cron-terminal,
.mac-terminal,
.case-terminal,
.terminal-block,
.hero-terminal {
  background: #1a1a1a !important;
  border-color: rgba(var(--kt-accent-rgb),0.3) !important;
}

/* Terminal row items: force solid dark so green text is always readable */
.dt-row,
.hash-row,
.ip-row,
.base-row,
.range-row,
.ula-row,
.color-row,
.mac-line {
  background: #222222 !important;
  border-color: rgba(var(--kt-accent-rgb),0.25) !important;
}

/* ── Date-Time Converter ── */
html:not(.dark) .dt-fmt-btn {
  background: #f2f2f2 !important;
  border-color: rgba(var(--kt-accent-rgb),0.35) !important;
  color: rgba(0, 0, 0, 0.75) !important;
}
html:not(.dark) .dt-fmt-btn:hover,
html:not(.dark) .dt-fmt-btn-open {
  border-color: rgba(var(--kt-accent-rgb),0.60) !important;
  color: #083d1a !important;
}
html:not(.dark) .dt-fmt-caret { color: rgba(var(--kt-accent-rgb),0.55) !important; }
html:not(.dark) .dt-fmt-menu {
  background: var(--kt-modal) !important;
  border-color: rgba(var(--kt-accent-rgb),0.40) !important;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.15) !important;
}
html:not(.dark) .dt-fmt-option { color: rgba(0, 0, 0, 0.65) !important; }
html:not(.dark) .dt-fmt-option:hover { background: rgba(var(--kt-accent-rgb),0.10) !important; color: rgba(0, 0, 0, 0.88) !important; }
html:not(.dark) .dt-fmt-option-active { color: var(--kt-accent) !important; background: rgba(var(--kt-accent-rgb),0.12) !important; }

/* Subnet calculator: data table, not a terminal: light mode border fix */
html:not(.dark) .subnet-results {
  border-color: rgba(0,0,0,0.15) !important;
}
html:not(.dark) .subnet-row {
  border-bottom-color: rgba(0,0,0,0.08) !important;
  background: transparent !important;
}

/* Keep green text inside terminal blocks at full brightness */
.ps-command-text,
.record-text {
  color: var(--kt-accent) !important;
}

/* ── Powershell-builder light mode ── */

/* Sidebar toggle */
html:not(.dark) .cs-toggle {
  background: rgba(0,0,0,0.05) !important;
  border-color: rgba(0,0,0,0.15) !important;
  color: rgba(0,0,0,0.55) !important;
}
html:not(.dark) .cs-toggle:not(.cs-toggle-open) {
  background: rgba(var(--kt-accent-rgb),0.10) !important;
  border-color: rgba(var(--kt-accent-rgb),0.40) !important;
  color: #083d1a !important;
}

/* Category filter pills */
html:not(.dark) .cat-pill {
  border-color: rgba(0,0,0,0.2) !important;
  background: rgba(0,0,0,0.07) !important;
  color: rgba(0,0,0,0.7) !important;
}
html:not(.dark) .cat-pill-active {
  background: rgba(var(--kt-accent-rgb),0.15) !important;
  border-color: rgba(var(--kt-accent-rgb),0.6) !important;
  color: var(--kt-accent) !important;
}

/* Preset quick-select chips */
html:not(.dark) .preset-chip {
  border-color: rgba(0,0,0,0.2) !important;
  background: rgba(0,0,0,0.07) !important;
  color: rgba(0,0,0,0.7) !important;
}
html:not(.dark) .preset-chip-active {
  background: rgba(var(--kt-accent-rgb),0.15) !important;
  border-color: var(--kt-accent) !important;
  color: var(--kt-accent) !important;
}

/* Snippet / example rows */
html:not(.dark) .snippet-row {
  background: rgba(0,0,0,0.06) !important;
  border-color: rgba(0,0,0,0.12) !important;
}

/* Module badge and strikethrough badge */
html:not(.dark) .badge.module {
  background: rgba(0,0,0,0.1) !important;
  color: rgba(0,0,0,0.65) !important;
  opacity: 1 !important;
}
html:not(.dark) .badge.ps-no {
  background: rgba(0,0,0,0.06) !important;
  opacity: 0.6 !important;
}

/* Cmdlet row hover + module badge */
html:not(.dark) .cmdlet-row:hover {
  background: rgba(0,0,0,0.07) !important;
  border-color: rgba(0,0,0,0.14) !important;
}
html:not(.dark) .cmdlet-row-badge {
  background: rgba(0,0,0,0.1) !important;
  color: rgba(0,0,0,0.6) !important;
}

/* Cmdlet description text: opacity:0.5 on dark bg = invisible on light */
html:not(.dark) .cmdlet-row-desc {
  opacity: 1 !important;
  color: #3a3f45 !important;
}
html:not(.dark) .cmdlet-empty {
  opacity: 1 !important;
  color: #666 !important;
}

/* Notes strip: warm amber is washed out on gray */
html:not(.dark) .notes-strip {
  color: #8a5a00 !important;
  border-color: rgba(180, 120, 0, 0.6) !important;
  background: rgba(180,120,0,0.08) !important;
}

/* Inline-opacity muted text: opacity on dark bg; solid color on light */
html:not(.dark) .ps-muted {
  opacity: 1 !important;
  color: #4a5058 !important;
}
html:not(.dark) .ps-section-label {
  opacity: 1 !important;
  color: #5a6370 !important;
}

/* ══════════════════════════════════════════════════════════════
   LIGHT MODE: kt-pill, kt-tag, kt-alert, kt-section-label
   ══════════════════════════════════════════════════════════════ */

html:not(.dark) .kt-pill-row {
  border-color: rgba(var(--kt-accent-rgb),0.30) !important;
  background: rgba(0, 0, 0, 0.04) !important;
}

@media (max-width: 640px) {
  html:not(.dark) .kt-pill-row {
    background: transparent !important;
    border: none !important;
  }
}
html:not(.dark) .kt-pill {
  border-right-color: rgba(0, 0, 0, 0.12) !important;
  color: rgba(0, 0, 0, 0.55) !important;
}
/* Standalone pill (not in a row): needs its own visible border */
html:not(.dark) .kt-pill:not(.kt-pill-row .kt-pill) {
  border: 1px solid rgba(var(--kt-accent-rgb),0.40) !important;
  border-radius: 5px !important;
  background: rgba(var(--kt-accent-rgb),0.06) !important;
}
html:not(.dark) .kt-pill-active:not(.kt-pill-row .kt-pill-active) {
  border-color: rgba(var(--kt-accent-rgb),0.65) !important;
  background: rgba(var(--kt-accent-rgb),0.15) !important;
}
html:not(.dark) .kt-pill:hover {
  background: rgba(var(--kt-accent-rgb),0.10) !important;
  color: var(--kt-accent) !important;
}
html:not(.dark) .kt-pill-active {
  background: rgba(var(--kt-accent-rgb),0.15) !important;
  color: var(--kt-accent-2) !important;
}

html:not(.dark) .kt-tag-default {
  background:   rgba(0, 0, 0, 0.06);
  border-color: rgba(0, 0, 0, 0.15);
  color:        rgba(0, 0, 0, 0.50);
}
html:not(.dark) .kt-tag-success { color: var(--kt-accent); }
html:not(.dark) .kt-tag-warning { color: #92600a; }
html:not(.dark) .kt-tag-error   { color: #b91c1c; }
html:not(.dark) .kt-tag-info    { color: #1d5fa8; }

html:not(.dark) .kt-section-label { color: rgba(0, 0, 0, 0.45); }

html:not(.dark) .kt-alert-info {
  color: rgba(0, 0, 0, 0.65);
  background: rgba(var(--kt-accent-rgb),0.08);
}

/* ══════════════════════════════════════════════════════════════
   LIGHT MODE: Tool-specific terminal card text
   html:not(.dark) prefix gives (0,2,1) specificity, beating
   scoped [data-v-xxx].class (0,2,0).
   ══════════════════════════════════════════════════════════════ */

/* ── Domain Lookup ── */
html:not(.dark) .whois-terminal-title { color: var(--kt-accent) !important; }
html:not(.dark) .whois-prompt       { color: rgba(var(--kt-accent-rgb),0.55) !important; }
html:not(.dark) .whois-label        { color: rgba(0, 0, 0, 0.50) !important; }
html:not(.dark) .whois-body-text    { color: rgba(0, 0, 0, 0.55) !important; }
html:not(.dark) .whois-record-block { color: rgba(0, 0, 0, 0.75) !important; }
html:not(.dark) .whois-record-row .whois-value { color: rgba(0, 0, 0, 0.75) !important; }
html:not(.dark) .whois-status-desc  { color: rgba(0, 0, 0, 0.40) !important; }
html:not(.dark) .whois-contact-role { color: rgba(0, 0, 0, 0.35) !important; background: rgba(0,0,0,0.03) !important; }
html:not(.dark) .whois-remark-title { color: rgba(0, 0, 0, 0.50) !important; }
html:not(.dark) .whois-remark-line  { color: rgba(0, 0, 0, 0.40) !important; }

/* ── Exchange NDR Lookup ── */
html:not(.dark) .ndr-name           { color: rgba(0, 0, 0, 0.88) !important; }
html:not(.dark) .ndr-description    { color: rgba(0, 0, 0, 0.60) !important; }
html:not(.dark) .ndr-kv-label       { color: rgba(0, 0, 0, 0.45) !important; }
html:not(.dark) .ndr-kv-value       { color: rgba(0, 0, 0, 0.75) !important; }
html:not(.dark) .ndr-kv-fix         { color: var(--kt-accent) !important; }
html:not(.dark) .ndr-kv-block       { border-color: rgba(0, 0, 0, 0.10) !important; }
html:not(.dark) .ndr-sev-default    { background: rgba(0,0,0,0.05) !important; color: rgba(0,0,0,0.50) !important; border-color: rgba(0,0,0,0.12) !important; }
html:not(.dark) .ndr-sev-error      { color: #b91c1c !important; }

/* ── Category headers (between card groups): all tools ── */
html:not(.dark) .ndr-category-header,
html:not(.dark) .hsc-category-header,
html:not(.dark) .wec-category-header,
html:not(.dark) .wel-category-header,
html:not(.dark) .sku-category-header { color: var(--kt-accent) !important; border-bottom-color: rgba(var(--kt-accent-rgb), 0.25) !important; }

/* ── Group Policy Reference ── */
html:not(.dark) .gpr-name           { color: rgba(0, 0, 0, 0.88) !important; }
html:not(.dark) .gpr-path           { color: rgba(0, 0, 0, 0.60) !important; }
html:not(.dark) .gpr-kv-label       { color: rgba(0, 0, 0, 0.45) !important; }
html:not(.dark) .gpr-kv-value       { color: rgba(0, 0, 0, 0.80) !important; }
html:not(.dark) .gpr-kv-block       { border-color: rgba(0, 0, 0, 0.10) !important; }
html:not(.dark) .gpr-registry       { color: #007a8a !important; background: rgba(0,122,138,0.06) !important; border-color: rgba(0,122,138,0.25) !important; }
html:not(.dark) .gpr-sev-default    { background: rgba(0,0,0,0.05) !important; color: rgba(0,0,0,0.50) !important; border-color: rgba(0,0,0,0.12) !important; }
html:not(.dark) .gpr-sev-error      { color: #b91c1c !important; }

/* ── Windows Event Lookup ── */
html:not(.dark) .wel-name           { color: rgba(0, 0, 0, 0.88) !important; }
html:not(.dark) .wel-desc           { color: rgba(0, 0, 0, 0.58) !important; border-top-color: rgba(0,0,0,0.08) !important; }

/* ── Windows Error Codes ── */
html:not(.dark) .wec-name           { color: rgba(0, 0, 0, 0.88) !important; }
html:not(.dark) .wec-decimal        { color: rgba(0, 0, 0, 0.40) !important; }
html:not(.dark) .wec-desc           { color: rgba(0, 0, 0, 0.58) !important; border-top-color: rgba(0,0,0,0.08) !important; }
html:not(.dark) .wec-sev-default    { background: rgba(0,0,0,0.05) !important; color: rgba(0,0,0,0.50) !important; border-color: rgba(0,0,0,0.12) !important; }
html:not(.dark) .wec-sev-error      { color: #b91c1c !important; }

/* ── HTTP Status Codes ── */
html:not(.dark) .hsc-name           { color: rgba(0, 0, 0, 0.88) !important; }
html:not(.dark) .hsc-desc           { color: rgba(0, 0, 0, 0.58) !important; border-top-color: rgba(0,0,0,0.08) !important; }

/* ── Port Protocol Reference ── */
html:not(.dark) .ppr-seg-btn        { color: rgba(0, 0, 0, 0.55) !important; }
html:not(.dark) .ppr-seg-btn:hover  { color: rgba(0, 0, 0, 0.80) !important; background: rgba(var(--kt-accent-rgb),0.08) !important; }
html:not(.dark) .ppr-category       { color: rgba(0, 0, 0, 0.38) !important; }
html:not(.dark) .ppr-service        { color: rgba(0, 0, 0, 0.88) !important; }
html:not(.dark) .ppr-desc           { color: rgba(0, 0, 0, 0.58) !important; border-top-color: rgba(0,0,0,0.08) !important; }
html:not(.dark) .ppr-proto-both     { background: rgba(0,0,0,0.05) !important; color: rgba(0,0,0,0.50) !important; border-color: rgba(0,0,0,0.12) !important; }
/* Dangerous button stays amber in both modes: override the systemic green btn rule */
html:not(.dark) .ppr-dangerous-btn              { color: rgba(180, 130, 0, 0.75) !important; border-color: rgba(234, 179, 8, 0.35) !important; }
html:not(.dark) .ppr-dangerous-btn:hover        { color: #b45309 !important; border-color: rgba(234, 179, 8, 0.55) !important; background: rgba(234, 179, 8, 0.08) !important; }
html:not(.dark) .ppr-dangerous-btn-active       { color: #b45309 !important; border-color: rgba(234, 179, 8, 0.65) !important; background: rgba(234, 179, 8, 0.14) !important; }
.ppr-dangerous-btn                              { color: rgba(234, 179, 8, 0.65) !important; border-color: rgba(234, 179, 8, 0.30) !important; }
.ppr-dangerous-btn:hover                        { color: #ca8a04 !important; border-color: rgba(234, 179, 8, 0.55) !important; background: rgba(234, 179, 8, 0.08) !important; }
.ppr-dangerous-btn-active                       { color: #ca8a04 !important; border-color: rgba(234, 179, 8, 0.65) !important; background: rgba(234, 179, 8, 0.14) !important; }

/* ── M365 SKU Decoder ── */
html:not(.dark) .sku-name           { color: rgba(0, 0, 0, 0.88) !important; }
html:not(.dark) .sku-desc           { color: rgba(0, 0, 0, 0.55) !important; }
html:not(.dark) .sku-tier-default   { background: rgba(0,0,0,0.05) !important; color: rgba(0,0,0,0.50) !important; border-color: rgba(0,0,0,0.12) !important; }

/* ── Killer Scripts ── */
html:not(.dark) .ks-info            { background: rgba(180, 145, 0, 0.10) !important; border-color: rgba(100, 78, 0, 0.75) !important; color: rgba(0, 0, 0, 0.72) !important; }
html:not(.dark) .ks-info-cmd        { color: var(--kt-accent) !important; }
html:not(.dark) .ks-info-dl         { color: rgba(0, 0, 0, 0.55) !important; }
html:not(.dark) .ks-name            { color: rgba(0, 0, 0, 0.88) !important; }
html:not(.dark) .ks-desc            { color: rgba(0, 0, 0, 0.60) !important; }
html:not(.dark) .ks-btn-dl          { color: rgba(0, 0, 0, 0.45) !important; }
html:not(.dark) .ks-btn-dl:hover    { background: rgba(0,0,0,0.06) !important; color: rgba(0,0,0,0.70) !important; }

/* ── c-input-text (NaiveUI wrapper): global light mode fix ── */
html:not(.dark) .c-input-text .input-wrapper         { background-color: #f2f2f2 !important; border-color: rgba(0, 0, 0, 0.20) !important; box-shadow: none !important; }
html:not(.dark) .c-input-text .input-wrapper:hover   { border-color: rgba(var(--kt-accent-rgb),0.45) !important; }
html:not(.dark) .c-input-text .input-wrapper:focus-within { border-color: rgba(var(--kt-accent-rgb),0.70) !important; box-shadow: none !important; }

/* ── PowerShell Builder ── */
html:not(.dark) .ps-panel-title      { color: var(--kt-accent) !important; }
html:not(.dark) .ps-panel-body       { color: rgba(0, 0, 0, 0.80) !important; }
html:not(.dark) .command-block       { background: var(--kt-chrome) !important; border-color: rgba(var(--kt-accent-rgb),0.25) !important; }
html:not(.dark) .notes-strip         { color: rgba(0, 0, 0, 0.72) !important; }
html:not(.dark) .badge.module        { color: rgba(0, 0, 0, 0.55) !important; opacity: 1 !important; }
html:not(.dark) .badge.ps-no         { opacity: 0.5 !important; }
html:not(.dark) .ps-panel-body .c-input-text .input-wrapper         { background-color: #f2f2f2 !important; border-color: rgba(var(--kt-accent-rgb),0.30) !important; }
html:not(.dark) .ps-panel-body .c-input-text .input-wrapper:hover   { border-color: rgba(var(--kt-accent-rgb),0.55) !important; }
html:not(.dark) .ps-panel-body .c-input-text .input-wrapper:focus-within { background-color: #f2f2f2 !important; border-color: rgba(var(--kt-accent-rgb),0.70) !important; }

/* ── CVE Lookup: custom dropdowns ── */
html:not(.dark) .cv-trigger         { background: #f2f2f2 !important; border-color: rgba(var(--kt-accent-rgb),0.30) !important; color: rgba(0, 0, 0, 0.80) !important; }
html:not(.dark) .cv-trigger:hover,
html:not(.dark) .cv-dropdown:focus-within .cv-trigger { border-color: rgba(var(--kt-accent-rgb),0.65) !important; }
html:not(.dark) .cv-placeholder     { color: rgba(0, 0, 0, 0.35) !important; }
html:not(.dark) .cv-chevron         { color: rgba(var(--kt-accent-rgb),0.70) !important; }
html:not(.dark) .cv-clear           { color: rgba(0, 0, 0, 0.35) !important; }
html:not(.dark) .cv-clear:hover     { color: rgba(0, 0, 0, 0.65) !important; }
html:not(.dark) .cv-menu            { background: var(--kt-modal) !important; border-color: rgba(var(--kt-accent-rgb),0.35) !important; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18) !important; }
html:not(.dark) .cv-item            { color: rgba(0, 0, 0, 0.65) !important; border-bottom-color: rgba(0, 0, 0, 0.07) !important; }
html:not(.dark) .cv-item:hover      { background: rgba(var(--kt-accent-rgb),0.10) !important; color: rgba(0, 0, 0, 0.90) !important; }
html:not(.dark) .cv-item-active     { color: var(--kt-accent) !important; background: rgba(var(--kt-accent-rgb),0.10) !important; }

/* ── CVE Lookup ── */
html:not(.dark) .cve-card-id        { color: var(--kt-accent) !important; }
html:not(.dark) .cve-bar-title      { color: rgba(0, 0, 0, 0.38) !important; }
html:not(.dark) .cve-meta-label     { color: rgba(0, 0, 0, 0.50) !important; }
html:not(.dark) .cve-meta-val       { color: rgba(0, 0, 0, 0.80) !important; }
html:not(.dark) .cve-meta-sep       { color: rgba(0, 0, 0, 0.25) !important; }
html:not(.dark) .cve-desc           { color: rgba(0, 0, 0, 0.85) !important; }
html:not(.dark) .cve-section-label  { color: rgba(0, 0, 0, 0.45) !important; }
html:not(.dark) .cve-metric-label   { color: rgba(0, 0, 0, 0.50) !important; }
html:not(.dark) .cve-score-default  { color: rgba(0,0,0,0.50) !important; border-color: rgba(0,0,0,0.15) !important; }
html:not(.dark) .cve-dot-default    { background: rgba(0,0,0,0.20) !important; }

/* ══════════════════════════════════════════════════════════════
   MOBILE: Card grids: minmax(420px) overflows narrow viewports.
   !important beats non-!important scoped grid-template-columns.
   ══════════════════════════════════════════════════════════════ */
@media (max-width: 520px) {
  .ndr-grid,
  .gpr-grid,
  .wec-grid,
  .hsc-grid {
    grid-template-columns: 1fr !important;
  }
}

/* ── Killer App landing pages (KillerPDF, KillerFind, KillerScan) ── */
html:not(.dark) .kapp-subtitle  { color: rgba(0, 0, 0, 0.55) !important; }
html:not(.dark) .kapp-sha256    { color: rgba(0, 0, 0, 0.50) !important; }
html:not(.dark) .kapp-version   { background: #d0d0d0 !important; border-color: rgba(var(--kt-accent-rgb),0.35) !important; }
html:not(.dark) .kapp-gh-link   { background: #d8d8d8 !important; color: rgba(0, 0, 0, 0.75) !important; }

/* ── Email Record Generator ── */
html:not(.dark) .erg-tab         { background: rgba(0, 0, 0, 0.08) !important; border-color: rgba(0, 0, 0, 0.18) !important; color: rgba(0, 0, 0, 0.45) !important; }
html:not(.dark) .erg-tab:hover   { background: rgba(0, 0, 0, 0.12) !important; border-color: rgba(var(--kt-accent-rgb),0.40) !important; color: rgba(0, 0, 0, 0.70) !important; }
html:not(.dark) .erg-tab-active  { background: rgba(var(--kt-accent-rgb),0.18) !important; border-color: rgba(var(--kt-accent-rgb),0.65) !important; }
html:not(.dark) .erg-pill        { border-color: rgba(var(--kt-accent-rgb),0.20) !important; background: rgba(var(--kt-accent-rgb),0.04) !important; }
html:not(.dark) .erg-pill:hover  { color: var(--kt-accent) !important; border-color: rgba(var(--kt-accent-rgb),0.45) !important; background: rgba(var(--kt-accent-rgb),0.10) !important; }
html:not(.dark) .erg-pill-active { background: rgba(var(--kt-accent-rgb),0.16) !important; border-color: rgba(var(--kt-accent-rgb),0.55) !important; }
/* Record output text: should be dark green, not gray */
html:not(.dark) .erg-record-text  { color: var(--kt-accent) !important; }
html:not(.dark) .erg-record-label { color: rgba(var(--kt-accent-rgb),0.65) !important; }
html:not(.dark) .erg-copy-hint    { color: rgba(var(--kt-accent-rgb),0.55) !important; }
html:not(.dark) .erg-dd-caret     { color: rgba(var(--kt-accent-rgb),0.70) !important; }
html:not(.dark) .erg-slider-hint  { color: rgba(0, 0, 0, 0.40) !important; }
html:not(.dark) .erg-input::placeholder { color: rgba(0, 0, 0, 0.28) !important; }
html:not(.dark) .erg-warn         { color: #92600a !important; }

/* ── Meta Tag Generator: syntax highlight in light mode ── */
html:not(.dark) .mg-pre           { color: rgba(0, 0, 0, 0.75) !important; }
html:not(.dark) .hl-comment       { color: rgba(0, 0, 0, 0.38) !important; font-style: italic; }
html:not(.dark) .hl-tag           { color: rgba(0, 0, 0, 0.60) !important; }
html:not(.dark) .hl-attr          { color: #92600a !important; }
html:not(.dark) .hl-value         { color: var(--kt-accent) !important; }

/* ── Email Header Parser: classes not caught by the broad *-terminal rule ── */
/* .ehp-auth-entry has its own #0a0a0c !important bg: needs explicit override */
html:not(.dark) .ehp-auth-entry     { background: var(--kt-term-bg) !important; }
html:not(.dark) .ehp-auth-grid      { background: rgba(var(--kt-accent-rgb),0.10) !important; }
/* Green accent elements inside terminals need !important to survive the broad * rule */
html:not(.dark) .ehp-hop-key        { color: var(--kt-accent) !important; }
html:not(.dark) .ehp-hop-num        { color: rgba(var(--kt-accent-rgb),0.70) !important; }
html:not(.dark) .ehp-section-header { color: var(--kt-accent) !important; }
/* Dim elements */
html:not(.dark) .ehp-hop-ip         { color: rgba(0, 0, 0, 0.45) !important; }
html:not(.dark) .ehp-hop-ts         { color: rgba(0, 0, 0, 0.42) !important; }
html:not(.dark) .ehp-hop-delay      { color: rgba(0, 0, 0, 0.38) !important; }
html:not(.dark) .ehp-auth-detail    { color: rgba(0, 0, 0, 0.70) !important; }

/* ─────────────────────────────────────────────────────────────────────────────
   Migrated from public/killer-tools-overrides.css
   ───────────────────────────────────────────────────────────────────────────── */

/* --- hide social links, buy me coffee, info button, toolbar circle buttons --- */
.support-button,
a[href*="twitter.com"],
.c-button.round.support-button,
.i-mdi-github,
.i-mdi-twitter,
.i-mdi-information-outline,
.i-mdi-information,
a.c-button.circle:not([aria-label="Toggle menu"]):not([aria-label="Toggle dark/light mode"]):not([aria-label="killer-tools GitHub repository"]):not([aria-label="About"]):not([aria-label="Killer Tools for Android - join the beta"]):not([aria-label="KillerTools MCP"]):not(.locale-selector):not(.keep-circle),
.c-button.circle:not([aria-label="Toggle menu"]):not([aria-label="Toggle dark/light mode"]):not([aria-label="killer-tools GitHub repository"]):not([aria-label="About"]):not([aria-label="Killer Tools for Android - join the beta"]):not([aria-label="KillerTools MCP"]):not(.locale-selector):not(.keep-circle) {
  display: none !important;
}

/* --- hide sidebar hero elements --- */
.hero-wrapper svg,
.hero-wrapper .title,
.hero-wrapper .subtitle,
.hero-wrapper .divider,
.hero-wrapper .text-wrapper,
.sider-content::before,
.n-layout-sider .n-scrollbar-rail {
  display: none !important;
}

/* --- sidebar layout ---
   (the old -170px pull-up compensated for the removed 160px hero padding;
   the Grunge logo block is normal flow now, so no offset games) */
.sider-content {
  margin-top: 0 !important;
  position: relative;
}

/* First category header (Killer Apps): a little air below the logo block.
   Was -12px, tucked up under the wordmark's trailing space; with the Killer
   Apps section leading the list it needs to breathe instead. This rule is
   !important and wins over anything in CollapsibleToolMenu - change the gap
   HERE, nowhere else. */
.sider-content > div:first-of-type > div:first-child {
  margin-top: -1px !important;
}
/* Remaining category headers keep their normal separation. */
.sider-content > div:not(:first-of-type) > div:first-child {
  margin-top: 10px !important;
}

.logo-click-target {
  display: block;
  position: absolute;
  top: 0;
  left: 0;
  width: 240px;
  height: 72px;
  z-index: 100;
  cursor: pointer;
}

/* Legacy .sider-logo sizing/margins removed: the Grunge wordmark block in
   base.layout.vue owns its own 57px chrome band now, and the light-mode
   brightness filter would wrongly dim the dedicated light wordmark PNG. */
.sider-logo {
  cursor: pointer;
}

.menu-wrapper {
  margin-bottom: 0 !important;
}

div:first-child > .menu-wrapper .n-menu-item-content {
  padding-left: 32px !important;
}

.n-layout-sider,
.sider-content {
  overflow-x: hidden !important;
}

body {
  overflow-x: hidden !important;
}

/* --- Family bevel on accent headings (KillerUI AccentShadow/HeadingAccent):
   raised lettering in the heading's own color replaces the dark text stroke.
   High Contrast (forced colors) drops it, as the apps do. --- */
.kt-bevel-defs {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
}
html .tc-title,
html .home-newest,
html .home-all-tools,
html .cat-name,
html .tool-title-compact,
html .kt-terminal-bar-title[class],
html [class*="-terminal-bar-title"][class],
html [class*="-terminal-title"][class]:not([class*="-sub"]) {
  text-shadow: none !important;
  filter: url('#kt-bevel');
}
@media (forced-colors: active) {
  html .tc-title,
  html .home-newest,
  html .home-all-tools,
  html .cat-name,
  html .tool-title-compact,
  html .kt-terminal-bar-title[class],
  html [class*="-terminal-bar-title"][class],
  html [class*="-terminal-title"][class]:not([class*="-sub"]) {
    filter: none;
  }
}

/* --- family grain (app recipe + per-theme GrainOpacity): content pane --- */
html.dark .n-layout {
  background-color: var(--kt-bg, #161616) !important;
  background-image: var(--kt-grain-img, url('/grain-a12.png')) !important;
  background-repeat: repeat !important;
  background-size: 256px 256px !important;
}

html:not(.dark) .n-layout {
  background-image: var(--kt-grain-img, url('/grain-a34.png')) !important;
  background-repeat: repeat !important;
  background-size: 256px 256px !important;
}

html.dark .n-layout-scroll-container {
  background-color: transparent !important;
}

/* ── Gutter wrapper (content-col): paints CHROME, not the pane tone.
   Must out-specify `html.dark .n-layout` above, which was leaking the
   lighter pane color into the 8px gutter around the rounded pane ── */
html.dark .n-layout.content-col,
html:not(.dark) .n-layout.content-col {
  background: var(--kt-grain-img, url('/grain-a12.png')) repeat, var(--kt-chrome-bg, var(--kt-chrome, #000000)) !important;
  background-size: 256px 256px, 100vw 100vh !important;
  background-attachment: scroll, fixed !important;
}

/* --- code output wrap --- */
.n-code pre,
.n-code code {
  white-space: pre-wrap !important;
  word-break: break-all;
}

/* --- restore wysiwyg editor toolbar buttons --- */
.editor-header .c-button.circle {
  display: inline-flex !important;
}

/* --- mobile fixes --- */
@media (max-width: 765px) {
  pre {
    max-width: 100%;
    overflow-x: auto !important;
    box-sizing: border-box;
  }

  .n-card,
  .c-card {
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
  }

  .n-input__textarea-el,
  .n-input__input-el {
    word-break: break-all;
    overflow-wrap: break-word;
  }

  .editor-header {
    flex-wrap: wrap;
  }
}

/* --- global scrollbar ---
   webkit-only: setting the standard scrollbar-width/scrollbar-color props
   makes Chromium IGNORE the ::-webkit rules and draw native arrows */

::-webkit-scrollbar { width: 8px; height: 8px; }
/* No arrow buttons on any scrollbar (family standard) */
::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--kt-accent) !important; border-radius: 4px; }
@supports not selector(::-webkit-scrollbar) {
  * { scrollbar-width: thin; scrollbar-color: var(--kt-accent) transparent; }
}
::-webkit-scrollbar-thumb:hover { background: var(--kt-accent); }

.n-input .n-input__textarea-el::-webkit-scrollbar,
.n-input .n-input__input-el::-webkit-scrollbar,
.n-scrollbar-rail::-webkit-scrollbar { width: 4px; }

.n-input .n-input__textarea-el::-webkit-scrollbar-thumb,
.n-scrollbar-rail::-webkit-scrollbar-thumb { background: rgba(var(--kt-accent-rgb), 0.33); border-radius: 4px; }

.custom-sidebar-scroll {
  display: block;
  position: relative;
}

.custom-sidebar-scroll::-webkit-scrollbar { width: 4px; }
.custom-sidebar-scroll::-webkit-scrollbar-track { background: transparent; }
.custom-sidebar-scroll::-webkit-scrollbar-thumb { background: rgba(var(--kt-accent-rgb), 0.33); border-radius: 4px; }
.custom-sidebar-scroll::-webkit-scrollbar-thumb:hover { background: var(--kt-accent); }

/* --- dark mode: increase text contrast --- */
html.dark .truncat { color: rgba(255, 255, 255, 0.88) !important; }

html.dark .c-card .line-clamp-2,
html.dark .n-card .line-clamp-2 { color: rgba(255, 255, 255, 0.50) !important; }

html.dark h3.text-neutral-400,
html.dark .text-neutral-400 { color: rgba(255, 255, 255, 0.60) !important; }

html.dark .n-input__input-el { color: rgba(255, 255, 255, 0.75) !important; }
html.dark .n-input__input-el::placeholder { color: rgba(255, 255, 255, 0.35) !important; }
html.dark .n-input .n-input__prefix,
html.dark .n-input .n-base-icon { color: rgba(255, 255, 255, 0.45) !important; }

/* --- card title: green on hover --- */
.c-card .truncat { transition: color 0.18s ease; }
html.dark .c-card:hover .truncat { color: var(--kt-accent) !important; }

/* --- dark mode: cards take the theme panel tone (was hardcoded #252525,
   fighting the naive Card override from themes.ts) --- */
html.dark .n-card,
html.dark .c-card { background-color: var(--kt-modal, #141414) !important; }

/* --- Home tool cards: landing info-card hover (lift + shadow + grain) --- */
.grid-wrapper .c-card {
  background-image: var(--kt-grain-img, url('/grain-a12.png')) !important;
  background-repeat: repeat !important;
  background-size: 256px 256px !important;
  transition: transform 0.12s, box-shadow 0.12s, border-color 0.5s !important;
}

.grid-wrapper a:hover .c-card {
  transform: translateY(-3px);
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.28);
}

html:not(.dark) .grid-wrapper a:hover .c-card {
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.14);
}

html.dark .n-layout-sider {
  background: var(--kt-grain-img, url('/grain-a12.png')) repeat, var(--kt-chrome-bg, var(--kt-chrome, #000000)) !important;
  background-size: 256px 256px, 100vw 100vh !important;
  background-attachment: scroll, fixed !important;
}

html.dark .sider-content { background-color: transparent !important; }

html.dark .n-menu-item-content--selected,
html.dark .n-menu-item-content--selected:hover {
  border-radius: 6px !important;
  margin: 0 8px !important;
  width: calc(100% - 16px) !important;
}

/* --- killer app landing pages --- */
html.dark .kapp-version {
  background: #1a1d22 !important;
  border-color: rgba(var(--kt-accent-rgb),0.25) !important;
}

html.dark .kapp-gh-link {
  background: #252525 !important;
  border-color: rgba(var(--kt-accent-rgb),0.5) !important;
  transition: background 0.15s, border-color 0.15s;
}

html.dark .kapp-gh-link:hover {
  background: #111111 !important;
  border-color: rgba(var(--kt-accent-rgb),0.9) !important;
}

html:not(.dark) .kapp-gh-link:hover {
  background: #c8c8c8 !important;
  border-color: rgba(var(--kt-accent-rgb),0.7) !important;
}

/* --- about page: dark mode contrast --- */
html.dark .app-desc,
html.dark .col-intro { color: rgba(255, 255, 255, 0.75) !important; }

html.dark .section-heading { color: rgba(255, 255, 255, 0.75) !important; }
html.dark .link-label { color: rgba(255, 255, 255, 0.65) !important; }

html.dark .killer-apps,
html.dark .links-bar,
html.dark .about-footer { color: rgba(255, 255, 255, 0.80) !important; }

/* --- tool header: unconstrain on desktop --- */
@media (min-width: 766px) {
  .tool-layout {
    max-width: none !important;
    padding: 0 32px;
  }
}

/* --- compact header visibility --- */
.tool-header-compact { opacity: 1 !important; }
/* (legacy 0.9rem/0.7-opacity title cap removed - the big killer-font page
   title is styled in tool.layout.vue) */
.tool-title-compact { opacity: 1 !important; }

/* --- hide compact header on KillerScan page --- */
body:has([href="/killer-scan"].router-link-active) .tool-header-compact { display: none !important; }

/* --- full-width tool overrides --- */
body:has([href="/killer-scan"].router-link-active) .tool-content-fullscreen > * { flex: 1 1 100% !important; max-width: 100%; }
body:has([href="/json-diff"].router-link-active) .tool-content-fullscreen > * { flex: 1 1 100% !important; max-width: 100% !important; width: 100% !important; }
body:has([href="/user-agent-parser"].router-link-active) .tool-content-fullscreen > * { flex: 1 1 100% !important; max-width: 100% !important; width: 100% !important; }
body:has([href="/url-parser"].router-link-active) .tool-content-fullscreen > * { flex: 1 1 100% !important; max-width: 100% !important; width: 100% !important; }
body:has([href="/otp-code-generator-and-validator"].router-link-active) .tool-content-fullscreen > * { flex: 1 1 100% !important; max-width: 100% !important; width: 100% !important; }
body:has([href="/ascii-word-art"].router-link-active) .tool-content-fullscreen > * { flex: 1 1 100% !important; max-width: 100% !important; width: 100% !important; }

/* --- Theme swap fade: active only while the style store holds kt-theme-fade
       on <html> (400ms), so normal hover/transform animations are unaffected --- */
html.kt-theme-fade *,
html.kt-theme-fade *::before,
html.kt-theme-fade *::after {
  transition:
    background-color 0.3s ease,
    border-color 0.3s ease,
    color 0.3s ease,
    fill 0.3s ease,
    stroke 0.3s ease,
    box-shadow 0.3s ease !important;
}

/* Theme swap via the View Transitions API: one composited page cross-fade
   (chrome + NaiveUI content together). kt-theme-fade above is the fallback. */
::view-transition-old(root),
::view-transition-new(root) {
  animation-duration: 0.3s;
  animation-timing-function: ease;
}
</style>
