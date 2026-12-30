<script setup lang="ts">
import { useHead } from '@unhead/vue';
import TextLines from '@/components/TextLines.vue';
import { picture } from '@/utils/px';
import { sentences } from '@/utils/sentences';

const { t, locale } = useI18n();

// The origin story has links in its middle sentence, so its lines are put together here.
const originStart = computed(() => sentences(t('pages.about.originPrefix'), locale.value));
const originEnd = computed(() => sentences(t('pages.about.originSuffix'), locale.value));

const aboutTitle = computed(() => `Killer Tools | ${t('metadata.aboutTitle')}`);
const aboutDescription = computed(() => t('metadata.aboutDescription'));
const aboutUrl = 'https://killertools.net/about';
useHead({
  title: aboutTitle,
  link: [{ rel: 'canonical', href: aboutUrl }],
  meta: [
    { name: 'description', content: aboutDescription },
    { property: 'og:title', content: aboutTitle },
    { property: 'og:description', content: aboutDescription },
    { property: 'og:url', content: aboutUrl },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:title', content: aboutTitle },
    { name: 'twitter:description', content: aboutDescription },
  ],
});
</script>

<!-- eslint-disable vue/singleline-html-element-content-newline, vue/multiline-html-element-content-newline -->
<template>
  <div class="about-wrapper">

    <!-- Row 1: terminal left, killer apps right -->
    <div class="about-main">

      <!-- Left column. A wrapper, not a bare card: the About card and the "Missing a tool"
           card both live here, and .about-main is a two-column grid - a third direct child
           would be laid out as a grid cell of its own and break the columns. -->
      <div class="about-left">

        <!-- Grunge card (family standard): dark grained surface, rounded, replaces the old terminal chrome -->
        <div class="g-card">
          <div class="terminal-body">
            <div class="prompt-line">
              <img class="site-icon" v-bind="picture('/app-icon-512.png', 44)" alt="">
              <h1 class="site-title killer-font">{{ t('pages.about.heading') }}</h1>
            </div>
            <p>
              <TextLines :text="t('pages.about.intro')" />
            </p>
            <p>
              <span v-for="line in originStart.slice(0, -1)" :key="line" class="line">{{ line }}</span>
              <span class="line">
                {{ originStart[originStart.length - 1] }}
                <a href="https://github.com/CorentinTh/it-tools" target="_blank" rel="noopener" style="white-space: nowrap">IT-Tools</a>
                {{ t('pages.about.originMid') }}
                <a href="https://github.com/CorentinTh" target="_blank" rel="noopener">Corentin Thomasset</a>
                {{ originEnd[0] }}
              </span>
              <span v-for="line in originEnd.slice(1)" :key="line" class="line">{{ line }}</span>
            </p>
            <p>
              <TextLines :text="t('pages.about.scriptsLibrary')" />
            </p>
            <TextLines class="about-list" list :text="t('pages.about.privacyBody')" />
            <p class="last">
              <span class="line">
                {{ t('pages.about.maintainedByPrefix') }}
                <a href="https://thekiller.net" target="_blank" rel="noopener">Steve the Killer</a>.
              </span>
              <span class="line">
                {{ t('pages.about.maintainedByMid') }}
                <a href="https://www.buymeacoffee.com/StevetheKiller" target="_blank" rel="noopener">{{ t('pages.about.buyMeCoffee') }}</a>
                {{ t('pages.about.maintainedBySuffix') }}
              </span>
            </p>
          </div>
        </div>

        <!-- Under the About card, not under Also try: the right column is the taller of the two,
           so hanging this off the left one evens the heights. -->
        <div class="about-footer g-card">
          <h2 class="also-heading killer-font">{{ t('pages.about.missingToolHeading') }}</h2>
          <p>
            {{ t('pages.about.issuesPrefix') }}
            <a href="https://github.com/SteveTheKiller/killer-tools-site/issues/new/choose" target="_blank" rel="noopener">{{ t('pages.about.issuesLinkText') }}</a>
            {{ t('pages.about.issuesSuffix') }}
          </p>
        </div>

      </div><!-- /.about-left -->

      <div class="killer-apps">
        <!-- Same cross-promo card as the app landing pages: "Also try..." in the
             family card-title face, cards on a grained Grunge surface -->
        <div class="g-card">
          <h2 class="also-heading killer-font">{{ t('pages.about.alsoTryHeading') }}</h2>
          <div class="app-cards">
            <a class="app-card" href="https://killerpdf.net" target="_blank" rel="noopener">
              <img class="app-icon" v-bind="picture('/brand/kp-icon.png', 66)" alt="KillerPDF">
              <span class="app-body">
                <img class="app-wm wm-dark" v-bind="picture('/brand/killerpdf-wordmark-dark.png', 50, 'h')" alt="KillerPDF">
                <img class="app-wm wm-light" v-bind="picture('/brand/killerpdf-wordmark-light.png', 50, 'h')" alt="KillerPDF">
                <span class="app-tag">{{ t('pages.about.tagKillerPdf') }}</span>
              </span>
            </a>
            <a class="app-card" href="https://killernotes.net" target="_blank" rel="noopener">
              <img class="app-icon" v-bind="picture('/brand/kn-icon.png', 66)" alt="KillerNotes">
              <span class="app-body">
                <img class="app-wm wm-dark" v-bind="picture('/brand/killernotes-wordmark-dark.png', 50, 'h')" alt="KillerNotes">
                <img class="app-wm wm-light" v-bind="picture('/brand/killernotes-wordmark-light.png', 50, 'h')" alt="KillerNotes">
                <span class="app-tag">{{ t('pages.about.tagKillerNotes') }}</span>
              </span>
            </a>
            <a class="app-card" href="https://killerscan.net" target="_blank" rel="noopener">
              <img class="app-icon" v-bind="picture('/brand/ks-icon.png', 66)" alt="KillerScan">
              <span class="app-body">
                <img class="app-wm wm-dark" v-bind="picture('/brand/killerscan-wordmark-dark.png', 50, 'h')" alt="KillerScan">
                <img class="app-wm wm-light" v-bind="picture('/brand/killerscan-wordmark-light.png', 50, 'h')" alt="KillerScan">
                <span class="app-tag">{{ t('pages.about.tagKillerScan') }}</span>
              </span>
            </a>
            <a class="app-card" href="https://killershell.net" target="_blank" rel="noopener">
              <img class="app-icon" v-bind="picture('/brand/ksh-icon.png', 66)" alt="KillerShell">
              <span class="app-body">
                <img class="app-wm wm-dark" v-bind="picture('/brand/killershell-wordmark-dark.png', 50, 'h')" alt="KillerShell">
                <img class="app-wm wm-light" v-bind="picture('/brand/killershell-wordmark-light.png', 50, 'h')" alt="KillerShell">
                <span class="app-tag">{{ t('pages.about.tagKillerShell') }}</span>
              </span>
            </a>
            <a class="app-card" href="https://killendar.net" target="_blank" rel="noopener">
              <img class="app-icon" v-bind="picture('/brand/kd-icon.png', 66)" alt="The Killendar">
              <span class="app-body">
                <img class="app-wm wm-dark" v-bind="picture('/brand/killendar-wordmark-dark.png', 50, 'h')" alt="The Killendar">
                <img class="app-wm wm-light" v-bind="picture('/brand/killendar-wordmark-light.png', 50, 'h')" alt="The Killendar">
                <span class="app-tag">{{ t('pages.about.tagKillendar') }}</span>
              </span>
            </a>
            <a class="app-card" href="https://killerbench.net" target="_blank" rel="noopener">
              <img class="app-icon" v-bind="picture('/brand/kb-icon.png', 66)" alt="KillerBench">
              <span class="app-body">
                <img class="app-wm wm-dark" v-bind="picture('/brand/killerbench-wordmark-dark.png', 50, 'h')" alt="KillerBench">
                <img class="app-wm wm-light" v-bind="picture('/brand/killerbench-wordmark-light.png', 50, 'h')" alt="KillerBench">
                <span class="app-tag">{{ t('pages.about.tagKillerBench') }}</span>
              </span>
            </a>
            <a class="app-card" href="https://killershot.net" target="_blank" rel="noopener">
              <img class="app-icon" v-bind="picture('/brand/kst-icon.png', 66)" alt="KillerShot">
              <span class="app-body">
                <img class="app-wm wm-dark" v-bind="picture('/brand/killershot-wordmark-dark.png', 50, 'h')" alt="KillerShot">
                <img class="app-wm wm-light" v-bind="picture('/brand/killershot-wordmark-light.png', 50, 'h')" alt="KillerShot">
                <span class="app-tag">{{ t('pages.about.tagKillerShot') }}</span>
              </span>
            </a>
          </div>
        </div>

      </div>

    </div>

    <!-- Row 2: full-width links card -->
    <div class="links-bar g-card">
      <h2 class="also-heading killer-font">{{ t('pages.about.linksHeading') }}</h2>
      <div class="links-row">
        <div class="link-group">
          <div class="link-label">{{ t('pages.about.linkLabelSite') }}</div>
          <a href="https://killertools.net" target="_blank" rel="noopener">killertools.net</a>
          <a href="https://thekiller.net" target="_blank" rel="noopener">thekiller.net</a>
        </div>
        <div class="link-divider" />
        <div class="link-group">
          <div class="link-label">{{ t('pages.about.linkLabelSource') }}</div>
          <a href="https://github.com/SteveTheKiller" target="_blank" rel="noopener">GitHub: SteveTheKiller</a>
          <a href="https://github.com/SteveTheKiller/killer-tools-site" target="_blank" rel="noopener">GitHub: killer-tools-site</a>
        </div>
        <div class="link-divider" />
        <div class="link-group">
          <div class="link-label">{{ t('pages.about.linkLabelIssues') }}</div>
          <a href="https://github.com/SteveTheKiller/killer-tools-site/issues/new/choose" target="_blank" rel="noopener">{{ t('pages.about.reportBug') }}</a>
          <a href="https://github.com/SteveTheKiller/killer-tools-site/issues/new/choose" target="_blank" rel="noopener">{{ t('pages.about.requestFeature') }}</a>
        </div>
        <div class="link-divider" />
        <div class="link-group">
          <div class="link-label">{{ t('pages.about.linkLabelSupport') }}</div>
          <a href="https://www.buymeacoffee.com/StevetheKiller" target="_blank" rel="noopener">{{ t('pages.about.buyMeCoffee') }}</a>
        </div>
        <div class="link-divider" />
        <div class="link-group">
          <div class="link-label">{{ t('pages.about.linkLabelBuiltOn') }}</div>
          <a href="https://vuejs.org" target="_blank" rel="noopener">Vue 3</a>
          <a href="https://www.naiveui.com" target="_blank" rel="noopener">Naive UI</a>
          <a href="https://vite.dev" target="_blank" rel="noopener">Vite</a>
          <a href="https://github.com/CorentinTh/it-tools" target="_blank" rel="noopener" style="white-space: nowrap">{{ t('pages.about.itToolsFork') }}</a>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
.about-wrapper {
  width: 100%;
  font-family: monospace;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 0;
}

/* Row 1 */
.about-main {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  align-items: start;
  padding-top: 12px;
}

@media (max-width: 892px) {
  .about-main { grid-template-columns: 1fr; }
}

/* ── Grunge (family) pieces: header faces + grained card surface ── */
.killer-font {
  font-family: var(--kt-font-card-title);
  font-weight: normal;
  letter-spacing: 0.5px;
}

.site-title.killer-font {
  font-family: var(--kt-font-page-title);
}

/* Family card recipe (kt-terminal language): near-black grained surface on
   --kt-modal, chrome border; on hover a full accent border and the lift */
.g-card {
  position: relative;
  overflow: hidden;
  background: var(--kt-modal, #0a0a0a) var(--kt-grain-img, url('/grain-a12.png')) repeat;
  background-size: 256px 256px;
  border: 1px solid var(--kt-chrome-border, #1f1f1f);
  border-radius: 6px;
  padding: 18px 24px 22px;
  transition: border-color 0.15s, box-shadow 0.12s, transform 0.12s;
}

.g-card:hover {
  /* Family pop: same lift as the kt-terminal cards */
  transform: translateY(-3px);
  border-color: var(--kt-accent);
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.28);
}

.also-heading {
  font-size: 20px;
  color: #e0e0e0;
  margin: 0 0 14px 0;
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);
}

.terminal-body {
  padding: 0;
  line-height: 1.65;
  color: rgba(255, 255, 255, 0.85);
}

.prompt-line {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 14px;
}

.site-icon {
  width: 44px;
  height: 44px;
  object-fit: contain;
  flex-shrink: 0;
  align-self: center;
}

.site-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--kt-accent);
  margin: 0;
  /* Family heading shadow: every theme except Light */
  text-shadow: 0 2px 5px rgba(0, 0, 0, 0.55), 0 1px 2px rgba(0, 0, 0, 0.5);
}

p { margin: 0 0 10px 0; }
p.last { margin-bottom: 0; }
.line { display: block; }
.line + .line { margin-top: 5px; }
.about-list { margin-bottom: 10px; line-height: 1.65; }

a { color: var(--kt-accent); text-decoration: none; transition: color 0.15s; }
a:hover { color: var(--kt-accent-2); text-decoration: underline; }

.section-heading {
  font-size: 11px;
  font-weight: 700;
  color: #999;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  margin: 0 0 10px 0;
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Killer apps column: landing-page style cross-promo cards (icon + wordmark + tagline) */
.killer-apps { padding-top: 2px; }

.app-cards { display: flex; flex-direction: column; gap: 10px; margin-top: 4px; }
.app-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  transition: background 0.15s;
}
.app-card:hover { background: color-mix(in srgb, var(--kt-accent) 10%, transparent); text-decoration: none; }
/* Family icon rule: the icon is a little taller than the wordmark and tagline block it
   sits beside, centered on it, with a gap of about a sixth of its height. */
.app-icon { width: 66px; height: 66px; border-radius: 9px; flex-shrink: 0; }
.app-body { display: flex; flex-direction: column; align-items: flex-start; flex: 1; min-width: 0; container-type: inline-size; }
/* Dark/light swap follows the site theme. The shared-window wordmarks (make-card-wordmarks.py)
   have empty canvas under the letters, so the tagline moves up into it. Only KillerPDF's long
   drip reaches the bottom, and it stops just above the tagline. At 50px the block is as tall as
   the icon. One height for every app keeps "Killer" the same size in all rows: where the widest
   wordmark, The Killendar (1327 x 260), doesn't fit at 50px, they all shrink to the height at
   which it does, but not below 34px. Only phones measure that with cqi. From 766px up the list is
   too narrow for 50px only where its two-column layout starts, so it grows there in steps. */
.app-wm { width: auto; height: auto; max-width: 100%; max-height: max(34px, min(50px, 19.59cqi)); margin: -1px 0 -3px; display: block; }
@media (min-width: 766px) { .app-wm { max-height: 50px; } }
@media (min-width: 892.02px) { .app-wm { max-height: 42px; } }
@media (min-width: 915px) { .app-wm { max-height: 45px; } }
@media (min-width: 965px) { .app-wm { max-height: 50px; } }
.app-wm.wm-light { display: none; }
html:not(.dark) .app-wm.wm-dark { display: none; }
html:not(.dark) .app-wm.wm-light { display: block; }
.app-tag { font-size: 12.5px; color: #999; }

/* Row 2: links card (surface comes from .g-card) */
.links-bar {
  margin-top: 24px;
}

.links-row {
  display: flex;
  flex-wrap: nowrap;
  align-items: flex-start;
  gap: 0;
}

.link-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 0 28px 0 0;
  min-width: 0;
}

.link-divider {
  width: 1px;
  flex-shrink: 0;
  background: color-mix(in srgb, var(--kt-accent) 13%, transparent);
  align-self: stretch;
  margin: 0 28px 0 0;
}

.link-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: #888;
  margin-bottom: 2px;
  white-space: nowrap;
}

.link-group a { font-size: 12px; white-space: nowrap; }

@media (max-width: 892px) {
  .links-row {
    display: grid;
    /* Each column is as wide as its longest link, and links wrap when a phone is too narrow for both */
    grid-template-columns: auto auto;
    gap: 16px;
  }
  .link-divider { display: none; }
  .link-group { padding: 0; }
  .link-group a { white-space: normal; }
}

/* Row 3: footer card */
.about-footer {
  margin-top: 24px;
}
.about-footer p { margin: 0; }

/* ── Light mode overrides ────────────────────────────────────────────────── */

/* Light mode: the card surface adapts through the theme vars (--kt-modal,
   --kt-grain-img, --kt-chrome-border), matching kt-terminal behavior */
html:not(.dark) .g-card:hover {
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.14);
}
html:not(.dark) .also-heading { color: #1a1a1a; text-shadow: none; }
html:not(.dark) .terminal-body  { color: rgba(0, 0, 0, 0.75); }
html:not(.dark) .terminal-body a { color: var(--kt-accent); }
html:not(.dark) .terminal-body a:hover { color: var(--kt-accent-2); }
html:not(.dark) .site-title { color: var(--kt-accent); text-shadow: none; }

/* Killer apps column */
html:not(.dark) .section-heading { color: rgba(0, 0, 0, 0.45); }
html:not(.dark) .app-tag  { color: rgba(0, 0, 0, 0.55); }
html:not(.dark) .app-card:hover { background: color-mix(in srgb, var(--kt-accent) 10%, transparent); }

/* Links card */
html:not(.dark) .link-divider  { background: color-mix(in srgb, var(--kt-accent) 18%, transparent); }
html:not(.dark) .link-label    { color: rgba(0, 0, 0, 0.42); }
html:not(.dark) a              { color: var(--kt-accent); }
html:not(.dark) a:hover        { color: var(--kt-accent-2); }
html:not(.dark) .link-group a  { color: var(--kt-accent); }
html:not(.dark) .link-group a:hover { color: var(--kt-accent-2); }
</style>
