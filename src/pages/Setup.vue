<script setup lang="ts">
import { useHead } from '@unhead/vue';
import AppIcons from '@/components/AppIcons.vue';
import CommandRows from '@/components/CommandRows.vue';
import PageTop from '@/components/PageTop.vue';
import SetupFilm from '@/components/SetupFilm.vue';
import TextLines from '@/components/TextLines.vue';
import { useHashScroll } from '@/composable/hashScroll';
import { linuxOf } from '@/utils/linuxSystem';
import { picture } from '@/utils/px';
import { sentences } from '@/utils/sentences';
import { windowsLine } from '@/utils/setupFile';
import { setupForLinux } from '@/utils/setupForLinux';

const { t, locale } = useI18n();
const route = useRoute();
useHashScroll();

// In right-to-left languages the dot of .NET, .deb and .rpm needs a mark, or it lands behind the word.
function text(key: string) {
  return t(key).replace(/\.(?=NET|deb|rpm)/g, '\u200E.');
}

// The first sentence of a section's text stands under its heading, and the others go with the details.
const sentence = (key: string, at: number) => sentences(text(key), locale.value)[at];
const lead = (key: string) => sentence(key, 0);
const details = (key: string) => sentences(text(key), locale.value).slice(1);

// killertools.net/setup/download sends everyone but Windows here, with what the browser says about the system.
// An address that says nothing gets the same look at the browser.
const system = String(route.query.system ?? '') || linuxOf(navigator.userAgent);
const onLinux = ['linux', 'ubuntu', 'debian', 'fedora', 'opensuse'].includes(system);

// These start the download of the newest file (public/setup/download), in a tab of their own. The Android app opens them
// itself and gives the file to the browser.
const downloadUrl = 'https://killertools.net/setup/download';
const arrow = 'M11 4h2v7h3l-4 5-4-5h3V4zM5 18h14v2H5z';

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

// Three facts about the version for the visitor's system.
const facts = computed(() => onLinux
  ? [sentence('pages.setup.winIntro', 2), sentence('pages.setup.linuxIntro', 1), sentence('pages.setup.linuxNote', 0)]
  : [sentence('pages.setup.winIntro', 2), sentence('pages.setup.winNotes', 1), sentence('pages.setup.winNotes', 0)]);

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
// Thai shows its sentences without the periods they are split at.
const optionText = (key: string) => locale.value === 'th' ? sentences(text(key), 'th').join(' ') : text(key);
const optionRows = computed(() => commandLine.value.options.map(row => ({ command: row.command, text: optionText(row.text) })));

const apps = [
  { name: 'KillerPDF', url: 'https://killerpdf.net', icon: 'kp-icon.png' },
  { name: 'KillerNotes', url: 'https://killernotes.net', icon: 'kn-icon.png' },
  { name: 'KillerScan', url: 'https://killerscan.net', icon: 'ks-icon.png' },
  { name: 'KillerShell', url: 'https://killershell.net', icon: 'ksh-icon.png' },
  { name: 'The Killendar', url: 'https://killendar.net', icon: 'kd-icon.png' },
  { name: 'KillerBench', url: 'https://killerbench.net', icon: 'kb-icon.png' },
  { name: 'KillerShot', url: 'https://killershot.net', icon: 'kst-icon.png' },
  { name: 'KillerMCP', url: '/mcp', icon: 'mcp.png?v=c11f3506' },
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
    <PageTop id="windows" :download="`${downloadUrl}#${onLinux ? linuxFile.id : 'windows'}`" :download-line="onLinux ? linuxFile.name : windowsLine" :facts="facts" class="setup-top">
      <template #name>
        <div class="setup-heading">
          <img class="setup-mark" v-bind="picture('/brand/killersetup-icon.png?v=2e20b531', 162)" alt="">
          <h1>
            <img class="on-dark" v-bind="picture('/brand/killersetup-wordmark-dark.png', 441)" alt="KillerSetup">
            <img class="on-light" v-bind="picture('/brand/killersetup-wordmark-light.png', 441)" alt="KillerSetup">
          </h1>
        </div>
      </template>
      <p>
        {{ text('pages.setup.lead') }}
      </p>
      <p v-if="system === 'other'">
        {{ text('pages.setup.otherSystem') }}
      </p>
      <template #others>
        <a v-if="onLinux" class="kt-search-btn kt-cut kt-cut-gray page-other" :href="`${downloadUrl}#windows`" target="_blank" rel="noopener">{{ text('pages.setup.winHeading') }}</a>
        <RouterLink v-else class="kt-search-btn kt-cut kt-cut-gray page-other" :to="{ query: route.query, hash: '#linux' }">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="arrow" /></svg>
          {{ setupForLinux[locale] ?? setupForLinux.en }}
        </RouterLink>
      </template>
      <template #window>
        <SetupFilm />
      </template>
      <template #icons>
        <AppIcons id="apps" :apps="apps" :label="text('pages.setup.appsTitle')" />
      </template>
    </PageTop>

    <div class="setup-two kt-terminal kt-no-lift">
      <section id="linux" aria-labelledby="setup-linux-title">
        <h2 id="setup-linux-title" class="kt-terminal-bar-title">
          {{ text('pages.setup.linuxHeading') }}
        </h2>
        <p>{{ lead('pages.setup.linuxIntro') }}</p>
        <div class="setup-switch setup-files" role="radiogroup" aria-labelledby="setup-linux-title">
          <label v-for="item in linuxFiles" :id="item.id" :key="item.id">
            <input v-model="chosenFile" type="radio" name="setup-file" :value="item.id">
            <b><bdi dir="ltr">{{ item.file }}</bdi></b>
            <small>{{ item.systems || text('pages.setup.appImageFor') }}</small>
            <small v-if="isLikely(item.systems)" class="setup-likely">{{ text('pages.setup.likely') }}</small>
          </label>
        </div>
        <a class="setup-download kt-search-btn kt-cut kt-cut-main" :href="`${downloadUrl}#${linuxFile.id}`" target="_blank" rel="noopener">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="arrow" /></svg>
          <span>{{ t('pages.mcp.setup.get') }}</span>
        </a>
        <p>
          <bdi dir="ltr">{{ linuxFile.name }}</bdi>
        </p>
        <TextLines list :text="[...details('pages.setup.linuxIntro'), text('pages.setup.linuxNote')].join(' ')" />
        <ol class="setup-steps">
          <li v-for="step in linuxSteps" :key="step.title">
            <strong>{{ step.title }}</strong> <TextLines v-if="step.body" :text="step.body" />
          </li>
        </ol>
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
      </section>

      <section id="command-line" aria-labelledby="setup-cli-title">
        <h2 id="setup-cli-title" class="kt-terminal-bar-title">
          {{ text('pages.setup.cliHeading') }}
        </h2>
        <p>{{ lead('pages.setup.cliIntro') }}</p>
        <CommandRows :rows="commandRows">
          <div class="setup-switch" role="radiogroup" aria-labelledby="setup-cli-title">
            <label v-for="(_, name) in commandLines" :key="name">
              <input v-model="chosenSystem" type="radio" name="setup-system" :value="name">
              <b>{{ name }}</b>
            </label>
          </div>
        </CommandRows>
        <TextLines class="setup-exact" list :text="[text(commandLine.note), ...details('pages.setup.cliIntro')].join(' ')" />
        <h3>{{ text('pages.setup.cliOptions') }}</h3>
        <CommandRows :rows="optionRows" />
      </section>
    </div>
  </main>
</template>

<style scoped>
/* As wide as the apps' sites. The text is the About page's, and the panel, its headings and the
   buttons are the site's own (kt-terminal.css). */
.setup-page { width: min(100%, 1124px); margin: 0 auto; padding-bottom: 24px; font: 13px/1.65 monospace; color: rgba(255, 255, 255, .85); }
html:not(.dark) .setup-page { color: rgba(0, 0, 0, .75); }
.setup-page p { margin: 0 0 10px; }
h3 { margin: 18px 0 6px; font-size: inherit; font-weight: 700; }

/* The name is as high as on the apps' sites: the box 162px, and "Killer" in the wordmark as big as there. */
.setup-heading { display: flex; align-items: center; justify-content: center; gap: 20px; font-size: min(58px, 8.4vw); direction: ltr; }
.setup-mark { flex: none; width: min(162px, 23.5vw); height: min(162px, 23.5vw); object-fit: contain; }
/* The art has empty room under the ink, which the margin takes back. */
h1 { width: min(441px, 63.8vw); margin: 0 0 -.3em; font-size: 1em; line-height: 0; }
h1 img { width: 100%; height: auto; }
h1 .on-light, html:not(.dark) h1 .on-dark { display: none; }
html:not(.dark) h1 .on-light { display: inline; }

/* The film is as high as the pictures on the apps' sites, and its shape makes it this wide. */
.setup-top { --window-width: 430px; }
/* The words are as wide as the film, and the two stand together in the middle. */
@media (min-width: 893px) {
  .setup-top { --words-flex: 0 1 430px; --columns-gap: 72px; --columns-align: center; --button-width: none; }
}
.kt-search-btn svg { flex: none; width: 1.3em; height: 1.3em; fill: currentColor; }
/* The site's button is made for one short word. Here it is as wide as its text. */
.setup-two .kt-search-btn { width: fit-content; max-width: 100%; margin-bottom: 8px; }

.setup-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; padding: 18px 24px 22px; font-family: inherit; }
.setup-two > section { min-width: 0; scroll-margin-top: 12px; }
.setup-two > section > :last-child { margin-bottom: 0; }
h2 { margin: 0 0 8px; }
/* The font joins two dashes into one sign. Here each is shown as it has to be typed. */
.setup-exact { font-variant-ligatures: no-contextual; }
.setup-steps { display: grid; gap: 10px; margin: 16px 0 0; padding: 0; list-style: none; counter-reset: step; }
.setup-steps li { position: relative; padding-inline-start: 24px; }
.setup-steps li::before { counter-increment: step; content: counter(step) "."; position: absolute; inset-inline-start: 0; color: var(--kt-accent); }

/* A choice in a line of text: the chosen word is underlined. */
.setup-switch { display: flex; flex-wrap: wrap; gap: 2px 18px; line-height: 1.5; }
.setup-switch label { position: relative; padding: 2px 0; border-bottom: 2px solid transparent; color: var(--kt-rail-text, #9a9a9a); cursor: pointer; scroll-margin-top: 90px; }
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
.setup-more summary { width: fit-content; color: var(--kt-accent); cursor: pointer; }
.setup-more summary:hover { text-decoration: underline; }
.setup-more summary:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: 3px; }
.setup-more p { margin-top: 10px; }

@media (max-width: 1099px) {
  .setup-two { grid-template-columns: minmax(0, 1fr); gap: 32px; }
}
@media (max-width: 720px) {
  .setup-heading { gap: 8px; }
  .setup-two { padding: 14px 14px 18px; }
  .setup-switch label { padding-block: 8px; }
  .setup-files { flex-direction: column; align-items: flex-start; }
}
</style>
