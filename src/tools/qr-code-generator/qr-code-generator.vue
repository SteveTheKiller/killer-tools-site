<script setup lang="ts">
import type { QRCodeErrorCorrectionLevel } from 'qrcode';
import type { EAPMethod, EAPPhase2Method, WifiEncryption } from './useQRCode';
import { computed, ref } from 'vue';
import SaveFileNote from '@/components/SaveFileNote.vue';
import { useDownloadFileFromBase64Refs } from '@/composable/downloadBase64';
import { pictureToolbar, useSaveFile } from '@/composable/saveFile';
import { useStyleStore } from '@/stores/style.store';
import { buildWifiQRText, EAPMethods, EAPPhase2Methods, useQRCode } from './useQRCode';

const { t } = useI18n();
const styleStore = useStyleStore();

type Mode = 'text' | 'wifi';

const mode = ref<Mode>('text');

// Text / URL input
const text = ref('https://killertools.net');

// Wi-Fi inputs
const ssid = ref('');
const wifiPassword = ref('');
const encryption = ref<WifiEncryption>('WPA');
const isHiddenSSID = ref(false);
const eapMethod = ref<EAPMethod | null>(null);
const eapAnonymous = ref(false);
const eapIdentity = ref('');
const eapPhase2Method = ref<EAPPhase2Method | null>(null);

// Shared QR options: the "Default" preset follows the active page theme:
// current accent on the theme's modal tone. Terminal keeps the classic
// green-on-black regardless of theme.
function cssVarHex8(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return /^#[0-9a-f]{6}$/i.test(v) ? `${v}ff` : fallback;
}
const themeDefault = computed(() => {
  // touched so the preset tracks live theme/accent switches
  void styleStore.ktTheme;
  void styleStore.activeAccent;
  return {
    fg: cssVarHex8('--kt-accent', '#1ea54cff'),
    bg: cssVarHex8('--kt-modal', '#0a0a0aff'),
  };
});
const foreground = ref(themeDefault.value.fg);
const background = ref(themeDefault.value.bg);
const errorCorrectionLevel = ref<QRCodeErrorCorrectionLevel>('medium');

const encryptionOptions = computed<Array<{ label: string, value: WifiEncryption }>>(() => [
  { label: t('tools.qr-code-generator.ui.encWpa'), value: 'WPA' },
  { label: t('tools.qr-code-generator.ui.encWep'), value: 'WEP' },
  { label: t('tools.qr-code-generator.ui.encNopass'), value: 'nopass' },
  { label: t('tools.qr-code-generator.ui.encEap'), value: 'WPA2-EAP' },
]);

const errorLevels = computed<Array<{ label: string, value: QRCodeErrorCorrectionLevel }>>(() => [
  { label: t('tools.qr-code-generator.ui.levelLow'), value: 'low' },
  { label: t('tools.qr-code-generator.ui.levelMedium'), value: 'medium' },
  { label: t('tools.qr-code-generator.ui.levelQuartile'), value: 'quartile' },
  { label: t('tools.qr-code-generator.ui.levelHigh'), value: 'high' },
]);

const qrText = computed(() => {
  if (mode.value === 'text') {
    return text.value;
  }
  return buildWifiQRText({
    ssid: ssid.value,
    password: wifiPassword.value,
    encryption: encryption.value,
    eapMethod: eapMethod.value,
    isHiddenSSID: isHiddenSSID.value,
    eapAnonymous: eapAnonymous.value,
    eapIdentity: eapIdentity.value,
    eapPhase2Method: eapPhase2Method.value,
  });
});

const { qrcode } = useQRCode({
  text: qrText,
  color: {
    background,
    foreground,
  },
  errorCorrectionLevel,
  options: { width: 1024, margin: 2 },
});

const downloadFilename = computed(() => (mode.value === 'wifi' ? 'wifi-qr.png' : 'qr-code.png'));
const { download } = useDownloadFileFromBase64Refs({
  source: qrcode,
  filename: downloadFilename,
});
const { canSaveFiles } = useSaveFile();
const renderToolbar = pictureToolbar(download);

function applyTheme(fg: string, bg: string) {
  foreground.value = fg;
  background.value = bg;
}

const caption = computed(() => {
  if (mode.value === 'wifi') {
    return t('tools.qr-code-generator.ui.captionJoin');
  }
  return t('tools.qr-code-generator.ui.captionOpen');
});
</script>

<template>
  <div class="qrg-layout">
    <div class="qrg-columns">
      <!-- LEFT: controls -->
      <div class="qrg-col qrg-left">
        <div class="kt-terminal qrg-panel">
          <div class="kt-terminal-bar qrg-bar">
            <button
              type="button"
              class="qrg-tab kt-cut kt-cut-choice kt-cut-inside"
              :aria-pressed="mode === 'text'"
              @click="mode = 'text'"
            >
              {{ t('tools.qr-code-generator.ui.tabText') }}
            </button>
            <button
              type="button"
              class="qrg-tab kt-cut kt-cut-choice kt-cut-inside"
              :aria-pressed="mode === 'wifi'"
              @click="mode = 'wifi'"
            >
              {{ t('tools.qr-code-generator.ui.tabWifi') }}
            </button>
          </div>
          <div class="qrg-body">
            <!-- ── Text / URL mode ── -->
            <template v-if="mode === 'text'">
              <div class="qrg-section-label">
                {{ t('tools.qr-code-generator.ui.sectionTextOrUrl') }}
              </div>
              <c-input-text
                v-model:value="text"
                multiline
                rows="2"
                autosize
                autofocus
                :placeholder="t('tools.qr-code-generator.ui.placeholderTextOrUrl')"
              />
            </template>

            <!-- ── Wi-Fi mode ── -->
            <template v-if="mode === 'wifi'">
              <div class="qrg-section-label">
                {{ t('tools.qr-code-generator.ui.sectionEncryption') }}
              </div>
              <div class="qrg-pill-row">
                <button
                  v-for="enc in encryptionOptions"
                  :key="enc.value"
                  type="button"
                  class="qrg-pill kt-cut kt-cut-choice"
                  :aria-pressed="encryption === enc.value"
                  @click="encryption = enc.value"
                >
                  {{ enc.label }}
                </button>
              </div>

              <div class="qrg-section-label">
                {{ t('tools.qr-code-generator.ui.sectionSsid') }}
              </div>
              <c-input-text
                v-model:value="ssid"
                :placeholder="t('tools.qr-code-generator.ui.placeholderSsid')"
                autosize
                rows="1"
              />

              <div v-if="encryption !== 'nopass'" class="qrg-section-label">
                {{ t('tools.qr-code-generator.ui.sectionPassword') }}
              </div>
              <c-input-text
                v-if="encryption !== 'nopass'"
                v-model:value="wifiPassword"
                type="password"
                :placeholder="t('tools.qr-code-generator.ui.placeholderPassword')"
                autosize
                rows="1"
              />

              <div class="qrg-section-label">
                {{ t('tools.qr-code-generator.ui.sectionOptions') }}
              </div>
              <div class="qrg-pill-row">
                <button
                  type="button"
                  class="qrg-pill kt-cut kt-cut-choice"
                  :aria-pressed="!!isHiddenSSID"
                  @click="isHiddenSSID = !isHiddenSSID"
                >
                  {{ t('tools.qr-code-generator.ui.hiddenSsid') }}
                </button>
                <button
                  v-if="encryption === 'WPA2-EAP'"
                  type="button"
                  class="qrg-pill kt-cut kt-cut-choice"
                  :aria-pressed="!!eapAnonymous"
                  @click="eapAnonymous = !eapAnonymous"
                >
                  {{ t('tools.qr-code-generator.ui.anonymousIdentity') }}
                </button>
              </div>

              <!-- EAP-specific fields -->
              <template v-if="encryption === 'WPA2-EAP'">
                <div class="qrg-section-label">
                  {{ t('tools.qr-code-generator.ui.sectionEapMethod') }}
                </div>
                <c-select
                  v-model:value="eapMethod"
                  searchable
                  :options="EAPMethods.map((m) => ({ label: m, value: m }))"
                />

                <div class="qrg-section-label">
                  {{ t('tools.qr-code-generator.ui.sectionEapPhase2') }}
                </div>
                <c-select
                  v-model:value="eapPhase2Method"
                  :options="EAPPhase2Methods.map((m) => ({ label: m, value: m }))"
                />

                <div v-if="!eapAnonymous" class="qrg-section-label">
                  {{ t('tools.qr-code-generator.ui.sectionEapIdentity') }}
                </div>
                <c-input-text
                  v-if="!eapAnonymous"
                  v-model:value="eapIdentity"
                  :placeholder="t('tools.qr-code-generator.ui.placeholderEapIdentity')"
                  autosize
                  rows="1"
                />
              </template>
            </template>

            <!-- Shared: theme / colors / error correction -->
            <div class="qrg-section-label">
              {{ t('tools.qr-code-generator.ui.sectionTheme') }}
            </div>
            <div class="qrg-pill-row">
              <button
                type="button"
                class="qrg-pill kt-cut kt-cut-choice"
                :aria-pressed="foreground === themeDefault.fg && background === themeDefault.bg"
                @click="applyTheme(themeDefault.fg, themeDefault.bg)"
              >
                {{ t('tools.qr-code-generator.ui.themeDefault') }}
              </button>
              <button
                type="button"
                class="qrg-pill kt-cut kt-cut-choice"
                :aria-pressed="foreground === '#1ea54cff' && background === '#0a0a0aff' && (themeDefault.fg !== '#1ea54cff' || themeDefault.bg !== '#0a0a0aff')"
                @click="applyTheme('#1ea54cff', '#0a0a0aff')"
              >
                {{ t('tools.qr-code-generator.ui.themeTerminal') }}
              </button>
              <button
                type="button"
                class="qrg-pill kt-cut kt-cut-choice"
                :aria-pressed="foreground === '#000000ff' && background === '#ffffffff'"
                @click="applyTheme('#000000ff', '#ffffffff')"
              >
                {{ t('tools.qr-code-generator.ui.themeClassic') }}
              </button>
              <button
                type="button"
                class="qrg-pill kt-cut kt-cut-choice"
                :aria-pressed="foreground === '#ffffffff' && background === '#000000ff'"
                @click="applyTheme('#ffffffff', '#000000ff')"
              >
                {{ t('tools.qr-code-generator.ui.themeInverted') }}
              </button>
            </div>

            <div class="qrg-section-label">
              {{ t('tools.qr-code-generator.ui.sectionColors') }}
            </div>
            <div class="qrg-color-grid">
              <span class="qrg-color-label">{{ t('tools.qr-code-generator.ui.labelForeground') }}</span>
              <n-color-picker v-model:value="foreground" :modes="['hex']" />
              <span class="qrg-color-label">{{ t('tools.qr-code-generator.ui.labelBackground') }}</span>
              <n-color-picker v-model:value="background" :modes="['hex']" />
            </div>

            <div class="qrg-section-label">
              {{ t('tools.qr-code-generator.ui.sectionErrorCorrection') }}
            </div>
            <div class="qrg-pill-row">
              <button
                v-for="level in errorLevels"
                :key="level.value"
                type="button"
                class="qrg-pill kt-cut kt-cut-choice"
                :aria-pressed="errorCorrectionLevel === level.value"
                @click="errorCorrectionLevel = level.value"
              >
                {{ level.label }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT: QR preview -->
      <div class="qrg-col qrg-right">
        <div v-if="qrcode" class="qr-frame" :style="{ background }">
          <n-image :src="qrcode" class="qr-image" :render-toolbar="renderToolbar" />
        </div>
        <div v-else class="qr-frame qr-frame-empty">
          <span class="qr-empty-hint">
            {{ mode === 'wifi' ? t('tools.qr-code-generator.ui.emptyHintWifi') : t('tools.qr-code-generator.ui.emptyHintText') }}
          </span>
        </div>
        <div v-if="qrcode" class="qr-caption">
          {{ caption }}
        </div>
        <button v-if="qrcode && canSaveFiles" type="button" class="qrg-pill qr-download kt-cut kt-cut-main" @click="download">
          {{ t('tools.qr-code-generator.ui.downloadPng') }}
        </button>
        <SaveFileNote v-if="qrcode && !canSaveFiles" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.qrg-layout {
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1 1 900px;
  max-width: 1600px;
  width: 100%;
  margin: 0 auto;
  container-type: inline-size;
}

.qrg-columns {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.qrg-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.qrg-left {
  flex: 1 1 440px;
  max-width: 560px;
}

.qrg-right {
  flex: 1 1 420px;
  max-width: 560px;
  align-items: center;
}

@container (max-width: 900px) {
  .qrg-columns {
    flex-direction: column;
  }

  .qrg-left,
  .qrg-right {
    flex: 1 1 100%;
    max-width: none;
  }
}

.kt-terminal-bar { background: var(--kt-term-bar-bg) !important; }

/* The card-wide accent stripe is suppressed, so no line runs above the tabs. */
.qrg-panel::after {
  display: none;
}

.qrg-bar {
  padding: 0 !important;
  display: flex;
  align-items: stretch;
  gap: 6px;
  min-height: 32px;
}

/* suppress the bar's default dot */
.qrg-bar::before {
  display: none !important;
}

.qrg-tab {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.85rem;
  font-weight: normal;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  font-family: var(--kt-font-menu);
  padding: 2px 12px;
  white-space: nowrap;
}

.qrg-body {
  padding: 14px 16px;
}

/* ── Section labels + pill rows (matches password generator) ────── */
.qrg-section-label {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  opacity: 0.55;
  margin: 10px 0 6px;
  font-weight: 500;
}

.qrg-body .qrg-section-label:first-child {
  margin-top: 0;
}

.qrg-color-grid {
  display: grid;
  grid-template-columns: 110px 1fr;
  align-items: center;
  gap: 8px 12px;
}

.qrg-color-label {
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.55);
  font-weight: 500;
  white-space: nowrap;
}

.qrg-pill-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 2px;
}

.qrg-pill {
  font-size: 0.72rem;
  font-weight: 500;
  line-height: 1.5;
  padding: 4px 12px;
  white-space: nowrap;
  font-family: inherit;
}

/* ── Terminal-framed QR code ─────────────────────────────────────── */
.qr-frame {
  /* Frame padding matches the QR's own background (inline-bound) so there is
     no darker ring around the code; #0a0a0a is only the empty-state fallback */
  background: #0a0a0a;
  /* Family card frame: chrome-gray at rest, muted accent stripe on top only */
  border: 1px solid var(--kt-chrome-border, #1f1f1f);
  border-radius: var(--kt-corner);
  position: relative;
  overflow: hidden;
  padding: 18px;
  /* Normal drop shadow: not the accent glow */
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
  width: 100%;
  max-width: 500px;
  aspect-ratio: 1 / 1;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: box-shadow 0.2s ease, border-color 0.2s ease, transform 0.12s ease;
}

.qr-frame:hover {
  border-color: var(--kt-accent);
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.55);
  /* family hover pop */
  transform: translateY(-3px);
}

.qr-frame-empty {
  border-style: dashed;
}

.qr-empty-hint {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.85rem;
  color: rgba(var(--kt-accent-rgb), 0.55);
  text-align: center;
  padding: 0 24px;
}

::v-deep(.qr-image) {
  width: 100%;
  aspect-ratio: 1 / 1;
}

::v-deep(.qr-image) img {
  width: 100%;
  height: auto;
  display: block;
}

.qr-caption {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: rgba(var(--kt-accent-rgb), 0.75);
  letter-spacing: 0.02em;
  margin-top: 4px;
}

html:not(.dark) .qr-caption { color: var(--kt-accent); }

.qr-download {
  margin-top: 8px;
  width: 100%;
  max-width: 500px;
  padding: 8px 17px !important;
  font-size: 0.82rem !important;
}
</style>
