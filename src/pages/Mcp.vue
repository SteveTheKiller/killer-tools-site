<script setup lang="ts">
import { useHead } from '@unhead/vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { pageRect } from '@/utils/ui-scale';

const endpoint = 'https://mcp.killertools.net';
const codexCommand = `codex mcp add killertools --url ${endpoint}`;
const claudeCodeCommand = `claude mcp add --transport http killertools ${endpoint}`;
const wingetCommand = 'winget install killermcp';
const chocoCommand = 'choco install killermcp';
const linuxBase = 'https://github.com/SteveTheKiller/KillerMCP/releases/latest/download';
const setupBase = 'https://github.com/SteveTheKiller/KillerSetup/releases/latest/download';
const aptCommand = 'sudo apt install ./KillerSetup-linux-amd64.deb';
const dnfCommand = 'sudo dnf install ./KillerSetup-linux-x86_64.rpm';
const cursorInstallUrl = `cursor://anysphere.cursor-deeplink/mcp/install?name=killertools&config=${encodeURIComponent(btoa(JSON.stringify({ url: endpoint })))}`;
const vscodeInstallUrl = `vscode:mcp/install?${encodeURIComponent(JSON.stringify({ name: 'killertools', type: 'http', url: endpoint }))}`;
const { t, te, locale } = useI18n();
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

// Every panel stays in the page, so a link to any section inside one can open its tab.
const tabs = ['install', 'tools', 'privacy', 'architecture'] as const;
type TabId = typeof tabs[number];
const appPrompts = [
  { name: 'KillerPDF', url: 'https://killerpdf.net/mcp', keys: ['pdf1', 'pdf3'] },
  { name: 'KillerNotes', url: 'https://killernotes.net/mcp', keys: ['notes1', 'notes2'] },
  { name: 'KillerScan', url: 'https://killerscan.net/mcp', keys: ['scan2', 'scan3'] },
  { name: 'KillerShell', url: 'https://killershell.net/mcp', keys: ['shell1', 'shell2'] },
  { name: 'The Killendar', url: 'https://killendar.net/mcp', keys: ['calendar1', 'calendar2'], note: 'killendarNote' },
  { name: 'KillerBench', url: 'https://killerbench.net/mcp', keys: ['bench1', 'bench2'] },
  { name: 'KillerShot', url: 'https://killershot.net/mcp', keys: ['shot2', 'shot4'] },
];
const route = useRoute();
const router = useRouter();
const activeTab = ref<TabId>('install');
const stage = ref<HTMLElement>();
const strip = ref<HTMLElement>();
const moreLeft = ref(false);
const moreRight = ref(false);

async function openFromHash() {
  const id = route.hash.slice(1);
  const target = id ? stage.value?.querySelector<HTMLElement>(`#${CSS.escape(id)}`) : null;
  const panel = target?.closest<HTMLElement>('[role="tabpanel"]');
  activeTab.value = (panel?.id as TabId | undefined) ?? 'install';
  await nextTick();
  // Center the open tab by moving only the strip, because scrollIntoView moves the page as well.
  const tab = strip.value?.querySelector('[aria-selected="true"]');
  if (strip.value && tab) {
    const box = pageRect(tab);
    const view = pageRect(strip.value);
    strip.value.scrollBy({ left: box.left + box.width / 2 - view.left - view.width / 2 });
  }
  if (target && target !== panel) {
    target.scrollIntoView({ block: 'start' });
  }
}

function selectTab(id: TabId) {
  activeTab.value = id;
  router.replace({ hash: `#${id}` });
}

function onTabKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }
  const at = tabs.indexOf(activeTab.value);
  const step = strip.value && getComputedStyle(strip.value).direction === 'rtl' ? -1 : 1;
  const target = { ArrowRight: at + step, ArrowLeft: at - step, Home: 0, End: tabs.length - 1 }[event.key];
  if (target === undefined) {
    return;
  }
  event.preventDefault();
  const id = tabs[(target + tabs.length) % tabs.length];
  selectTab(id);
  strip.value?.querySelector<HTMLElement>(`#tab-${id}`)?.focus();
}

// A strip wider than the page fades at whichever edge has more tabs past it.
function updateFades() {
  const el = strip.value;
  if (!el) {
    return;
  }
  const hidden = el.scrollWidth - el.clientWidth;
  const left = getComputedStyle(el).direction === 'rtl' ? hidden + el.scrollLeft : el.scrollLeft;
  moreLeft.value = left > 2;
  moreRight.value = left < hidden - 2;
}

useResizeObserver(strip, updateFades);
// Another language changes the width of the tabs, but not the width of the strip.
watch(locale, updateFades, { flush: 'post' });
watch(() => route.hash, openFromHash);
onMounted(openFromHash);

const pageTitle = 'KillerMCP';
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
  ],
});
</script>

<template>
  <main class="mcp-page">
    <section class="mcp-hero mcp-surface">
      <a class="mcp-github" href="https://github.com/SteveTheKiller/KillerMCP" target="_blank" rel="noopener" :aria-label="t('pages.mcp.github')" :title="t('pages.mcp.github')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5C5.37.5 0 5.87 0 12.5c0 5.29 3.44 9.77 8.2 11.36.6.11.82-.26.82-.58v-2.04c-3.34.72-4.04-1.61-4.04-1.61-.55-1.38-1.34-1.75-1.34-1.75-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.17 0 0 1.01-.32 3.3 1.23A11.5 11.5 0 0112 6.8c1.02 0 2.05.14 3 .4 2.29-1.55 3.3-1.23 3.3-1.23.65 1.65.24 2.87.12 3.17.77.84 1.23 1.91 1.23 3.22 0 4.61-2.8 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.82.58A12 12 0 0024 12.5C24 5.87 18.63.5 12 .5z" /></svg>
      </a>
      <p class="mcp-eyebrow mcp-hero-eyebrow">
        {{ t('pages.mcp.eyebrow.agents') }}
      </p>
      <div class="mcp-heading">
        <img class="mcp-mark" src="/brand/mcp.png?v=c11f3506" alt="" aria-hidden="true">
        <h1 class="mcp-wordmark">
          Killer<span class="on-marker">MCP</span>
        </h1>
      </div>
      <p class="mcp-lead">
        {{ t('pages.mcp.lead') }}
      </p>
      <p class="mcp-status">
        {{ t('pages.mcp.status') }}
      </p>
    </section>

    <div class="mcp-tabbed">
      <div ref="strip" class="mcp-tabs" :class="{ 'more-left': moreLeft, 'more-right': moreRight }" role="tablist" aria-label="KillerMCP" @keydown="onTabKeydown" @scroll.passive="updateFades">
        <button
          v-for="id in tabs" :id="`tab-${id}`" :key="id" type="button" class="mcp-tab" role="tab"
          :aria-controls="id" :aria-selected="activeTab === id" :tabindex="activeTab === id ? 0 : -1" @click="selectTab(id)"
        >
          {{ t(`pages.mcp.tabs.${id}`) }}
        </button>
      </div>
      <div ref="stage" class="mcp-stage" :class="{ 'first-on': activeTab === 'install' }">
        <div v-show="activeTab === 'install'" id="install" role="tabpanel" aria-labelledby="tab-install">
          <section id="windows" class="mcp-connect mcp-install-card" aria-labelledby="mcp-connect-title">
            <div class="mcp-install-main">
              <p class="mcp-eyebrow">
                {{ t('pages.mcp.eyebrow.oneInstaller') }}
              </p>
              <div class="mcp-title-row">
                <h2 id="mcp-connect-title">
                  <span class="mcp-install-word">{{ t('pages.mcp.install') }}</span> <span class="killermcp-wordmark">Killer<span>MCP</span></span>
                </h2>
              </div>
              <p>
                {{ t('pages.mcp.intro') }}
              </p>
              <div class="mcp-setup-mark">
                <img src="/brand/killersetup.png?v=71e9955f" alt="" width="50" height="50">
                <img class="mcp-setup-wm on-dark" src="/brand/killersetup-wordmark-dark.png" alt="KillerSetup" width="270" height="64">
                <img class="mcp-setup-wm on-light" src="/brand/killersetup-wordmark-light.png" alt="KillerSetup" width="270" height="64">
              </div>
              <a class="mcp-download mcp-setup" :href="`${setupBase}/KillerSetup-KillerMCP.exe`">
                <span><b>{{ t('pages.mcp.setup.get') }}</b><small>{{ t('pages.mcp.setup.for') }}</small></span>
              </a>
              <p class="mcp-only mcp-more">
                <RouterLink to="/setup">
                  {{ t('tools.setup.description') }}
                </RouterLink>
              </p>
              <a class="mcp-store" href="https://apps.microsoft.com/detail/XP8M0LV7XTWKG5" target="_blank" rel="noopener">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M3 7h18v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7zm5.5 3v3h3v-3h-3zm4 0v3h3v-3h-3zm-4 4v3h3v-3h-3zm4 0v3h3v-3h-3zM8 7V5.5a4 4 0 0 1 8 0V7h-2V5.5a2 2 0 0 0-4 0V7H8z" /></svg>
                <span>Microsoft Store</span>
              </a>
              <p class="mcp-only">
                <span>{{ t('pages.mcp.setup.only') }}</span><a :href="installerDownloadUrl"><bdi dir="ltr">KillerMCP-Setup.exe</bdi></a>
              </p>
              <div class="mcp-installer-meta">
                <span v-if="installerRelease">{{ t('pages.mcp.meta.version', { version: installerRelease.version }) }}</span><span v-if="installerRelease">{{ installerRelease.size }}</span><span>.NET 10</span><span>{{ t('pages.mcp.meta.signed') }}</span><a :href="installerReleaseUrl" target="_blank" rel="noopener">{{ t('pages.mcp.meta.hosted') }}</a>
              </div>
              <div class="mcp-package-commands">
                <div class="mcp-copy-row">
                  <code class="mcp-value">{{ wingetCommand }}</code>
                  <button type="button" class="mcp-action" @click="copyText(wingetCommand, 'WinGet')">
                    {{ t('pages.mcp.actions.copyCommand') }}
                  </button>
                </div>
                <div class="mcp-copy-row">
                  <code class="mcp-value">{{ chocoCommand }}</code>
                  <button type="button" class="mcp-action" @click="copyText(chocoCommand, 'Chocolatey')">
                    {{ t('pages.mcp.actions.copyCommand') }}
                  </button>
                </div>
              </div>
            </div>
            <ol class="mcp-install-steps">
              <li><strong>{{ t('pages.mcp.setup.winTitle') }}</strong> {{ t('pages.mcp.setup.winBody') }}</li>
              <li><strong>{{ t('pages.mcp.steps.s2Title') }}</strong> {{ t('pages.mcp.steps.s2Body') }}</li>
              <li><strong>{{ t('pages.mcp.steps.s3Title') }}</strong> {{ t('pages.mcp.steps.s3Body') }}</li>
            </ol>
          </section>

          <section id="linux" class="mcp-connect mcp-install-card" aria-labelledby="mcp-linux-title">
            <div class="mcp-install-main">
              <p class="mcp-eyebrow">
                {{ t('pages.mcp.linux.eyebrow') }}
              </p>
              <div class="mcp-title-row">
                <i18n-t id="mcp-linux-title" keypath="pages.mcp.linux.title" tag="h2">
                  <template #km>
                    <span class="killermcp-wordmark">Killer<span>MCP</span></span>
                  </template>
                </i18n-t>
              </div>
              <p>
                {{ t('pages.mcp.setup.linuxIntro') }}
              </p>
              <a class="mcp-download" :href="`${setupBase}/KillerSetup-linux-amd64.deb`">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4h2v7h3l-4 5-4-5h3V4zM5 18h14v2H5z" /></svg>
                <bdi dir="ltr">KillerSetup .deb</bdi>
              </a>
              <a class="mcp-store" :href="`${setupBase}/KillerSetup-linux-x86_64.rpm`">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4h2v7h3l-4 5-4-5h3V4zM5 18h14v2H5z" /></svg>
                <bdi dir="ltr">KillerSetup .rpm</bdi>
              </a>
              <p class="mcp-only mcp-more">
                <RouterLink to="/setup">
                  {{ t('tools.setup.description') }}
                </RouterLink>
              </p>
              <p class="mcp-only">
                <span>{{ t('pages.mcp.setup.only') }}</span><a :href="`${linuxBase}/KillerMCP-linux-amd64.deb`"><bdi dir="ltr">.deb</bdi></a><a :href="`${linuxBase}/KillerMCP-linux-x86_64.rpm`"><bdi dir="ltr">.rpm</bdi></a><a :href="`${linuxBase}/KillerMCP-linux-x86_64.tar.gz`"><bdi dir="ltr">.tar.gz</bdi></a>
              </p>
              <div class="mcp-package-commands mcp-linux-commands">
                <div class="mcp-copy-row">
                  <code class="mcp-value">{{ aptCommand }}</code>
                  <button type="button" class="mcp-action" @click="copyText(aptCommand, 'apt')">
                    {{ t('pages.mcp.actions.copyCommand') }}
                  </button>
                </div>
                <div class="mcp-copy-row">
                  <code class="mcp-value">{{ dnfCommand }}</code>
                  <button type="button" class="mcp-action" @click="copyText(dnfCommand, 'dnf')">
                    {{ t('pages.mcp.actions.copyCommand') }}
                  </button>
                </div>
              </div>
              <p>{{ t('pages.mcp.linux.limits') }}</p>
            </div>
            <ol class="mcp-install-steps">
              <li><strong>{{ t('pages.mcp.setup.openTitle') }}</strong> {{ t('pages.mcp.setup.openBody') }}</li>
              <li><strong>{{ t('pages.mcp.setup.pickTitle') }}</strong> {{ t('pages.mcp.setup.pickBody') }}</li>
              <li><strong>{{ t('pages.mcp.linux.s3Title') }}</strong> {{ t('pages.mcp.linux.s3Body') }}</li>
            </ol>
          </section>

          <section id="hosted" class="mcp-connect" aria-labelledby="mcp-hosted-title">
            <p class="mcp-eyebrow">
              {{ t('pages.mcp.eyebrow.hosted') }}
            </p>
            <h2 id="mcp-hosted-title">
              {{ t('pages.mcp.hostedTitle', 'Connect without installing') }}
            </h2>
            <p>{{ t('pages.mcp.hostedBody') }}</p>
            <div class="mcp-install-actions">
              <a class="mcp-action" :href="cursorInstallUrl">{{ t('pages.mcp.actions.cursor') }}</a>
              <a class="mcp-action" :href="vscodeInstallUrl">{{ t('pages.mcp.actions.vscode') }}</a>
              <button type="button" class="mcp-action" @click="copyAndOpenClaude">
                {{ t('pages.mcp.actions.claude') }}
              </button>
              <button type="button" class="mcp-action" @click="copyText(codexCommand, t('pages.mcp.labels.codex'))">
                {{ t('pages.mcp.actions.codex') }}
              </button>
              <button type="button" class="mcp-action" @click="copyText(claudeCodeCommand, t('pages.mcp.labels.claudeCode'))">
                {{ t('pages.mcp.actions.claudeCode') }}
              </button>
            </div>
            <p>
              {{ t('pages.mcp.otherClient') }}
            </p>
            <div class="mcp-copy-row">
              <code class="mcp-value">{{ endpoint }}</code>
              <button type="button" class="mcp-action" @click="copyText(endpoint, t('pages.mcp.labels.serverUrl'))">
                {{ t('pages.mcp.actions.copyUrl') }}
              </button>
            </div>
            <p v-if="copyStatus" class="mcp-feedback" role="status" aria-live="polite">
              {{ copyStatus }}
            </p>
          </section>
        </div>

        <div v-show="activeTab === 'tools'" id="tools" role="tabpanel" aria-labelledby="tab-tools">
          <div class="mcp-cols">
            <section class="mcp-card" aria-labelledby="mcp-examples-title">
              <h2 id="mcp-examples-title">
                {{ t('pages.mcp.examples.title') }}
              </h2>
              <i18n-t keypath="pages.mcp.examples.intro" tag="p">
                <template #killer>
                  <code>killer</code>
                </template>
              </i18n-t>
              <div class="mcp-example-grid">
                <code v-for="n in [1, 2, 3, 4, 6, 7]" :key="n">killer {{ t(`pages.mcp.examples.e${n}`) }}</code>
              </div>
            </section>
            <section class="mcp-card">
              <h2>
                {{ t('pages.mcp.can.title') }}
              </h2>
              <p>
                {{ t('pages.mcp.can.intro') }}
              </p>
              <ul>
                <li v-for="n in 10" :key="n">
                  {{ t(`pages.mcp.can.i${n}`) }}
                </li>
              </ul>
            </section>
          </div>
          <section id="apps" class="mcp-card" aria-labelledby="mcp-apps-title">
            <h2 id="mcp-apps-title">
              {{ t('pages.mcp.apps.title') }}
            </h2>
            <p>{{ t('pages.mcp.apps.intro') }}</p>
            <div class="mcp-app-grid">
              <div v-for="app in appPrompts" :key="app.name" class="mcp-app-item">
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
        </div>

        <div v-show="activeTab === 'privacy'" id="privacy" role="tabpanel" aria-labelledby="tab-privacy">
          <div class="mcp-cols">
            <section id="data" class="mcp-card">
              <h2>
                {{ t('pages.mcp.data.title') }}
              </h2>
              <p>
                {{ t('pages.mcp.data.local') }}
              </p>
              <p>
                {{ t('pages.mcp.data.client') }}
              </p>
              <p>
                {{ t('pages.mcp.data.online') }}
              </p>
              <p>
                {{ t('pages.mcp.data.log') }}
              </p>
              <p>
                {{ t('pages.mcp.data.p2') }}
              </p>
              <p>
                <a href="https://github.com/SteveTheKiller/KillerMCP/blob/main/PRIVACY.md" target="_blank" rel="noopener">{{ t('pages.mcp.data.policy') }}</a>
              </p>
            </section>
            <section id="limits" class="mcp-card">
              <h2>{{ t('pages.mcp.limitsTitle') }}</h2>
              <p>
                {{ installerOpenSourceText }}
              </p>
            </section>
          </div>
        </div>

        <div v-show="activeTab === 'architecture'" id="architecture" role="tabpanel" aria-labelledby="tab-architecture">
          <section id="connections" class="mcp-card">
            <h2>{{ t('pages.mcp.cov.title') }}</h2>
            <div class="mcp-coverage-grid">
              <p><strong>{{ t('pages.mcp.cov.hostedTitle') }}</strong><span>{{ t('pages.mcp.cov.hostedBody') }}</span></p>
              <p><strong>{{ t('pages.mcp.cov.installedTitle') }}</strong><span>{{ t('pages.mcp.cov.installedBody') }}</span></p>
              <p><strong>{{ t('pages.mcp.cov.browserTitle') }}</strong><span>{{ t('pages.mcp.cov.browserBody') }}</span></p>
            </div>
            <p>{{ t('pages.mcp.worker.p2') }}</p>
            <p class="mcp-source-links">
              <a href="https://github.com/SteveTheKiller/killer-tools-site" target="_blank" rel="noopener">{{ t('pages.mcp.oss.ktLink') }}</a>
              <a href="https://github.com/SteveTheKiller/KillerMCP" target="_blank" rel="noopener">{{ t('pages.mcp.oss.kmLink') }}</a>
            </p>
          </section>
          <div class="mcp-cols">
            <section id="discovery" class="mcp-card">
              <h2>{{ t('pages.mcp.find.title') }}</h2>
              <i18n-t keypath="pages.mcp.find.body" tag="p">
                <template #env>
                  <code dir="ltr">KILLERMCP_ALL_TOOLS=1</code>
                </template>
              </i18n-t>
            </section>
            <section id="processes" class="mcp-card">
              <i18n-t v-if="te('pages.mcp.twice.title')" keypath="pages.mcp.twice.title" tag="h2">
                <template #km>
                  <span class="killermcp-wordmark">Killer<span>MCP</span></span>
                </template>
              </i18n-t>
              <h2 v-else>
                Why <span class="killermcp-wordmark">Killer<span>MCP</span></span> runs twice
              </h2>
              <p>{{ t('pages.mcp.twice.body', 'Claude Desktop starts each local MCP server twice. One copy serves the app\'s own chats, and the other serves Claude sessions that use this computer remotely. Seeing two KillerMCP.exe processes under Claude in Task Manager is normal. KillerMCP is not installed twice, and nothing needs to be fixed.') }}</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.mcp-page {
  width: min(100%, 1360px);
  margin: 0 auto;
  padding: 14px 0 32px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

.mcp-surface {
  position: relative;
  overflow: hidden;
  background: var(--kt-grain-img, url('/grain-a12.png')) repeat, var(--kt-modal, #0a0a0a);
  background-size: 256px 256px, auto;
  border: 1px solid var(--kt-chrome-border, #1f1f1f);
  border-radius: 6px;
  transition: transform 0.12s, box-shadow 0.12s, border-color 0.15s;
}

.mcp-surface:hover {
  transform: translateY(-3px);
  border-color: var(--kt-accent);
  box-shadow: 0 18px 36px rgba(0, 0, 0, 0.45);
}

html:not(.dark) .mcp-surface:hover {
  box-shadow: 0 18px 36px rgba(0, 0, 0, 0.22);
}

.mcp-hero { padding: 22px; text-align: center; }
/* Tabs match the apps and their sites (landing-tabs.css): the open tab and the pane are one surface. */
.mcp-tabbed { --tab-line: color-mix(in srgb, var(--kt-text, #fff) 26%, var(--kt-modal, #0a0a0a)); }
html:not(.dark) .mcp-tabbed { --tab-line: color-mix(in srgb, var(--kt-text, #111) 26%, var(--kt-modal, #fff)); }
.mcp-tabs { position: relative; z-index: 2; display: flex; margin-bottom: -1px; overflow: auto hidden; scrollbar-width: none; }
.mcp-tabs::-webkit-scrollbar { display: none; }
.mcp-tabs.more-right { mask-image: linear-gradient(90deg, #000 calc(100% - 56px), transparent); }
.mcp-tabs.more-left { mask-image: linear-gradient(90deg, transparent, #000 56px); }
.mcp-tabs.more-left.more-right { mask-image: linear-gradient(90deg, transparent, #000 56px, #000 calc(100% - 56px), transparent); }
.mcp-tab { position: relative; flex: 0 0 auto; padding: 9px 16px 11px; border: 1px solid transparent; border-bottom: 0; border-radius: 6px 6px 0 0; background: transparent; color: var(--kt-rail-text, #9a9a9a); font: inherit; font-size: 13px; white-space: nowrap; cursor: pointer; }
.mcp-tab:hover { color: var(--kt-text, #fff); }
html:not(.dark) .mcp-tab:hover { color: var(--kt-text, #111); }
.mcp-tab[aria-selected='true'] {
  z-index: 3;
  border-color: var(--tab-line);
  color: var(--kt-text, #fff);
  background:
    linear-gradient(90deg, transparent, var(--kt-accent) 30%, var(--kt-accent) 70%, transparent) 12px calc(100% - 3px) / calc(100% - 24px) 2px no-repeat scroll,
    var(--kt-grain-img, url('/grain-a12.png')) 0 0 / 256px 256px repeat fixed,
    var(--kt-modal, #0a0a0a);
}
html:not(.dark) .mcp-tab[aria-selected='true'] { color: var(--kt-text, #111); }
.mcp-tab:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: -3px; }
.mcp-tab[aria-selected='true']::before, .mcp-tab[aria-selected='true']::after { content: ''; position: absolute; bottom: 0; width: 7px; height: 7px; }
.mcp-tab[aria-selected='true']::after { right: -7px; background: radial-gradient(circle at 100% 0, transparent 6px, var(--tab-line) 6px, var(--tab-line) 7px, var(--kt-modal, #0a0a0a) 7px); }
.mcp-tab[aria-selected='true']::before { left: -7px; background: radial-gradient(circle at 0 0, transparent 6px, var(--tab-line) 6px, var(--tab-line) 7px, var(--kt-modal, #0a0a0a) 7px); }
.mcp-tab:first-child:dir(ltr)::before, .mcp-tab:first-child:dir(rtl)::after { content: none !important; }
.mcp-stage { padding: 0 22px; border: 1px solid var(--tab-line); border-radius: 6px; background: var(--kt-grain-img, url('/grain-a12.png')) 0 0 / 256px 256px repeat fixed, var(--kt-modal, #0a0a0a); }
.mcp-stage.first-on { border-start-start-radius: 0; }
.mcp-stage [role='tabpanel'] > * + * { border-top: 1px solid var(--kt-chrome-border, #1f1f1f); }
.mcp-stage [id] { scroll-margin-top: 12px; }
.mcp-card, .mcp-connect { padding: 22px 0; }
.mcp-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 44px; align-items: start; }
/* The install section runs across the page above the rest: download on the left, steps on the right. */
.mcp-install-card { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 32px; align-items: start; }
.mcp-install-card > .mcp-install-steps { align-self: center; padding-inline-start: 32px; border-inline-start: 1px solid var(--kt-chrome-border, rgba(255, 255, 255, .14)); }
.mcp-title-row { display: flex; align-items: center; justify-content: space-between; gap: 18px; }
.mcp-title-row h2 { margin: 0; }
.mcp-github { position: absolute; top: 18px; inset-inline-end: 20px; z-index: 1; display: grid; place-items: center; width: 64px; height: 64px; color: inherit; border-radius: 50%; filter: drop-shadow(0 4px 6px rgba(0, 0, 0, .42)); transition: transform .12s, color .12s, filter .12s; }
.mcp-github svg { width: 42px; height: 42px; fill: currentColor; }
.mcp-github:hover, .mcp-github:focus-visible { color: var(--kt-accent); transform: translateY(-2px) scale(1.08); filter: drop-shadow(0 7px 8px rgba(0, 0, 0, .48)); }
.mcp-hero { --mcp-heading-size: clamp(34px, calc(5vw / var(--ui-scale)), 58px); }
.mcp-heading { display: flex; align-items: center; justify-content: center; gap: 0.04em; font-size: var(--mcp-heading-size); direction: ltr; }
/* Family icon rule: a little taller than the wordmark beside it, centered on it, close to it */
.mcp-mark { position: relative; top: -0.06em; flex: 0 0 auto; width: 1.62em; height: 1.62em; margin-right: -0.14em; object-fit: contain; }
.mcp-hero-eyebrow { padding-left: 0; }
.mcp-eyebrow { margin: 0 0 6px; color: var(--kt-accent); font-size: 11px; letter-spacing: 0.16em; }
.mcp-wordmark { display: flex; align-items: baseline; gap: 0; margin: 0; }
.mcp-wordmark { font-family: var(--kt-font-wordmark); font-size: 1em; font-weight: normal; color: var(--kt-text, #fff); }
.mcp-wordmark span { position: relative; top: 0; color: var(--kt-accent); font-family: var(--kt-font-accent); font-size: 1.28em; line-height: 1; }
h2 { margin: 0 0 14px; color: var(--kt-accent); font-family: var(--kt-font-page-title); font-size: 24px; font-weight: normal; }
.mcp-lead { max-width: 620px; font-size: 16px; line-height: 1.6; margin: 18px auto; }
.mcp-status { color: var(--kt-accent); margin: 0; font-size: 15px; }
.mcp-connect h2 { margin-bottom: 8px; }
/* The row keeps the height it had at 24px, so the larger letters use the space above it. */
#mcp-connect-title, #mcp-linux-title { position: relative; top: -5px; font-size: 30px; line-height: 41.4px; }
.mcp-title-row .killermcp-wordmark, .mcp-title-row .killermcp-wordmark span { line-height: 0; }
.mcp-install-word { color: var(--kt-text, #fff); font-family: var(--kt-font-card-title); }
.killermcp-wordmark { display: inline-block; direction: ltr; unicode-bidi: isolate; white-space: nowrap; color: var(--kt-text, #fff); font-family: var(--kt-font-wordmark); font-weight: normal; }
.killermcp-wordmark span { display: inline-block; color: var(--kt-accent); font-family: var(--kt-font-accent); font-size: 1.28em; line-height: 1; vertical-align: 0; -webkit-text-stroke: .012em rgba(0, 0, 0, .7); text-shadow: 0 .08em 0 rgba(0, 0, 0, .5), 0 .16em .24em rgba(0, 0, 0, .35); }
html:not(.dark) .mcp-wordmark,
html:not(.dark) .killermcp-wordmark { color: var(--kt-text, #111); }
html:not(.dark) .mcp-store { color: var(--kt-text, #111) !important; }
html:not(.dark) .mcp-download:focus-visible { outline-color: var(--kt-text, #111); }
html:not(.dark) .mcp-install-word { color: var(--kt-text, #111); }
.mcp-connect p { font-size: 13px; line-height: 1.6; }
.mcp-connect p:not(.mcp-eyebrow):not(.mcp-feedback) { margin: 0 0 10px; }
.mcp-install-actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 0 0 12px; }
.mcp-copy-row { display: flex; align-items: stretch; gap: 10px; }
.mcp-package-commands { display: grid; gap: 10px; margin: 0 0 14px; }
.mcp-linux-commands { margin-top: 14px; }
.mcp-value { display: block; overflow-wrap: anywhere; border: 1px solid var(--kt-chrome-border, #1f1f1f); border-radius: 4px; background: var(--kt-bg, transparent); padding: 12px 14px; font-size: 13px; }
.mcp-value { flex: 1; }
.mcp-action { display: inline-flex; align-items: center; justify-content: center; min-height: 43px; padding: 9px 16px; border: 1px solid var(--kt-accent); border-radius: 4px; background: transparent; color: var(--kt-accent); font: inherit; font-size: 13px; cursor: pointer; text-align: center; text-decoration: none; }
.mcp-action:hover, .mcp-action:focus-visible { background: var(--kt-accent); color: var(--kt-modal, #0a0a0a); }
.mcp-action:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: 3px; }
.mcp-feedback { margin: 8px 0 0; color: var(--kt-accent); }
.mcp-download { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; margin-top: 2px; padding: 12px 18px; border-radius: 6px; background: var(--kt-accent); color: var(--kt-modal, #0a0a0a) !important; font-size: 15px; font-weight: 700; transition: filter .15s; }
.mcp-download:hover, .mcp-download:focus-visible { filter: brightness(1.18); }
.mcp-download:active { filter: brightness(.92); }
.mcp-download:focus-visible { outline: 2px solid var(--kt-text, #fff); outline-offset: 3px; }
.mcp-download svg { width: 18px; height: 18px; fill: currentColor; }
.mcp-setup-mark { display: flex; align-items: center; justify-content: center; gap: 4px; margin: 2px 0 10px; direction: ltr; }
.mcp-setup-mark img { flex: none; width: 50px; height: 50px; }
/* The art has empty room under the ink, which the margin takes back. */
.mcp-setup-mark .mcp-setup-wm { flex: 0 1 auto; width: 100%; max-width: 270px; min-width: 0; height: auto; margin-bottom: -10px; }
.mcp-setup-mark .on-light, html:not(.dark) .mcp-setup-mark .on-dark { display: none; }
html:not(.dark) .mcp-setup-mark .on-light { display: block; }
.mcp-setup { padding: 9px 16px; text-align: center; }
.mcp-setup b, .mcp-setup small { display: block; color: inherit; line-height: 1.2; }
.mcp-setup b { font-size: 1.12em; font-weight: inherit; }
.mcp-setup small { margin-top: 2px; font-size: 12px; opacity: .86; }
.mcp-connect p.mcp-only:not(.mcp-eyebrow):not(.mcp-feedback) { margin: 12px 0 10px; }
.mcp-only span { display: block; }
.mcp-only a { color: var(--kt-accent); white-space: nowrap; }
.mcp-more a { white-space: normal; }
.mcp-only a:not(:last-child)::after { content: "\00B7"; display: inline-block; margin: 0 7px; color: var(--kt-rail-text, #9a9a9a); }
.mcp-store { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; margin-top: 8px; padding: 11px 18px; border: 1px solid var(--kt-accent); border-radius: 6px; background: transparent; color: var(--kt-text, #fff) !important; font-size: 15px; font-weight: 700; transition: border-color .12s; }
.mcp-store:hover, .mcp-store:focus-visible { border-color: color-mix(in srgb, var(--kt-accent) 72%, var(--kt-text, #fff)); }
.mcp-store:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: 3px; }
.mcp-store svg { width: 20px; height: 20px; fill: currentColor; flex: 0 0 auto; }
.mcp-installer-meta { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 8px 0 14px; color: var(--kt-rail-text, #9a9a9a); font: 11.5px/1.45 Consolas, monospace; }
.mcp-installer-meta a { color: var(--kt-accent); font-weight: 400; }
.mcp-install-steps { margin: 0; padding: 0; list-style: none; counter-reset: install; display: grid; gap: 10px; }
.mcp-install-steps li { position: relative; min-height: 40px; padding-block: 7px; padding-inline: 50px 10px; font-size: 13px; line-height: 1.6; }
.mcp-install-steps li::before { counter-increment: install; content: counter(install); position: absolute; inset-inline-start: 0; top: 3px; display: grid; place-items: center; width: 34px; height: 34px; border: 1px solid var(--kt-accent); border-radius: 50%; color: var(--kt-accent); font-size: 18px; }
.mcp-source-links { display: flex; flex-wrap: wrap; gap: 6px 24px; }
.mcp-coverage-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 32px; margin-bottom: 16px; }
.mcp-coverage-grid p { margin: 0; }
.mcp-coverage-grid strong, .mcp-coverage-grid span { display: block; }
.mcp-coverage-grid strong { margin-bottom: 5px; }
.mcp-card p, .mcp-card li { font-size: 13px; line-height: 1.65; }
.mcp-card p { margin: 0 0 14px; }
.mcp-card p:last-child { margin-bottom: 0; }
.mcp-card ul { margin: 0; padding-inline-start: 22px; }
.mcp-card li { margin-bottom: 4px; }
.mcp-example-grid { display: grid; gap: 10px; }
.mcp-example-grid code { display: block; padding: 12px 14px; border: 1px solid var(--kt-chrome-border, #1f1f1f); border-radius: 4px; background: var(--kt-bg, transparent); color: inherit; line-height: 1.5; }
.mcp-app-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.mcp-app-item { display: grid; align-content: start; gap: 8px; }
.mcp-app-item h3 { margin: 0; color: var(--kt-text, #fff); font-size: 15px; }
.mcp-app-item code { display: block; padding: 12px 14px; border: 1px solid var(--kt-chrome-border, #1f1f1f); border-radius: 4px; background: var(--kt-bg, transparent); color: inherit; font-size: 12px; line-height: 1.5; }
:global(html[data-kt-theme='black'] .mcp-value),
:global(html[data-kt-theme='black'] .mcp-example-grid code),
:global(html[data-kt-theme='black'] .mcp-app-item code) { background: #000; }
:global(html[dir='rtl'] .mcp-example-grid code),
:global(html[dir='rtl'] .mcp-app-item code) { direction: rtl; }
.mcp-app-item p { margin: 0; }
code { color: var(--kt-accent); overflow-wrap: anywhere; }
.mcp-card a { color: var(--kt-accent); }

@media (max-width: 892px) {
  .mcp-cols { grid-template-columns: minmax(0, 1fr); }
  .mcp-cols > * + * { border-top: 1px solid var(--kt-chrome-border, #1f1f1f); }
  .mcp-install-card { grid-template-columns: 1fr; }
  .mcp-install-card > .mcp-install-steps { margin-top: 18px; padding: 16px 0 0; border-inline-start: 0; border-top: 1px solid var(--kt-chrome-border, rgba(255, 255, 255, .14)); }
  .mcp-app-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 720px) {
  .mcp-coverage-grid { grid-template-columns: 1fr; }
  .mcp-app-grid { grid-template-columns: 1fr; }
  .mcp-hero { padding: 20px; }
  .mcp-stage { padding: 0 16px; }
  .mcp-setup small { font-size: 11px; }
  #mcp-connect-title, #mcp-linux-title { font-size: 27px; }
  .mcp-copy-row { flex-direction: column; }
  .mcp-hero { --mcp-heading-size: clamp(30px, 8vw, 44px); }
  /* No room beside the wordmark on phones: the GitHub link sits centered above the eyebrow. */
  .mcp-github { position: static; width: 44px; height: 44px; margin: -6px auto 6px; }
  .mcp-github svg { width: 32px; height: 32px; }
}

.mcp-page .mcp-lead,
.mcp-page .mcp-connect p:not(.mcp-eyebrow):not(.mcp-feedback),
.mcp-page .mcp-card p,
.mcp-page .mcp-card li { color: rgba(255, 255, 255, 0.85); }
html:not(.dark) .mcp-page .mcp-lead,
html:not(.dark) .mcp-page .mcp-connect p:not(.mcp-eyebrow):not(.mcp-feedback),
html:not(.dark) .mcp-page .mcp-card p,
html:not(.dark) .mcp-page .mcp-card li { color: rgba(0, 0, 0, 0.82); }
</style>
