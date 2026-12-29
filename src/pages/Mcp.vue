<script setup lang="ts">
import { useHead } from '@unhead/vue';
import { useI18n } from 'vue-i18n';
import AppIcons from '@/components/AppIcons.vue';
import CommandRows from '@/components/CommandRows.vue';
import PageTop from '@/components/PageTop.vue';
import TextLines from '@/components/TextLines.vue';
import { useHashScroll } from '@/composable/hashScroll';
import { linuxOf } from '@/utils/linuxSystem';
import { picture } from '@/utils/px';
import { sentences } from '@/utils/sentences';
import { windowsLine } from '@/utils/setupFile';
import { setupForLinux } from '@/utils/setupForLinux';
import { toolCounts } from '@/utils/toolCounts';

const endpoint = 'https://mcp.killertools.net';
const codexCommand = `codex mcp add killertools --url ${endpoint}`;
const claudeCodeCommand = `claude mcp add --transport http killertools ${endpoint}`;
const windowsRows = [
  { name: 'WinGet', text: 'WinGet', command: 'winget install killermcp' },
  { name: 'Chocolatey', text: 'Chocolatey', command: 'choco install killermcp' },
];
const linuxBase = 'https://github.com/SteveTheKiller/KillerMCP/releases/latest/download';
// Starts the newest file and says so (public/setup/download). #killermcp is the Windows file with KillerMCP ticked.
const setupDownload = 'https://killertools.net/setup/download';
const arrow = 'M11 4h2v7h3l-4 5-4-5h3V4zM5 18h14v2H5z';
const linuxPackages = [
  { id: 'deb', name: '.deb', file: 'KillerSetup-linux-amd64.deb' },
  { id: 'rpm', name: '.rpm', file: 'KillerSetup-linux-x86_64.rpm' },
];
const linuxRows = [
  { name: 'apt', text: 'Ubuntu, Debian', command: 'sudo apt install ./KillerSetup-linux-amd64.deb' },
  { name: 'dnf', text: 'Fedora', command: 'sudo dnf install ./KillerSetup-linux-x86_64.rpm' },
];
const cursorInstallUrl = `cursor://anysphere.cursor-deeplink/mcp/install?name=killertools&config=${encodeURIComponent(btoa(JSON.stringify({ url: endpoint })))}`;
const vscodeInstallUrl = `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: 'killertools', type: 'http', url: endpoint }))}`;
const { t, te, locale } = useI18n();
const route = useRoute();
useHashScroll();
const counts = computed(() => toolCounts(locale.value));
const sentence = (key: string, at: number) => sentences(t(key, counts.value), locale.value)[at];

const linux = linuxOf(navigator.userAgent);
const linuxPackage = linuxPackages[['fedora', 'opensuse'].includes(linux) ? 1 : 0];
const windowsDownload = `${setupDownload}#killermcp`;
const mainDownload = linux ? `${setupDownload}#${linuxPackage.id}` : windowsDownload;

// Two facts about the version for the visitor's system.
const facts = computed(() => [
  linux ? t('pages.mcp.linux.s3Body') : sentence('pages.mcp.cov.installedBody', 0),
  linux ? t('pages.mcp.setup.pickBody') : t('pages.mcp.steps.s2Body'),
]);

const copyStatus = ref('');
const installerRelease = ref<{
  version: string
  size: string
  downloadUrl: string
  releaseUrl: string
} | null>(null);
const installerDownloadUrl = computed(() => installerRelease.value?.downloadUrl ?? 'https://github.com/SteveTheKiller/KillerMCP/releases/latest/download/KillerMCP-Setup.exe');
const installerReleaseUrl = computed(() => installerRelease.value?.releaseUrl ?? 'https://github.com/SteveTheKiller/KillerMCP/releases/latest');
const installerOpenSourceText = computed(() => t('pages.mcp.oss.p2').replace(/\s?v0\.1\.1/, installerRelease.value ? ` v${installerRelease.value.version}` : ''));

onMounted(async () => {
  try {
    const response = await fetch('/api/killermcp-release');
    if (!response.ok) {
      return;
    }

    const release = await response.json();
    const asset = release.assets?.find((item: { name: string }) => item.name === 'KillerMCP-Setup.exe');
    if (!/^v\d+\.\d+\.\d+$/.test(release.tag_name) || !asset || !Number.isFinite(asset.size) || asset.size <= 0) {
      return;
    }

    installerRelease.value = {
      version: release.tag_name.slice(1),
      size: `${(asset.size / 1024 / 1024).toFixed(1)} MiB`,
      downloadUrl: asset.browser_download_url,
      releaseUrl: `https://github.com/SteveTheKiller/KillerMCP/releases/tag/${release.tag_name}`,
    };
  }
  catch {
    // The latest download remains available when GitHub's API is unavailable.
  }
});

function copyWithSelection(value: string) {
  const input = document.createElement('textarea');
  input.value = value;
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  input.select();
  try {
    return document.execCommand('copy');
  }
  catch {
    return false;
  }
  finally {
    input.remove();
  }
}

async function copyText(value: string, label: string) {
  copyStatus.value = t('pages.mcp.copy.copying');
  try {
    await navigator.clipboard.writeText(value);
    copyStatus.value = t('pages.mcp.copy.copied', { label });
    return true;
  }
  catch {
    const copied = copyWithSelection(value);
    copyStatus.value = copied ? t('pages.mcp.copy.copied', { label }) : t('pages.mcp.copy.failed', { value });
    return copied;
  }
}

async function copyAndOpenClaude() {
  const copiedNow = copyWithSelection(endpoint);
  const copyPromise = copiedNow ? Promise.resolve(true) : copyText(endpoint, t('pages.mcp.labels.serverUrl'));
  const claudeTab = window.open('about:blank', '_blank');
  if (await copyPromise) {
    copyStatus.value = t('pages.mcp.copy.copied', { label: t('pages.mcp.labels.serverUrl') });
    if (claudeTab) {
      claudeTab.opener = null;
      claudeTab.location.replace('https://claude.ai/customize/connectors');
    }
    else {
      copyStatus.value = t('pages.mcp.copy.popups');
    }
  }
  else {
    claudeTab?.close();
  }
}

const apps = [
  { name: 'KillerPDF', icon: 'kp-icon.png', url: 'https://killerpdf.net/mcp', keys: ['pdf1', 'pdf3'] },
  { name: 'KillerNotes', icon: 'kn-icon.png', url: 'https://killernotes.net/mcp', keys: ['notes1', 'notes2'] },
  { name: 'KillerScan', icon: 'ks-icon.png', url: 'https://killerscan.net/mcp', keys: ['scan2', 'scan3'] },
  { name: 'KillerShell', icon: 'ksh-icon.png', url: 'https://killershell.net/mcp', keys: ['shell1', 'shell2'] },
  { name: 'The Killendar', icon: 'kd-icon.png', url: 'https://killendar.net/mcp', keys: ['calendar1', 'calendar2'], note: 'killendarNote' },
  { name: 'KillerBench', icon: 'kb-icon.png', url: 'https://killerbench.net/mcp', keys: ['bench1', 'bench2'] },
  { name: 'KillerShot', icon: 'kst-icon.png', url: 'https://killershot.net/mcp', keys: ['shot2', 'shot4'] },
];
const icons = [...apps, { name: 'KillerSetup', icon: 'killersetup.png?v=71e9955f', url: '/setup' }];

const pageTitle = computed(() => `KillerMCP | ${t('metadata.mcpTitle')}`);
const pageDescription = computed(() => t('pages.mcp.description'));
const pageUrl = 'https://killertools.net/mcp';

useHead({
  title: pageTitle,
  link: [{ rel: 'canonical', href: pageUrl }],
  meta: [
    { name: 'description', content: pageDescription },
    { property: 'og:title', content: pageTitle },
    { property: 'og:description', content: pageDescription },
    { property: 'og:url', content: pageUrl },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:title', content: pageTitle },
    { name: 'twitter:description', content: pageDescription },
  ],
});
</script>

<template>
  <main class="mcp-page">
    <PageTop id="install" :download="mainDownload" :download-line="linux ? linuxPackage.file : windowsLine" :facts="facts">
      <template #name>
        <div class="mcp-heading">
          <img class="mcp-mark" v-bind="picture('/brand/mcp.png?v=c11f3506', 162)" alt="" aria-hidden="true">
          <h1 class="mcp-wordmark">
            Killer<span class="on-marker">MCP</span>
          </h1>
        </div>
      </template>
      <p>
        {{ sentence('pages.mcp.description', 0) }}
      </p>
      <template #others>
        <a v-if="linux" class="kt-search-btn" :href="windowsDownload" target="_blank" rel="noopener">{{ t('pages.setup.winHeading') }}</a>
        <RouterLink v-else class="kt-search-btn" :to="{ query: route.query, hash: '#linux' }">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="arrow" /></svg>
          {{ setupForLinux[locale] ?? setupForLinux.en }}
        </RouterLink>
        <RouterLink class="kt-search-btn" :to="{ query: route.query, hash: '#hosted' }">
          {{ t('pages.mcp.hostedTitle') }}
        </RouterLink>
      </template>
      <template #window>
        <img class="mcp-window" src="/brand/killermcp-setup.webp" alt="KillerMCP Setup" width="1268" height="748">
      </template>
      <template #icons>
        <AppIcons :apps="icons" :label="t('pages.mcp.apps.title')" />
      </template>
    </PageTop>

    <div class="mcp-two kt-terminal kt-no-lift">
      <section id="windows" aria-labelledby="mcp-windows-title">
        <h2 id="mcp-windows-title" class="kt-terminal-bar-title">
          {{ t('pages.setup.winHeading') }}
        </h2>
        <TextLines list :text="t('pages.mcp.intro', counts)" />
        <div class="mcp-row">
          <a class="kt-search-btn" href="https://apps.microsoft.com/detail/XP8M0LV7XTWKG5" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M3 7h18v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7zm5.5 3v3h3v-3h-3zm4 0v3h3v-3h-3zm-4 4v3h3v-3h-3zm4 0v3h3v-3h-3zM8 7V5.5a4 4 0 0 1 8 0V7h-2V5.5a2 2 0 0 0-4 0V7H8z" /></svg>
            <span>Microsoft Store</span>
          </a>
        </div>
        <CommandRows :rows="windowsRows" />
        <p class="mcp-only">
          <span>{{ t('pages.mcp.setup.only') }}</span><a :href="installerDownloadUrl"><bdi dir="ltr">KillerMCP-Setup.exe</bdi></a>
        </p>
        <div class="mcp-installer-meta">
          <span v-if="installerRelease">{{ t('pages.mcp.meta.version', { version: installerRelease.version }) }}</span><span v-if="installerRelease">{{ installerRelease.size }}</span><span>.NET 10</span><span>{{ t('pages.mcp.meta.signed') }}</span><a :href="installerReleaseUrl" target="_blank" rel="noopener">{{ t('pages.mcp.meta.hosted') }}</a>
        </div>
      </section>

      <section id="linux" aria-labelledby="mcp-linux-title">
        <h2 id="mcp-linux-title" class="kt-terminal-bar-title">
          {{ t('pages.setup.linuxHeading') }}
        </h2>
        <p>
          <TextLines :text="t('pages.mcp.setup.linuxIntro')" />
        </p>
        <div class="mcp-row">
          <a v-for="item in linuxPackages" :key="item.name" class="kt-search-btn" :href="`${setupDownload}#${item.id}`" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h2v9l3.5-3.5 1.4 1.4L12 15.8 6.1 9.9l1.4-1.4L11 12V3zM4 18h16v2H4v-2z" /></svg>
            <bdi dir="ltr">KillerSetup {{ item.name }}</bdi>
          </a>
        </div>
        <CommandRows :rows="linuxRows" />
        <TextLines list :text="t('pages.mcp.linux.limits')" />
        <p class="mcp-only">
          <span>{{ t('pages.mcp.setup.only') }}</span><a :href="`${linuxBase}/KillerMCP-linux-amd64.deb`"><bdi dir="ltr">.deb</bdi></a><a :href="`${linuxBase}/KillerMCP-linux-x86_64.rpm`"><bdi dir="ltr">.rpm</bdi></a><a :href="`${linuxBase}/KillerMCP-linux-x86_64.tar.gz`"><bdi dir="ltr">.tar.gz</bdi></a>
        </p>
      </section>
    </div>

    <div class="mcp-two kt-terminal kt-no-lift">
      <section id="hosted" aria-labelledby="mcp-hosted-title">
        <h2 id="mcp-hosted-title" class="kt-terminal-bar-title">
          {{ t('pages.mcp.hostedTitle') }}
        </h2>
        <TextLines list :text="t('pages.mcp.hostedBody', counts)" />
        <CommandRows :rows="[{ command: endpoint, name: t('pages.mcp.labels.serverUrl') }]" :copy-label="t('pages.mcp.actions.copyUrl')" />
        <div class="mcp-row">
          <a class="kt-search-btn" :href="cursorInstallUrl">{{ t('pages.mcp.actions.cursor') }}</a>
          <a class="kt-search-btn" :href="vscodeInstallUrl">{{ t('pages.mcp.actions.vscode') }}</a>
          <button type="button" class="kt-search-btn" @click="copyAndOpenClaude">
            {{ t('pages.mcp.actions.claude') }}
          </button>
          <button type="button" class="kt-search-btn" @click="copyText(codexCommand, t('pages.mcp.labels.codex'))">
            {{ t('pages.mcp.actions.codex') }}
          </button>
          <button type="button" class="kt-search-btn" @click="copyText(claudeCodeCommand, t('pages.mcp.labels.claudeCode'))">
            {{ t('pages.mcp.actions.claudeCode') }}
          </button>
        </div>
        <p v-if="copyStatus" class="mcp-feedback" role="status" aria-live="polite">
          {{ copyStatus }}
        </p>
      </section>

      <section id="connections">
        <h2 class="kt-terminal-bar-title">
          {{ t('pages.mcp.cov.title') }}
        </h2>
        <h3>{{ t('pages.mcp.cov.hostedTitle') }}</h3>
        <TextLines list :text="t('pages.mcp.cov.hostedBody', counts)" />
        <h3>{{ t('pages.mcp.cov.installedTitle') }}</h3>
        <TextLines list :text="t('pages.mcp.cov.installedBody', counts)" />
        <h3>{{ t('pages.mcp.cov.browserTitle') }}</h3>
        <TextLines list :text="t('pages.mcp.cov.browserBody')" />
      </section>
    </div>

    <div id="tools" class="mcp-two kt-terminal kt-no-lift">
      <section aria-labelledby="mcp-examples-title">
        <h2 id="mcp-examples-title" class="kt-terminal-bar-title">
          {{ t('pages.mcp.examples.title') }}
        </h2>
        <p>
          <TextLines :text="t('pages.mcp.examples.intro', { killer: 'killer' })" code="killer" />
        </p>
        <div class="mcp-prompts">
          <code v-for="n in [1, 2, 3, 4, 6, 7]" :key="n">killer {{ t(`pages.mcp.examples.e${n}`) }}</code>
        </div>
      </section>
      <section>
        <h2 class="kt-terminal-bar-title">
          {{ t('pages.mcp.can.title') }}
        </h2>
        <ul class="mcp-list">
          <li v-for="n in 10" :key="n">
            {{ t(`pages.mcp.can.i${n}`) }}
          </li>
        </ul>
      </section>
    </div>

    <section id="apps" class="mcp-one kt-terminal kt-no-lift" aria-labelledby="mcp-apps-title">
      <h2 id="mcp-apps-title" class="kt-terminal-bar-title">
        {{ t('pages.mcp.apps.title') }}
      </h2>
      <p><TextLines :text="t('pages.mcp.apps.intro')" /></p>
      <div class="mcp-app-grid">
        <div v-for="app in apps" :key="app.name" class="mcp-prompts">
          <h3>
            <a :href="app.url" target="_blank" rel="noopener">{{ app.name }}</a>
          </h3>
          <code v-for="key in app.keys" :key="key">{{ t(`pages.mcp.apps.${key}`) }}</code>
          <p v-if="app.note">
            {{ t(`pages.mcp.apps.${app.note}`) }}
          </p>
        </div>
      </div>
    </section>

    <div id="privacy" class="mcp-two kt-terminal kt-no-lift">
      <section id="data">
        <h2 class="kt-terminal-bar-title">
          {{ t('pages.mcp.data.title') }}
        </h2>
        <TextLines v-for="key in ['local', 'client', 'online', 'log', 'p2']" :key="key" list :text="t(`pages.mcp.data.${key}`)" />
        <p>
          <a href="https://github.com/SteveTheKiller/KillerMCP/blob/main/PRIVACY.md" target="_blank" rel="noopener">{{ t('pages.mcp.data.policy') }}</a>
        </p>
      </section>
      <section id="limits">
        <h2 class="kt-terminal-bar-title">
          {{ t('pages.mcp.limitsTitle') }}
        </h2>
        <TextLines list :text="installerOpenSourceText" />
        <TextLines list :text="t('pages.mcp.worker.p2')" />
        <p class="mcp-source-links">
          <a href="https://github.com/SteveTheKiller/killer-tools-site" target="_blank" rel="noopener">{{ t('pages.mcp.oss.ktLink') }}</a>
          <a href="https://github.com/SteveTheKiller/KillerMCP" target="_blank" rel="noopener">{{ t('pages.mcp.oss.kmLink') }}</a>
        </p>
      </section>
    </div>

    <div id="architecture" class="mcp-two kt-terminal kt-no-lift">
      <section id="discovery">
        <h2 class="kt-terminal-bar-title">
          {{ t('pages.mcp.find.title') }}
        </h2>
        <TextLines list :text="t('pages.mcp.find.body', { env: 'KILLERMCP_ALL_TOOLS=1' })" code="KILLERMCP_ALL_TOOLS=1" />
      </section>
      <section id="processes">
        <i18n-t v-if="te('pages.mcp.twice.title')" keypath="pages.mcp.twice.title" tag="h2" class="kt-terminal-bar-title">
          <template #km>
            <span class="killermcp-wordmark">Killer<span>MCP</span></span>
          </template>
        </i18n-t>
        <h2 v-else class="kt-terminal-bar-title">
          Why <span class="killermcp-wordmark">Killer<span>MCP</span></span> runs twice
        </h2>
        <TextLines list :text="t('pages.mcp.twice.body')" />
      </section>
    </div>
  </main>
</template>

<style scoped>
/* As wide as the apps' sites. The text is the About page's, and the panels, their headings and the outlined
   buttons are the site's own (kt-terminal.css). */
.mcp-page { width: min(100%, 1124px); margin: 0 auto; padding-bottom: 24px; font: 13px/1.65 monospace; color: rgba(255, 255, 255, .85); }
html:not(.dark) .mcp-page { color: rgba(0, 0, 0, .75); }
.mcp-page a { color: var(--kt-accent); }
.mcp-page p { margin: 0 0 10px; }
/* The name is as high as on the apps' sites: the mark 162px, and "Killer" in the wordmark as big as there. */
.mcp-heading { display: flex; align-items: center; justify-content: center; gap: 4px; font-size: min(64px, 9.4vw); direction: ltr; }
.mcp-mark { flex: none; width: min(162px, 23.8vw); height: min(162px, 23.8vw); object-fit: contain; }
.mcp-wordmark { display: flex; align-items: baseline; margin: 0; color: var(--kt-text, #fff); font-family: var(--kt-font-wordmark); font-size: 1em; font-weight: normal; }
.mcp-wordmark span { position: relative;font-family: var(--kt-font-accent); font-size: 1.28em; line-height: 1; }
.killermcp-wordmark { display: inline-block; direction: ltr; unicode-bidi: isolate; color: var(--kt-text, #fff); font-family: var(--kt-font-wordmark); font-weight: normal; white-space: nowrap; }
.killermcp-wordmark span { display: inline-block;font-family: var(--kt-font-accent); font-size: 1.28em; line-height: 1; vertical-align: 0; -webkit-text-stroke: .012em rgba(0, 0, 0, .7); text-shadow: 0 .08em 0 rgba(0, 0, 0, .5), 0 .16em .24em rgba(0, 0, 0, .35); }
html:not(.dark) .mcp-wordmark, html:not(.dark) .killermcp-wordmark { color: var(--kt-text, #111); }
/* The window has round corners, and the shadow follows them. */
.mcp-window { display: block; width: 100%; height: auto; filter: drop-shadow(0 10px 13px rgba(0, 0, 0, .4)); }

h2 { margin: 0 0 8px; }
h3 { margin: 14px 0 6px; font-size: inherit; font-weight: 700; }
.mcp-two, .mcp-one { padding: 18px 24px 22px; font-family: inherit; scroll-margin-top: 12px; }
:is(.mcp-two, .mcp-one) + :is(.mcp-two, .mcp-one) { margin-top: 24px; }
.mcp-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
.mcp-two > section { min-width: 0; scroll-margin-top: 12px; }
.mcp-two > section > :last-child { margin-bottom: 0; }
.mcp-list { margin: 0; padding-inline-start: 20px; list-style: disc; }
.mcp-list li + li { margin-top: 5px; }
.mcp-list li::marker { color: var(--kt-accent); }

.mcp-row { display: flex; flex-wrap: wrap; gap: 10px; margin: 0 0 12px; }
.kt-search-btn svg { flex: none; width: 1.3em; height: 1.3em; fill: currentColor; }
/* The site's outlined button is made for one short word. Here it is as wide as its text. */
.mcp-row .kt-search-btn { width: fit-content; max-width: 100%; text-decoration: none; }
.mcp-page .mcp-feedback { color: var(--kt-accent); }
.mcp-only span { display: block; }
.mcp-only a { white-space: nowrap; }
.mcp-only a:not(:last-child)::after { content: "\00B7"; display: inline-block; margin: 0 7px; color: var(--kt-rail-text, #9a9a9a); }
.mcp-installer-meta { display: flex; flex-wrap: wrap; gap: 4px 12px; color: var(--kt-rail-text, #9a9a9a); font: 11.5px/1.45 Consolas, monospace; }
.mcp-source-links { display: flex; flex-wrap: wrap; gap: 6px 24px; }

.mcp-prompts { display: grid; align-content: start; justify-items: start; gap: 6px; }
.mcp-prompts :is(h3, p) { margin: 0; }
.mcp-prompts code { display: block; padding: 5px 10px; border: 1px solid var(--kt-chrome-border, #1f1f1f); border-radius: 4px; background: var(--kt-bg, transparent); color: inherit; font-size: 12.5px; line-height: 1.5; overflow-wrap: anywhere; }
:global(html[data-kt-theme='black'] .mcp-prompts code) { background: #000; }
:global(html[dir='rtl'] .mcp-prompts code) { direction: rtl; }
.mcp-app-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px 32px; }

@media (max-width: 1099px) {
  .mcp-two { grid-template-columns: minmax(0, 1fr); gap: 32px; }
  .mcp-app-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 720px) {
  .mcp-two, .mcp-one { padding: 14px 14px 18px; }
  .mcp-app-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
