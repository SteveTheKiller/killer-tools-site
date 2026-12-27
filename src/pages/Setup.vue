<script setup lang="ts">
import { useHead } from '@unhead/vue';
import { useCopy } from '@/composable/copy';

const { t } = useI18n();
const { copy } = useCopy();

// These forward to the newest file (public/setup). They are full addresses, so the Android app opens them in a browser.
// #windows gets the Windows file on any system. Without it, Linux would come straight back here.
const windowsUrl = 'https://killertools.net/setup/download#windows';
const linuxFiles = [
  { file: '.deb', url: 'https://killertools.net/setup/deb', systems: 'Ubuntu, Debian' },
  { file: '.rpm', url: 'https://killertools.net/setup/rpm', systems: 'Fedora, openSUSE' },
  { file: 'AppImage', url: 'https://killertools.net/setup/appimage', systems: '' },
];

// killertools.net/setup/download sends everyone but Windows here, with what the browser says about the system.
const route = useRoute();
const system = computed(() => String(route.query.system ?? ''));
const linuxSection = ref<HTMLElement>();
function isLikely(systems: string) {
  return system.value !== '' && systems.toLowerCase().split(', ').includes(system.value);
}
onMounted(() => {
  if (['linux', 'ubuntu', 'debian', 'fedora', 'opensuse'].includes(system.value)) {
    linuxSection.value?.scrollIntoView();
  }
});

const fileCommands = [
  { system: 'Ubuntu, Debian', command: 'sudo apt install ./KillerSetup-linux-amd64.deb' },
  { system: 'Fedora', command: 'sudo dnf install ./KillerSetup-linux-x86_64.rpm' },
  { system: 'openSUSE', command: 'sudo zypper install --allow-unsigned-rpm ./KillerSetup-linux-x86_64.rpm' },
];
const sourceCommands = [
  {
    system: 'Ubuntu, Debian',
    command: `sudo wget -nv -NP /usr/share/keyrings https://packages.killertools.net/killertools.gpg
sudo wget -nv -NP /etc/apt/sources.list.d https://packages.killertools.net/killertools.sources
sudo apt update
sudo apt install killersetup`,
  },
  {
    system: 'Fedora',
    command: `sudo curl -fsSL -o /etc/yum.repos.d/killertools.repo https://packages.killertools.net/killertools.repo
sudo dnf install killersetup`,
  },
  {
    system: 'openSUSE',
    command: `sudo zypper addrepo -f https://packages.killertools.net/killertools.repo
sudo zypper --gpg-auto-import-keys refresh killertools
sudo zypper install killersetup`,
  },
];
// From KillerSetup's README, "Command line".
const installCommands = [
  {
    system: 'Windows',
    note: 'pages.setup.cliWindows',
    commands: [
      { label: 'pages.setup.cliSome', command: '.\\KillerSetup.exe install KillerPDF KillerScan | Out-Host' },
      { label: 'pages.setup.cliAll', command: '.\\KillerSetup.exe install all --everyone --quiet | Out-Host' },
      { label: 'pages.setup.cliUpdate', command: '.\\KillerSetup.exe update | Out-Host' },
      { label: 'pages.setup.cliList', command: '.\\KillerSetup.exe list | Out-Host' },
    ],
  },
  {
    system: 'Linux',
    note: 'pages.setup.cliLinux',
    commands: [
      { label: 'pages.setup.cliSome', command: 'killersetup install KillerPDF KillerScan' },
      { label: 'pages.setup.cliAll', command: 'sudo killersetup install all --quiet' },
      { label: 'pages.setup.cliUpdate', command: 'killersetup update' },
      { label: 'pages.setup.cliList', command: 'killersetup list' },
    ],
  },
];
const windowsCommands = [
  { system: 'KillerPDF', command: '.\\KillerSetup.exe --app KillerPDF' },
  { system: 'All', command: '.\\KillerSetup.exe --app All' },
];

const apps = [
  { name: 'KillerPDF', url: 'https://killerpdf.net', icon: 'kp-icon', wordmark: 'killerpdf', tag: 'pages.about.tagKillerPdf' },
  { name: 'KillerNotes', url: 'https://killernotes.net', icon: 'kn-icon', wordmark: 'killernotes', tag: 'pages.about.tagKillerNotes' },
  { name: 'KillerScan', url: 'https://killerscan.net', icon: 'ks-icon', wordmark: 'killerscan', tag: 'pages.about.tagKillerScan' },
  { name: 'KillerShell', url: 'https://killershell.net', icon: 'ksh-icon', wordmark: 'killershell', tag: 'pages.about.tagKillerShell' },
  { name: 'The Killendar', url: 'https://killendar.net', icon: 'kd-icon', wordmark: 'killendar', tag: 'pages.about.tagKillendar' },
  { name: 'KillerBench', url: 'https://killerbench.net', icon: 'kb-icon', wordmark: 'killerbench', tag: 'pages.about.tagKillerBench' },
  { name: 'KillerShot', url: 'https://killershot.net', icon: 'kst-icon', wordmark: 'killershot', tag: 'pages.about.tagKillerShot' },
];

// Each line of a command in parts. A narrow screen breaks it only between them, after a space or a slash, never inside a switch or a file name.
function linesOf(command: string) {
  return command.split('\n').map(line => line.split(/(?<= )|(?<=[^./]\/)(?!\/)/));
}

function copyCommand(command: string, label: string) {
  copy(command, { notificationMessage: t('pages.mcp.copy.copied', { label }) });
}

// In right-to-left languages the dot of .NET, .deb and .rpm needs a mark, or it lands behind the word.
function text(key: string) {
  return t(key).replace(/\.(?=NET|deb|rpm)/g, '\u200E.');
}

const pageTitle = 'KillerSetup';
const pageDescription = computed(() => `${text('pages.setup.lead')} ${text('pages.setup.status')}`);
const pageUrl = 'https://killertools.net/setup';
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
  <main class="setup-page">
    <section class="setup-card setup-hero">
      <div class="setup-heading">
        <img class="setup-mark" src="/brand/killersetup-icon.png?v=2e20b531" alt="" width="256" height="256">
        <h1>
          <img class="on-dark" src="/brand/killersetup-wordmark-dark.png" alt="KillerSetup" width="1099" height="260">
          <img class="on-light" src="/brand/killersetup-wordmark-light.png" alt="KillerSetup" width="1099" height="260">
        </h1>
      </div>
      <p class="setup-lead">
        {{ text('pages.setup.lead') }}
      </p>
      <p class="setup-status">
        {{ text('pages.setup.status') }}
      </p>
      <p v-if="system === 'other'" class="setup-other">
        {{ text('pages.setup.otherSystem') }}
      </p>
    </section>

    <section id="windows" class="setup-card setup-cols" aria-labelledby="setup-windows">
      <div>
        <h2 id="setup-windows">
          Windows
        </h2>
        <p>{{ text('pages.setup.winIntro') }}</p>
        <a class="setup-download mcp-download" :href="windowsUrl">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z" /></svg>
          <span>{{ t('pages.mcp.setup.get') }}</span>
        </a>
        <p class="setup-small">
          {{ text('pages.setup.winNeeds') }}
        </p>
        <p>{{ text('pages.setup.winNotes') }}</p>
      </div>
      <ol class="setup-steps">
        <li><strong>{{ text('pages.setup.pickTitle') }}</strong> {{ text('pages.setup.pickBody') }}</li>
        <li><strong>{{ text('pages.setup.whoTitle') }}</strong> {{ text('pages.setup.whoBody') }}</li>
        <li><strong>{{ text('pages.setup.installTitle') }}</strong> {{ text('pages.setup.installBody') }}</li>
      </ol>
    </section>

    <section id="linux" ref="linuxSection" class="setup-card" aria-labelledby="setup-linux">
      <div class="setup-cols">
        <div>
          <h2 id="setup-linux">
            Linux
          </h2>
          <p>{{ text('pages.setup.linuxIntro') }}</p>
          <div class="setup-files">
            <a v-for="item in linuxFiles" :key="item.file" class="setup-file" :class="{ likely: isLikely(item.systems) }" :href="item.url">
              <b><bdi dir="ltr">{{ item.file }}</bdi></b>
              <small>{{ item.systems || text('pages.setup.appImageFor') }}</small>
              <small v-if="isLikely(item.systems)" class="setup-likely">{{ text('pages.setup.likely') }}</small>
            </a>
          </div>
          <p>{{ text('pages.setup.linuxNote') }}</p>
        </div>
        <ol class="setup-steps">
          <li><strong>{{ t('pages.mcp.setup.openTitle') }}</strong> {{ text('pages.setup.openBody') }}</li>
          <li><strong>{{ text('pages.setup.linuxPickTitle') }}</strong> {{ text('pages.setup.linuxPickBody') }}</li>
          <li><strong>{{ text('pages.setup.updatesTitle') }}</strong> {{ text('pages.setup.updatesBody') }}</li>
        </ol>
      </div>
      <h3>{{ text('pages.setup.folderTitle') }}</h3>
      <div class="setup-commands">
        <div v-for="item in fileCommands" :key="item.system" class="setup-command">
          <span class="setup-system">{{ item.system }}</span>
          <code dir="ltr"><span v-for="line in linesOf(item.command)" :key="line.join('')"><template v-for="(part, at) in line" :key="at"><b>{{ part }}</b><wbr></template></span></code>
          <button type="button" class="setup-copy" @click="copyCommand(item.command, item.system)">
            {{ t('pages.mcp.actions.copyCommand') }}
          </button>
        </div>
      </div>
      <p class="setup-exact">
        {{ text('pages.setup.unsignedNote') }}
      </p>
      <h3>{{ text('pages.setup.sourceTitle') }}</h3>
      <p>{{ text('pages.setup.sourceBody') }}</p>
      <div class="setup-commands">
        <div v-for="item in sourceCommands" :key="item.system" class="setup-command">
          <span class="setup-system">{{ item.system }}</span>
          <code dir="ltr"><span v-for="line in linesOf(item.command)" :key="line.join('')"><template v-for="(part, at) in line" :key="at"><b>{{ part }}</b><wbr></template></span></code>
          <button type="button" class="setup-copy" @click="copyCommand(item.command, item.system)">
            {{ t('pages.mcp.actions.copyCommand') }}
          </button>
        </div>
      </div>
    </section>

    <section id="command-line" class="setup-card" aria-labelledby="setup-command-line">
      <h2 id="setup-command-line">
        {{ text('pages.setup.cliTitle') }}
      </h2>
      <p class="setup-exact">
        {{ text('pages.setup.cliIntro') }}
      </p>
      <template v-for="group in installCommands" :key="group.system">
        <h3>{{ group.system }}</h3>
        <div class="setup-commands">
          <div v-for="item in group.commands" :key="item.command" class="setup-command">
            <span class="setup-system">{{ text(item.label) }}</span>
            <code dir="ltr"><span v-for="line in linesOf(item.command)" :key="line.join('')"><template v-for="(part, at) in line" :key="at"><b>{{ part }}</b><wbr></template></span></code>
            <button type="button" class="setup-copy" @click="copyCommand(item.command, group.system)">
              {{ t('pages.mcp.actions.copyCommand') }}
            </button>
          </div>
        </div>
        <p class="setup-exact">
          {{ text(group.note) }}
        </p>
      </template>
      <h3>{{ text('pages.setup.cliTick') }}</h3>
      <p>{{ text('pages.setup.cliBody') }}</p>
      <div class="setup-commands">
        <div v-for="item in windowsCommands" :key="item.system" class="setup-command">
          <code dir="ltr"><span v-for="line in linesOf(item.command)" :key="line.join('')"><template v-for="(part, at) in line" :key="at"><b>{{ part }}</b><wbr></template></span></code>
          <button type="button" class="setup-copy" @click="copyCommand(item.command, 'KillerSetup')">
            {{ t('pages.mcp.actions.copyCommand') }}
          </button>
        </div>
      </div>
      <p>{{ text('pages.setup.cliName') }}</p>
    </section>

    <section id="apps" class="setup-card" aria-labelledby="setup-apps">
      <h2 id="setup-apps">
        {{ text('pages.setup.appsTitle') }}
      </h2>
      <div class="setup-apps">
        <a v-for="app in apps" :key="app.name" class="setup-app" :href="app.url" target="_blank" rel="noopener">
          <img class="setup-app-icon" :src="`/brand/${app.icon}.png`" alt="" width="66" height="66">
          <span class="setup-app-body">
            <img class="setup-app-wordmark on-dark" :src="`/brand/${app.wordmark}-wordmark-dark.png`" :alt="app.name">
            <img class="setup-app-wordmark on-light" :src="`/brand/${app.wordmark}-wordmark-light.png`" :alt="app.name">
            <span class="setup-app-tag">{{ t(app.tag) }}</span>
          </span>
        </a>
        <RouterLink class="setup-app" to="/mcp">
          <img class="setup-app-icon" src="/brand/mcp.png?v=c11f3506" alt="" width="66" height="66">
          <span class="setup-app-body">
            <span class="setup-app-name">Killer<span class="on-marker">MCP</span></span>
            <span class="setup-app-tag">{{ text('pages.setup.tagKillerMcp') }}</span>
          </span>
        </RouterLink>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* The cards, buttons, steps and copy rows are the MCP page's. */
.setup-page { display: flex; flex-direction: column; gap: 20px; width: min(100%, 1360px); margin: 0 auto; padding: 14px 0 32px; font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace; }
.setup-card { padding: 22px; border: 1px solid var(--kt-chrome-border, #1f1f1f); border-radius: 6px; background: var(--kt-grain-img, url('/grain-a12.png')) 0 0 / 256px 256px repeat, var(--kt-modal, #0a0a0a); scroll-margin-top: 12px; }
.setup-hero { text-align: center; }
.setup-heading { display: flex; align-items: center; justify-content: center; gap: .24em; font-size: clamp(34px, calc(5vw / var(--ui-scale)), 58px); direction: ltr; }
.setup-mark { flex: none; width: 1.62em; height: 1.62em; object-fit: contain; }
/* The art has empty room under the ink, which the margin takes back. */
h1 { flex: 0 1 7.6em; min-width: 0; margin: 0 0 -.3em; font-size: 1em; line-height: 0; }
h1 img { width: 100%; height: auto; }
h1 .on-light, html:not(.dark) h1 .on-dark { display: none; }
html:not(.dark) h1 .on-light { display: inline; }
h2 { margin: 0 0 10px; color: var(--kt-accent); font-family: var(--kt-font-page-title); font-size: 30px; font-weight: normal; line-height: 1.2; }
h3 { margin: 20px 0 6px; color: var(--kt-text, #fff); font-size: 15px; }
html:not(.dark) h3 { color: var(--kt-text, #111); }
p { margin: 0 0 12px; font-size: 13px; line-height: 1.6; color: rgba(255, 255, 255, .85); }
html:not(.dark) p { color: rgba(0, 0, 0, .82); }
.setup-card > p:last-child { margin-bottom: 0; }
.setup-lead { max-width: 640px; margin: 16px auto 10px; font-size: 16px; }
.setup-page .setup-status { margin: 0; color: var(--kt-accent); font-size: 15px; }
.setup-page .setup-other { width: fit-content; max-width: 640px; margin: 14px auto 0; padding: 10px 16px; border: 1px solid var(--kt-accent); border-radius: 6px; font-size: 14px; }
.setup-page .setup-small { color: var(--kt-rail-text, #9a9a9a); font-size: 12px; }

.setup-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 32px; align-items: start; }
.setup-steps { display: grid; gap: 10px; align-self: center; margin: 0; padding: 0; padding-inline-start: 32px; border-inline-start: 1px solid var(--kt-chrome-border, rgba(255, 255, 255, .14)); list-style: none; counter-reset: step; }
.setup-steps li { position: relative; min-height: 40px; padding-block: 7px; padding-inline-start: 50px; font-size: 13px; line-height: 1.6; }
.setup-steps li::before { counter-increment: step; content: counter(step); position: absolute; inset-inline-start: 0; top: 3px; display: grid; place-items: center; width: 34px; height: 34px; border: 1px solid var(--kt-accent); border-radius: 50%; color: var(--kt-accent); font-size: 18px; }

.setup-download { display: flex; align-items: center; justify-content: center; gap: 12px; width: 100%; margin: 2px 0 8px; padding: 14px 18px; border-radius: 6px; background: var(--kt-accent); color: var(--kt-modal, #0a0a0a) !important; font-size: 17px; font-weight: 700; text-align: center; text-decoration: none; transition: filter .15s; }
.setup-download svg { flex: none; width: 20px; height: 20px; fill: currentColor; }
.setup-download:hover, .setup-download:focus-visible { filter: brightness(1.18); }
.setup-download:active { filter: brightness(.92); }
.setup-download:focus-visible { outline: 2px solid var(--kt-text, #fff); outline-offset: 3px; }
html:not(.dark) .setup-download:focus-visible { outline-color: var(--kt-text, #111); }
.setup-files { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 2px 0 12px; }
.setup-file { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 10px 8px; border: 1px solid var(--kt-accent); border-radius: 6px; color: var(--kt-text, #fff) !important; line-height: 1.3; text-align: center; text-decoration: none; transition: background .12s; }
.setup-file b { font-size: 16px; }
.setup-file small { color: var(--kt-rail-text, #9a9a9a); font-size: 12px; }
.setup-file:hover { background: color-mix(in srgb, var(--kt-accent) 12%, transparent); }
.setup-file:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: 3px; }
html:not(.dark) .setup-file { color: var(--kt-text, #111) !important; }
.setup-file.likely { background: color-mix(in srgb, var(--kt-accent) 16%, transparent); box-shadow: inset 0 0 0 1px var(--kt-accent); }
.setup-file.likely:hover { background: color-mix(in srgb, var(--kt-accent) 26%, transparent); }
.setup-file .setup-likely { color: var(--kt-accent); font-weight: 700; }
html[data-kt-theme='light'] .setup-file.likely { background: var(--kt-accent-sel); }
html[data-kt-theme='light'] .setup-file.likely:hover { filter: brightness(1.08); }
html[data-kt-theme='light'] .setup-file.likely small { color: #24231c; }

.setup-commands { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; margin-bottom: 12px; }
.setup-card > .setup-commands:last-child { margin-bottom: 0; }
.setup-command { display: flex; flex-wrap: wrap; align-items: stretch; gap: 4px 10px; }
.setup-system { flex: 1 0 100%; color: var(--kt-rail-text, #9a9a9a); font-size: 12px; }
code { flex: 1; min-width: 0; padding: 12px 14px; color: var(--kt-accent); overflow-x: auto; border: 1px solid var(--kt-chrome-border, #1f1f1f); border-radius: 4px; background: var(--kt-bg, transparent); font: inherit; font-size: 13px; line-height: 1.6; }
/* The font joins two dashes or slashes into one sign. Here each is shown as it has to be typed. */
code, .setup-exact { font-variant-ligatures: no-contextual; }
/* What wraps is set in, so the start of the next command can be seen. */
code span { display: block; padding-inline-start: 2ch; text-indent: -2ch; }
code b { font-weight: inherit; white-space: nowrap; }
@media (max-width: 359px) {
  code { padding: 10px 8px; font-size: 11px; }
}
:global(html[data-kt-theme='black'] .setup-page code) { background: #000; }
.setup-copy { align-self: flex-start; min-height: 43px; padding: 9px 16px; border: 1px solid var(--kt-accent); border-radius: 4px; background: transparent; color: var(--kt-accent); font: inherit; font-size: 13px; cursor: pointer; }
.setup-copy:hover, .setup-copy:focus-visible { background: var(--kt-accent); color: var(--kt-modal, #0a0a0a); }
.setup-copy:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: 3px; }

.setup-apps { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 24px; }
.setup-app { display: flex; align-items: center; gap: 8px; padding: 8px; border-radius: 6px; color: inherit; text-decoration: none; transition: background .15s; }
.setup-app:hover { background: color-mix(in srgb, var(--kt-accent) 10%, transparent); text-decoration: none; }
.setup-app:focus-visible { outline: 2px solid var(--kt-accent); }
.setup-app-icon { flex: none; width: 66px; height: 66px; object-fit: contain; }
.setup-app-body { display: flex; flex: 1; flex-direction: column; align-items: flex-start; min-width: 0; }
.setup-app-wordmark { display: block; width: auto; max-width: 100%; height: auto; max-height: 50px; margin: -1px 0 -3px; }
.setup-app-wordmark.on-light, html:not(.dark) .setup-app-wordmark.on-dark { display: none; }
html:not(.dark) .setup-app-wordmark.on-light { display: block; }
.setup-app-name { display: inline-block; direction: ltr; color: var(--kt-text, #fff); font-family: var(--kt-font-wordmark); font-size: 31px; line-height: 44px; white-space: nowrap; }
.setup-app-name span { color: #ff2bbd; font-family: var(--kt-font-accent); font-size: 1.28em; line-height: 1; }
html:not(.dark) .setup-app-name { color: var(--kt-text, #111); }
html[data-kt-theme='light'] .setup-app-name { isolation: isolate; }
html[data-kt-theme='light'] .setup-app-name span { --accent: #ff7ad0; padding: 0 2px; color: #24231c; isolation: auto; }
.setup-app-tag { color: var(--kt-rail-text, #9a9a9a); font-size: 12.5px; }

@media (max-width: 892px) {
  .setup-cols { grid-template-columns: minmax(0, 1fr); }
  .setup-steps { margin-top: 8px; padding: 16px 0 0; border-top: 1px solid var(--kt-chrome-border, rgba(255, 255, 255, .14)); border-inline-start: 0; }
}
@media (max-width: 720px) {
  .setup-card { padding: 20px 16px; }
  h2 { font-size: 27px; }
  .setup-files, .setup-apps { grid-template-columns: minmax(0, 1fr); }
  .setup-command { flex-flow: column nowrap; }
  .setup-system { flex: none; }
  .setup-copy { align-self: stretch; }
  .setup-app-wordmark { max-height: 42px; }
  .setup-app-name { font-size: 26px; line-height: 38px; }
}
</style>
