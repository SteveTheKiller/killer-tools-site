<script setup lang="ts">
import { useHead } from '@unhead/vue';
import CommandRows from '@/components/CommandRows.vue';
import PageTabs from '@/components/PageTabs.vue';
import SetupFilm from '@/components/SetupFilm.vue';
import TextLines from '@/components/TextLines.vue';
import { sentences } from '@/utils/sentences';

const { t, locale } = useI18n();
const route = useRoute();

// In right-to-left languages the dot of .NET, .deb and .rpm needs a mark, or it lands behind the word.
function text(key: string) {
  return t(key).replace(/\.(?=NET|deb|rpm)/g, '\u200E.');
}

// The first sentence of a tab's text stands under its heading, and the others go with the details.
const lead = (key: string) => sentences(text(key), locale.value)[0];
const details = (key: string) => sentences(text(key), locale.value).slice(1);

const tabs = computed(() => [
  { id: 'windows', label: 'Windows' },
  { id: 'linux', label: 'Linux' },
  { id: 'command-line', label: text('pages.setup.cliTitle') },
  { id: 'apps', label: text('pages.setup.appsTitle') },
]);

// killertools.net/setup/download sends everyone but Windows here, with what the browser says about the system.
// An address that says nothing gets the same look at the browser.
function linuxOf(agent: string) {
  return /Linux/.test(agent) && !/Android/.test(agent)
    ? (/Ubuntu|Debian|Fedora|openSUSE/i.exec(agent) ?? ['linux'])[0].toLowerCase()
    : '';
}
const system = String(route.query.system ?? '') || linuxOf(navigator.userAgent);
const onLinux = ['linux', 'ubuntu', 'debian', 'fedora', 'opensuse'].includes(system);

// These forward to the newest file (public/setup/download). They are full addresses, so the Android app opens them in a browser.
const downloadUrl = 'https://killertools.net/setup/download';

// The ids are in people's links: /setup/deb opens this page at #deb.
const linuxFiles = [
  {
    id: 'deb',
    file: '.deb',
    name: 'KillerSetup-linux-amd64.deb',
    systems: 'Ubuntu, Debian',
    install: [{ name: 'Ubuntu, Debian', command: 'sudo apt install ./KillerSetup-linux-amd64.deb' }],
    source: [{
      name: 'Ubuntu, Debian',
      command: `sudo wget -nv -NP /usr/share/keyrings https://packages.killertools.net/killertools.gpg
sudo wget -nv -NP /etc/apt/sources.list.d https://packages.killertools.net/killertools.sources
sudo apt update
sudo apt install killersetup`,
    }],
  },
  {
    id: 'rpm',
    file: '.rpm',
    name: 'KillerSetup-linux-x86_64.rpm',
    systems: 'Fedora, openSUSE',
    install: [
      { name: 'Fedora', text: 'Fedora', command: 'sudo dnf install ./KillerSetup-linux-x86_64.rpm' },
      { name: 'openSUSE', text: 'openSUSE', command: 'sudo zypper install --allow-unsigned-rpm ./KillerSetup-linux-x86_64.rpm' },
    ],
    source: [
      {
        name: 'Fedora',
        text: 'Fedora',
        command: `sudo curl -fsSL -o /etc/yum.repos.d/killertools.repo https://packages.killertools.net/killertools.repo
sudo dnf install killersetup`,
      },
      {
        name: 'openSUSE',
        text: 'openSUSE',
        command: `sudo zypper addrepo -f https://packages.killertools.net/killertools.repo
sudo zypper --gpg-auto-import-keys refresh killertools
sudo zypper install killersetup`,
      },
    ],
  },
  {
    id: 'appimage',
    file: 'AppImage',
    name: 'KillerSetup-x86_64.AppImage',
    systems: '',
    install: [{
      name: 'AppImage',
      command: `chmod +x KillerSetup-x86_64.AppImage
./KillerSetup-x86_64.AppImage`,
    }],
    source: [],
  },
];
function isLikely(systems: string) {
  return system !== '' && systems.toLowerCase().split(', ').includes(system);
}
const chosenFile = ref((linuxFiles.find(({ systems }) => isLikely(systems)) ?? linuxFiles[0]).id);
const linuxFile = computed(() => linuxFiles.find(({ id }) => id === chosenFile.value)!);
watch(() => route.hash, (hash) => {
  if (linuxFiles.some(({ id }) => `#${id}` === hash)) {
    chosenFile.value = hash.slice(1);
  }
}, { immediate: true });

const linuxSteps = computed(() => chosenFile.value === 'appimage'
  ? [
      { title: text('pages.setup.appImageOpen'), body: '' },
      { title: text('pages.setup.pickTitle'), body: text('pages.setup.pickBody') },
      { title: text('pages.setup.installTitle'), body: text('pages.setup.appImageInstall') },
    ]
  : [
      { title: t('pages.mcp.setup.openTitle'), body: text('pages.setup.openBody') },
      { title: text('pages.setup.linuxPickTitle'), body: text('pages.setup.linuxPickBody') },
      { title: text('pages.setup.updatesTitle'), body: text('pages.setup.updatesBody') },
    ]);

// From KillerSetup's README, "Command line", and its own help. KillerSetup.exe is a windowed program, so PowerShell doesn't
// wait for it and gets no exit code. A pipe makes it wait, and "after" puts it on what is copied.
interface Row { text: string, command: string }
const commandLines: Record<string, { note: string, after: string, commands: Row[], options: Row[] }> = {
  Windows: {
    note: 'pages.setup.cliWindows',
    after: ' | Out-Host',
    commands: [
      { command: '.\\KillerSetup.exe install KillerPDF KillerScan', text: 'pages.setup.cliSome' },
      { command: '.\\KillerSetup.exe install all --everyone --quiet', text: 'pages.setup.cliAll' },
      { command: '.\\KillerSetup.exe update', text: 'pages.setup.cliUpdate' },
      { command: '.\\KillerSetup.exe list', text: 'pages.setup.cliList' },
    ],
    options: [
      { command: '--quiet', text: 'pages.setup.cliQuiet' },
      { command: '--everyone', text: 'pages.setup.cliEveryone' },
      { command: '--app KillerPDF\n--app All', text: 'pages.setup.cliBody' },
      { command: 'KillerSetup-KillerPDF.exe', text: 'pages.setup.cliName' },
    ],
  },
  Linux: {
    note: 'pages.setup.cliLinux',
    after: '',
    commands: [
      { command: 'killersetup install KillerPDF KillerScan', text: 'pages.setup.cliSome' },
      { command: 'sudo killersetup install all --quiet', text: 'pages.setup.cliAll' },
      { command: 'killersetup update', text: 'pages.setup.cliUpdate' },
      { command: 'killersetup list', text: 'pages.setup.cliList' },
    ],
    options: [{ command: '--quiet', text: 'pages.setup.cliQuiet' }],
  },
};
const chosenSystem = ref(onLinux ? 'Linux' : 'Windows');
const commandLine = computed(() => commandLines[chosenSystem.value]);
const commandRows = computed(() => commandLine.value.commands.map(row => ({ command: row.command, text: text(row.text), name: 'KillerSetup', copy: row.command + commandLine.value.after })));
const optionRows = computed(() => commandLine.value.options.map(row => ({ command: row.command, text: text(row.text) })));

const apps = [
  { name: 'KillerPDF', url: 'https://killerpdf.net', icon: 'kp-icon', wordmark: 'killerpdf', tag: 'pages.about.tagKillerPdf' },
  { name: 'KillerNotes', url: 'https://killernotes.net', icon: 'kn-icon', wordmark: 'killernotes', tag: 'pages.about.tagKillerNotes' },
  { name: 'KillerScan', url: 'https://killerscan.net', icon: 'ks-icon', wordmark: 'killerscan', tag: 'pages.about.tagKillerScan' },
  { name: 'KillerShell', url: 'https://killershell.net', icon: 'ksh-icon', wordmark: 'killershell', tag: 'pages.about.tagKillerShell' },
  { name: 'The Killendar', url: 'https://killendar.net', icon: 'kd-icon', wordmark: 'killendar', tag: 'pages.about.tagKillendar' },
  { name: 'KillerBench', url: 'https://killerbench.net', icon: 'kb-icon', wordmark: 'killerbench', tag: 'pages.about.tagKillerBench' },
  { name: 'KillerShot', url: 'https://killershot.net', icon: 'kst-icon', wordmark: 'killershot', tag: 'pages.about.tagKillerShot' },
];

const pageTitle = computed(() => `KillerSetup | ${text('metadata.setupTitle')}`);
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
    { name: 'twitter:title', content: pageTitle },
    { name: 'twitter:description', content: pageDescription },
  ],
});
</script>

<template>
  <main class="setup-page">
    <section class="setup-hero">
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

    <PageTabs label="KillerSetup" :tabs="tabs" :initial="onLinux ? 'linux' : 'windows'">
      <template #windows>
        <div class="setup-body">
          <h2>{{ text('pages.setup.winHeading') }}</h2>
          <p>{{ lead('pages.setup.winIntro') }}</p>
          <div class="setup-cols">
            <div>
              <a class="setup-download mcp-download" :href="`${downloadUrl}#windows`">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z" /></svg>
                <span>{{ t('pages.mcp.setup.get') }}</span>
              </a>
              <p class="setup-small">
                {{ text('pages.setup.winNeeds') }}
              </p>
              <TextLines list :text="[...details('pages.setup.winIntro'), text('pages.setup.winNotes')].join(' ')" />
            </div>
            <ol class="setup-steps">
              <li><strong>{{ text('pages.setup.pickTitle') }}</strong> <TextLines :text="text('pages.setup.pickBody')" /></li>
              <li><strong>{{ text('pages.setup.whoTitle') }}</strong> <TextLines :text="text('pages.setup.whoBody')" /></li>
              <li><strong>{{ text('pages.setup.installTitle') }}</strong> <TextLines :text="text('pages.setup.installBody')" /></li>
            </ol>
          </div>
        </div>
      </template>

      <template #linux>
        <div class="setup-body">
          <h2>{{ text('pages.setup.linuxHeading') }}</h2>
          <p>{{ lead('pages.setup.linuxIntro') }}</p>
          <div class="setup-cols">
            <div>
              <div class="setup-switch setup-files" role="radiogroup" aria-labelledby="tab-linux">
                <label v-for="item in linuxFiles" :id="item.id" :key="item.id">
                  <input v-model="chosenFile" type="radio" name="setup-file" :value="item.id">
                  <b><bdi dir="ltr">{{ item.file }}</bdi></b>
                  <small>{{ item.systems || text('pages.setup.appImageFor') }}</small>
                  <small v-if="isLikely(item.systems)" class="setup-likely">{{ text('pages.setup.likely') }}</small>
                </label>
              </div>
              <a class="setup-download mcp-download" :href="`${downloadUrl}#${linuxFile.id}`">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3h2v9l3.5-3.5 1.4 1.4L12 15.8 6.1 9.9l1.4-1.4L11 12V3zM4 18h16v2H4v-2z" /></svg>
                <span>{{ t('pages.mcp.setup.get') }}</span>
              </a>
              <p class="setup-small">
                <bdi dir="ltr">{{ linuxFile.name }}</bdi>
              </p>
              <TextLines list :text="[...details('pages.setup.linuxIntro'), text('pages.setup.linuxNote')].join(' ')" />
            </div>
            <ol class="setup-steps">
              <li v-for="step in linuxSteps" :key="step.title">
                <strong>{{ step.title }}</strong> <TextLines v-if="step.body" :text="step.body" />
              </li>
            </ol>
          </div>
          <h3>{{ text(linuxFile.id === 'appimage' ? 'pages.setup.appImageTitle' : 'pages.setup.folderTitle') }}</h3>
          <CommandRows :rows="linuxFile.install" />
          <p v-if="linuxFile.id === 'rpm'" class="setup-exact">
            <TextLines :text="text('pages.setup.unsignedNote')" />
          </p>
          <details v-if="linuxFile.source.length" class="setup-more">
            <summary>{{ text('pages.setup.sourceTitle') }}</summary>
            <p><TextLines :text="text('pages.setup.sourceBody')" /></p>
            <CommandRows :rows="linuxFile.source" />
          </details>
        </div>
      </template>

      <template #command-line>
        <div class="setup-body">
          <h2>{{ text('pages.setup.cliHeading') }}</h2>
          <p>{{ lead('pages.setup.cliIntro') }}</p>
          <CommandRows :rows="commandRows">
            <div class="setup-switch" role="radiogroup" aria-labelledby="tab-command-line">
              <label v-for="(_, name) in commandLines" :key="name">
                <input v-model="chosenSystem" type="radio" name="setup-system" :value="name">
                <b>{{ name }}</b>
              </label>
            </div>
          </CommandRows>
          <TextLines class="setup-exact" list :text="[text(commandLine.note), ...details('pages.setup.cliIntro')].join(' ')" />
          <h3>{{ text('pages.setup.cliOptions') }}</h3>
          <CommandRows :rows="optionRows" />
        </div>
      </template>

      <template #apps>
        <div class="setup-body setup-apps">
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
      </template>
    </PageTabs>

    <SetupFilm />
  </main>
</template>

<style scoped>
/* The header card, buttons and steps are the MCP page's. */
.setup-page { display: flex; flex-direction: column; gap: 20px; width: min(100%, 1360px); margin: 0 auto; padding: 14px 0 32px; font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace; }
.setup-hero { padding: 22px; border: 1px solid var(--kt-chrome-border, #1f1f1f); border-radius: 6px; background: var(--kt-grain-img, url('/grain-a12.png')) 0 0 / 256px 256px repeat, var(--kt-modal, #0a0a0a); text-align: center; }
.setup-heading { display: flex; align-items: center; justify-content: center; gap: .24em; font-size: clamp(34px, calc(5vw / var(--ui-scale)), 58px); direction: ltr; }
.setup-mark { flex: none; width: 1.62em; height: 1.62em; object-fit: contain; }
/* The art has empty room under the ink, which the margin takes back. */
h1 { flex: 0 1 7.6em; min-width: 0; margin: 0 0 -.3em; font-size: 1em; line-height: 0; }
h1 img { width: 100%; height: auto; }
h1 .on-light, html:not(.dark) h1 .on-dark { display: none; }
html:not(.dark) h1 .on-light { display: inline; }
h2 { margin: 0 0 8px; color: var(--kt-accent); font-family: var(--kt-font-page-title); font-size: 24px; font-weight: normal; }
h3 { margin: 18px 0 6px; color: var(--kt-text, #fff); font-size: 13px; font-weight: 700; }
html:not(.dark) h3 { color: var(--kt-text, #111); }
p { margin: 0 0 12px; font-size: 13px; line-height: 1.6; color: rgba(255, 255, 255, .85); }
html:not(.dark) p { color: rgba(0, 0, 0, .82); }
.setup-lead { max-width: 640px; margin: 16px auto 10px; font-size: 16px; }
.setup-page .setup-status { margin: 0; color: var(--kt-accent); font-size: 15px; }
.setup-page .setup-other { width: fit-content; max-width: 640px; margin: 14px auto 0; padding: 10px 16px; border: 1px solid var(--kt-accent); border-radius: 6px; font-size: 14px; }
.setup-page .setup-small { color: var(--kt-rail-text, #9a9a9a); font-size: 12px; }
/* The font joins two dashes into one sign. Here each is shown as it has to be typed. */
.setup-exact { font-variant-ligatures: no-contextual; }

.setup-body { padding: 22px 0; }
.setup-body > :last-child, .setup-body > .setup-cols p:last-child { margin-bottom: 0; }
.setup-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 32px; align-items: start; }
.setup-steps { display: grid; gap: 10px; margin: 0; padding: 0; padding-inline-start: 32px; border-inline-start: 1px solid var(--kt-chrome-border, rgba(255, 255, 255, .14)); list-style: none; counter-reset: step; }
.setup-steps li { position: relative; padding-inline-start: 24px; font-size: 13px; line-height: 1.6; }
.setup-steps li::before { counter-increment: step; content: counter(step) "."; position: absolute; inset-inline-start: 0; color: var(--kt-accent); }

.setup-download { display: flex; align-items: center; justify-content: center; gap: 8px; width: fit-content; max-width: 100%; margin: 2px 0 8px; padding: 7px 14px; border-radius: 4px; background: var(--kt-accent); color: var(--kt-modal, #0a0a0a) !important; font-size: 14px; font-weight: 700; text-align: center; text-decoration: none; transition: filter .15s; }
.setup-download svg { flex: none; width: 15px; height: 15px; fill: currentColor; }
.setup-download:hover, .setup-download:focus-visible { filter: brightness(1.18); }
.setup-download:active { filter: brightness(.92); }
.setup-download:focus-visible { outline: 2px solid var(--kt-text, #fff); outline-offset: 3px; }
html:not(.dark) .setup-download:focus-visible { outline-color: var(--kt-text, #111); }

/* A choice in a line of text: the chosen word is underlined. */
.setup-switch { display: flex; flex-wrap: wrap; gap: 2px 18px; font-size: 13px; line-height: 1.5; }
.setup-switch label { position: relative; padding: 2px 0; border-bottom: 2px solid transparent; color: var(--kt-rail-text, #9a9a9a); cursor: pointer; }
/* The browser's own circle lies over the words, unseen. */
.setup-switch input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.setup-switch b { font-weight: inherit; }
.setup-switch small { margin-inline-start: 6px; font-size: 12px; }
.setup-switch .setup-likely { color: var(--kt-accent); }
.setup-switch label:hover, .setup-switch label:has(:checked) { color: var(--kt-text, #fff); }
html:not(.dark) .setup-switch label:hover, html:not(.dark) .setup-switch label:has(:checked) { color: var(--kt-text, #111); }
.setup-switch label:has(:checked) { border-bottom-color: var(--kt-accent); }
.setup-switch label:has(:checked) b { font-weight: 700; }
.setup-switch label:has(:focus-visible) { outline: 2px solid var(--kt-accent); outline-offset: 3px; }
.setup-files { margin: 2px 0 12px; }

.setup-more { margin-top: 16px; }
.setup-more summary { width: fit-content; color: var(--kt-accent); font-size: 13px; cursor: pointer; }
.setup-more summary:hover { text-decoration: underline; }
.setup-more summary:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: 3px; }
.setup-more p { margin-top: 10px; }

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
  .setup-hero { padding: 20px 16px; }
  .setup-body { padding: 16px 0; }
  .setup-apps { grid-template-columns: minmax(0, 1fr); }
  .setup-switch label { padding-block: 8px; }
  .setup-files { flex-direction: column; align-items: flex-start; }
  .setup-app-wordmark { max-height: 42px; }
  .setup-app-name { font-size: 26px; line-height: 38px; }
}
</style>
