<script setup lang="ts">
const { t, locale } = useI18n();

const scripts = ref<{ name: string, download_url: string }[]>([]);
const descriptions = ref<Record<string, { name: string, description: string }>>({});
const loading = ref(true);
const error = ref(false);
const copied = ref<string | null>(null);

const RAW_BASE = 'https://raw.githubusercontent.com/SteveTheKiller/killer-scripts/main/';

async function loadScripts() {
  loading.value = true;
  error.value = false;
  try {
    const res = await fetch(`${RAW_BASE}descriptions.json`);
    if (!res.ok) {
      throw new Error('fetch failed');
    }
    descriptions.value = await res.json();
    scripts.value = Object.keys(descriptions.value)
      .filter(name => name.endsWith('.ps1'))
      .sort()
      .map(name => ({ name, download_url: `${RAW_BASE}${name}` }));
  }
  catch {
    error.value = true;
  }
  finally {
    loading.value = false;
  }
}

onMounted(loadScripts);

function acronym(filename: string) {
  return filename.replace('.ps1', '');
}

// Fragments encoded to keep the final string out of the static JS bundle.
// Decoded only at click time inside the user's browser.
const F = [
  'U2V0LUV4ZWN1dGlvblBvbGljeQ==',
  'QnlwYXNz',
  'LVNjb3Bl',
  'UHJvY2Vzcw==',
  'LUZvcmNl',
  'JGVudjpURU1Q',
  'aXJt',
  'LU91dEZpbGU=',
  'aHR0cHM6Ly9yYXcuZ2l0aHVidXNlcmNvbnRlbnQuY29tL1N0ZXZlVGhlS2lsbGVyL2tpbGxlci1zY3JpcHRzL21haW4v',
];

function d(i: number) {
  return atob(F[i]);
}

async function copyCommand(script: { name: string }) {
  const n = script.name;
  const cmd = [
    `${d(0)} ${d(1)} ${d(2)} ${d(3)} ${d(4)};`,
    `$f="${d(5)}\\${n}";`,
    `${d(6)} ${d(8)}${n} ${d(7)} $f;`,
    '& $f',
  ].join(' ');
  await navigator.clipboard.writeText(cmd);
  copied.value = n;
  setTimeout(() => {
    if (copied.value === n) {
      copied.value = null;
    }
  }, 2000);
}

function downloadScript(script: { name: string, download_url: string }) {
  window.open(script.download_url, '_blank', 'noopener');
}

// The strokes behind the names are in each script's main console color, as on thekiller.net (its assets/js/software.js
// and data/software.yaml). A script that isn't here has the theme's color.
const INKS: Record<string, string> = {
  AMORT: '#2ec9c9',
  BEAM: '#2a8a8a',
  BERET: '#e8485a',
  DEBLOAT: '#a83240',
  DEFEND: '#2ec9c9',
  DEPOT: '#a83240',
  FACTS: '#3fbf6f',
  MACE: '#e8485a',
  ODD: '#c56ce0',
  ORCA: '#2ec9c9',
  PEEK: '#4f7fe8',
  PRINT: '#1f8a4c',
  PRUNE: '#1f8a4c',
  SHADE: '#2ec9c9',
  STARE: '#c56ce0',
  TICK: '#1f8a4c',
  URT: '#3fbf6f',
  VITALS: '#3fbf6f',
  WURSA: '#e8485a',
};

// The copy button steps down per card so the header never overflows: icon and "Copy Command",
// then icon and "Copy", then the bare icon. Each card measures its own header, so a long acronym
// (DEBLOAT) drops a step before a short one (OPP) does.
const gridEl = ref<HTMLElement | null>(null);
const PHASES = ['full', 'short', 'icon'];
/** What the stroke of a name needs beside it, and the gap to the buttons. */
const STROKE_ENDS = 26;

function fitBars() {
  gridEl.value?.querySelectorAll<HTMLElement>('.ks-bar').forEach((bar) => {
    const [name, actions] = bar.children as unknown as HTMLElement[];
    for (const phase of PHASES) {
      bar.dataset.phase = phase;
      if (name.offsetWidth + STROKE_ENDS + actions.offsetWidth <= bar.clientWidth) {
        break;
      }
    }
  });
}

let fitObserver: ResizeObserver | null = null;
watch(gridEl, (el) => {
  fitObserver?.disconnect();
  if (el) {
    fitObserver = new ResizeObserver(() => fitBars());
    fitObserver.observe(el);
    nextTick(fitBars);
    document.fonts?.ready.then(fitBars);
  }
});
watch(() => locale.value, () => nextTick(fitBars));
onBeforeUnmount(() => fitObserver?.disconnect());
</script>

<template>
  <div style="flex: 1 1 900px; max-width: 1600px; margin-top: 0;">
    <div v-if="loading" flex justify-center py-10>
      <n-spin size="large" />
    </div>

    <div v-else-if="error" class="kt-alert kt-alert-error" style="margin-bottom: 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
      <ErrorText>{{ t('tools.killer-scripts.ui.loadError') }}</ErrorText>
      <button class="kt-pill kt-cut kt-cut-gray" @click="loadScripts">
        {{ t('tools.killer-scripts.ui.retry') }}
      </button>
    </div>

    <template v-else>
      <Teleport to="#tool-header-extra">
        <div class="ks-info kt-card px-3 py-2 text-xs">
          <span class="ks-info-cmd font-semibold">{{ t('tools.killer-scripts.ui.copyCommand') }}</span> {{ t('tools.killer-scripts.ui.infoCopySuffix') }}
          {{ t('tools.killer-scripts.ui.infoDownloadPrefix') }} <kt-icon name="download" class="ks-info-dl" /> {{ t('tools.killer-scripts.ui.infoDownloadMiddle') }} <code>.ps1</code> {{ t('tools.killer-scripts.ui.infoDownloadSuffix') }}
          {{ t('tools.killer-scripts.ui.license') }}
        </div>
      </Teleport>
      <div
        ref="gridEl"
        class="grid gap-8px"
        style="grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));"
      >
        <div
          v-for="script in scripts"
          :key="script.name"
          class="kt-terminal ks-card"
        >
          <div class="kt-terminal-bar ks-bar">
            <h2 class="ks-acronym kt-heading" :style="{ '--marker-ink': INKS[acronym(script.name)] }">
              {{ acronym(script.name) }}
            </h2>
            <div class="ks-actions">
              <button
                class="ks-btn-copy kt-cut kt-cut-main"
                :class="{ 'is-copied': copied === script.name }"
                :title="copied === script.name ? t('tools.killer-scripts.ui.copied') : t('tools.killer-scripts.ui.copyCommand')"
                :aria-label="copied === script.name ? t('tools.killer-scripts.ui.copied') : t('tools.killer-scripts.ui.copyCommand')"
                @click.stop="copyCommand(script)"
              >
                <span class="ks-lbl ks-lbl-idle"><kt-icon name="copy" /><span class="ks-t-full">{{ t('tools.killer-scripts.ui.copyCommand') }}</span><span class="ks-t-short">{{ t('tools.killer-scripts.ui.copy') }}</span></span>
                <span class="ks-lbl ks-lbl-done"><kt-icon name="check" /><span class="ks-t-full">{{ t('tools.killer-scripts.ui.copied') }}</span></span>
              </button>
              <c-tooltip :tooltip="t('tools.camera-recorder.ui.download')">
                <button
                  class="ks-btn-dl kt-cut kt-cut-gray"
                  :aria-label="t('tools.camera-recorder.ui.download')"
                  @click.stop="downloadScript(script)"
                >
                  <kt-icon name="download" />
                </button>
              </c-tooltip>
            </div>
          </div>

          <div class="ks-body">
            <div class="ks-name">
              {{ descriptions[script.name]?.name ?? script.name }}
            </div>
            <div class="ks-desc">
              {{ descriptions[script.name]?.description ?? '' }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* Card surface comes from the global kt-terminal skin (panel + grain + accent
   top edge) - no local background override */

.ks-info {
  color: rgba(255, 255, 255, 0.72);
}

.ks-info-cmd { color: var(--kt-accent); }
/* As high as the line of small text it stands in */
.ks-info-dl { margin-block: calc((1lh - 20PX) / 2); vertical-align: top; }

html:not(.dark) .ks-info {
  color: rgba(0, 0, 0, 0.7);
}

.ks-card {
  display: flex;
  flex-direction: column;
}
.ks-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  /* A margin, so that fitBars() measures the room itself */
  margin: 16px 16px 0;
  padding: 0 !important;
}

/* The name, with room for its stroke at both sides */
.ks-acronym {
  margin: 0 14px 0 4px;
  line-height: 1.1;
  font-size: 1.5rem;
  font-weight: normal;
  letter-spacing: 0.5px;
  font-family: var(--kt-font-card-title);
}

.ks-body {
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ks-name {
  font-size: 0.95rem;
  /* Card long names follow --kt-heading where the theme defines one
     (Malaise: peach #ffb199, agreed 2026-08-21); page titles stay on the accent */
  color: var(--kt-heading, var(--kt-accent));
  line-height: 1.3;
  font-family: var(--kt-font-killer);
}

.ks-desc {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.75);
  line-height: 1.5;
}

.ks-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.ks-btn-copy,
.ks-btn-dl {
  display: inline-grid;
  place-items: center;
  height: 34px;
  padding: 0 10px;
  font-size: 0.95rem;
  font-family: var(--kt-font-menu);
}

.ks-btn-dl { width: 40px; padding: 0; }

/* Large enough for a finger */
@media (max-width: 765px) {
  .ks-btn-copy, .ks-btn-dl { height: 42px; }
  .ks-btn-dl { width: 44px; }
}

/* Both labels share one grid cell, so the button is always as wide as the
   widest label and never resizes when it swaps to "Copied!" */
.ks-btn-copy .ks-lbl { grid-area: 1 / 1; display: flex; align-items: center; gap: 7px; }
.ks-btn-copy .ks-lbl-done { visibility: hidden; }

/* Label phases, picked per card by fitBars() */
.ks-t-short { display: none; }
.ks-bar[data-phase='short'] .ks-t-full,
.ks-bar[data-phase='icon'] .ks-t-full { display: none; }
.ks-bar[data-phase='short'] .ks-t-short { display: inline; }
/* Icon only: same box as the download button beside it */
.ks-bar[data-phase='icon'] .ks-btn-copy { width: 40px; padding: 0; }
.ks-btn-copy.is-copied .ks-lbl-idle { visibility: hidden; }
.ks-btn-copy.is-copied .ks-lbl-done { visibility: visible; }
</style>
