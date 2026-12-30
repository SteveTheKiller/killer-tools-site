<script setup lang="ts">
import SaveFileNote from '@/components/SaveFileNote.vue';
import TextareaCopyable from '@/components/TextareaCopyable.vue';
import { useCopy } from '@/composable/copy';
import { useDownloadFileFromBase64 } from '@/composable/downloadBase64';
import { useSaveFile } from '@/composable/saveFile';
import { textToBase64 } from '@/utils/base64';
import { buildSvgPlaceholder } from './svg-placeholder-generator.service';

const { t } = useI18n();

const width = ref(600);
const height = ref(350);
const fontSize = ref(26);
const bgColor = ref('#cccccc');
const fgColor = ref('#333333');
const useExactSize = ref(true);
const customText = ref('');

const svgString = computed(() => buildSvgPlaceholder({
  width: width.value,
  height: height.value,
  fontSize: fontSize.value,
  bgColor: bgColor.value,
  fgColor: fgColor.value,
  useExactSize: useExactSize.value,
  customText: customText.value,
}));

const base64 = computed(() => `data:image/svg+xml;base64,${textToBase64(svgString.value)}`);

const { copy: copySVG } = useCopy({ source: svgString });
const { copy: copyBase64 } = useCopy({ source: base64 });
const { download } = useDownloadFileFromBase64({ source: base64 });
const { canSaveFiles } = useSaveFile();
</script>

<template>
  <!-- single element root: multi-root pages break the route <transition> -->
  <div style="display: contents">
    <!-- Controls -->
    <div class="sp-controls">
      <!-- Width + Background -->
      <div class="sp-row">
        <div class="sp-field">
          <span class="sp-label">{{ t('tools.svg-placeholder-generator.ui.widthLabel') }}</span>
          <div class="sp-stepper">
            <button class="sp-step-btn kt-cut kt-cut-bare kt-cut-inside" :disabled="width <= 1" @click="width = Math.max(1, width - 1)">
              −
            </button>
            <input v-model.number="width" class="sp-step-input" type="number" min="1">
            <button class="sp-step-btn kt-cut kt-cut-bare kt-cut-inside" @click="width++">
              +
            </button>
          </div>
        </div>
        <div class="sp-field">
          <span class="sp-label">{{ t('tools.svg-placeholder-generator.ui.backgroundLabel') }}</span>
          <div class="sp-color-row">
            <input v-model="bgColor" class="sp-color-swatch" type="color">
            <input v-model="bgColor" class="sp-color-hex" type="text" maxlength="7" spellcheck="false">
          </div>
        </div>
      </div>

      <!-- Height + Text color -->
      <div class="sp-row">
        <div class="sp-field">
          <span class="sp-label">{{ t('tools.svg-placeholder-generator.ui.heightLabel') }}</span>
          <div class="sp-stepper">
            <button class="sp-step-btn kt-cut kt-cut-bare kt-cut-inside" :disabled="height <= 1" @click="height = Math.max(1, height - 1)">
              −
            </button>
            <input v-model.number="height" class="sp-step-input" type="number" min="1">
            <button class="sp-step-btn kt-cut kt-cut-bare kt-cut-inside" @click="height++">
              +
            </button>
          </div>
        </div>
        <div class="sp-field">
          <span class="sp-label">{{ t('tools.svg-placeholder-generator.ui.textColorLabel') }}</span>
          <div class="sp-color-row">
            <input v-model="fgColor" class="sp-color-swatch" type="color">
            <input v-model="fgColor" class="sp-color-hex" type="text" maxlength="7" spellcheck="false">
          </div>
        </div>
      </div>

      <!-- Font size + Custom text -->
      <div class="sp-row">
        <div class="sp-field">
          <span class="sp-label">{{ t('tools.svg-placeholder-generator.ui.fontSizeLabel') }}</span>
          <div class="sp-stepper">
            <button class="sp-step-btn kt-cut kt-cut-bare kt-cut-inside" :disabled="fontSize <= 1" @click="fontSize = Math.max(1, fontSize - 1)">
              −
            </button>
            <input v-model.number="fontSize" class="sp-step-input" type="number" min="1">
            <button class="sp-step-btn kt-cut kt-cut-bare kt-cut-inside" @click="fontSize++">
              +
            </button>
          </div>
        </div>
        <div class="sp-field sp-field-grow">
          <span class="sp-label">{{ t('tools.svg-placeholder-generator.ui.customTextLabel') }}</span>
          <input
            v-model="customText"
            class="sp-text-input"
            type="text"
            :placeholder="t('tools.svg-placeholder-generator.ui.customTextPlaceholder', { size: `${width}x${height}` })"
            autocomplete="off"
            spellcheck="false"
          >
        </div>
      </div>

      <!-- Use exact size pill -->
      <div class="sp-toggle-row">
        <button type="button" class="kt-pill kt-cut kt-cut-choice" :aria-pressed="useExactSize" @click="useExactSize = !useExactSize">
          {{ t('tools.svg-placeholder-generator.ui.useExactSizeToggle') }}
        </button>
      </div>

      <!-- SVG HTML element -->
      <div class="sp-output-block">
        <span class="sp-label">{{ t('tools.svg-placeholder-generator.ui.svgHtmlElementLabel') }}</span>
        <TextareaCopyable :value="svgString" language="xml" copy-placement="none" />
      </div>

      <!-- Base64 -->
      <div class="sp-output-block">
        <span class="sp-label">{{ t('tools.svg-placeholder-generator.ui.svgBase64Label') }}</span>
        <TextareaCopyable :value="base64" copy-placement="none" />
      </div>

      <!-- Actions -->
      <div class="sp-actions">
        <button class="sp-btn kt-cut kt-cut-gray" @click="copySVG()">
          {{ t('tools.svg-placeholder-generator.ui.copySvgButton') }}
        </button>
        <button class="sp-btn kt-cut kt-cut-gray" @click="copyBase64()">
          {{ t('tools.svg-placeholder-generator.ui.copyBase64Button') }}
        </button>
        <button v-if="canSaveFiles" class="sp-btn kt-cut kt-cut-main" @click="download()">
          {{ t('tools.svg-placeholder-generator.ui.downloadSvgButton') }}
        </button>
      </div>
      <SaveFileNote v-if="!canSaveFiles" />
    </div>

    <!-- Preview: separate root element so the framework layout gives it full remaining space -->
    <div class="sp-preview-panel">
      <span class="sp-label">{{ t('tools.svg-placeholder-generator.ui.previewLabel') }}</span>
      <div class="sp-preview-frame">
        <img :src="base64" :alt="t('tools.svg-placeholder-generator.ui.svgPreviewAlt')" class="sp-preview-img">
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Controls column */
.sp-controls {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* Preview panel */
.sp-preview-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1 1 0;
  min-width: 0;
}

.sp-preview-frame {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 6px;
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  flex: 1;
}

.sp-preview-img {
  max-width: 100%;
  max-height: 100%;
  display: block;
}

/* Row / field */
.sp-row {
  display: flex;
  gap: 16px;
}

.sp-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}

.sp-field-grow {
  flex: 2;
}

@media (max-width: 640px) {
  .sp-row {
    flex-direction: column;
    gap: 10px;
  }
}

/* Small phones: the buttons take a second row when their names are too long for one. */
@media (max-width: 360px) {
  .sp-actions { flex-wrap: wrap; }
}

/* Sublabels */
.sp-label {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
}

/* Stepper */
.sp-stepper {
  display: inline-flex;
  align-items: center;
  background: #121212;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 5px;
  overflow: hidden;
  height: 32px;
}

.sp-step-btn {
  width: 32px;
  height: 32px;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.sp-step-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  text-align: center;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.85rem;
  color: var(--kt-accent);
  outline: none;
  -moz-appearance: textfield;
  appearance: textfield;
}

.sp-step-input::-webkit-inner-spin-button,
.sp-step-input::-webkit-outer-spin-button {
  -webkit-appearance: none;
}

/* Color picker */
.sp-color-row {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #121212;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 5px;
  padding: 4px 8px;
  height: 32px;
  box-sizing: border-box;
  transition: border-color 0.15s;
}

.sp-color-row:focus-within {
  border-color: rgba(var(--kt-accent-rgb), 0.5);
}

.sp-color-swatch {
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 3px;
  cursor: pointer;
  padding: 0;
  background: none;
  flex-shrink: 0;
}

.sp-color-swatch::-webkit-color-swatch-wrapper { padding: 0; }
.sp-color-swatch::-webkit-color-swatch { border: none; border-radius: 3px; }

.sp-color-hex {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.7);
  min-width: 0;
}

/* Text input */
.sp-text-input {
  height: 32px;
  background: #121212;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 5px;
  padding: 0 10px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.7);
  outline: none;
  transition: border-color 0.15s;
  width: 100%;
  box-sizing: border-box;
}

.sp-text-input::placeholder { color: rgba(255, 255, 255, 0.2); }
.sp-text-input:focus { border-color: rgba(var(--kt-accent-rgb), 0.5); }

/* Toggle */
.sp-toggle-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.kt-pill {
  font-size: 0.72rem;
  font-weight: 500;
  line-height: 1.5;
  padding: 4px 12px;
  white-space: nowrap;
  font-family: inherit;
}

/* Output blocks */
.sp-output-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* Action buttons */
.sp-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  margin-top: 4px;
}

.sp-btn {
  padding: 8px 19px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.78rem;
}

/* ── Light mode ── */
html:not(.dark) .sp-label { color: rgba(0, 0, 0, 0.50) !important; }

/* sp-output-block matches systemic [class*="-output"] → gets #f0f0f0 bg; reset it */
html:not(.dark) .sp-output-block { background: transparent !important; border: none !important; }
/* sp-preview-panel matches systemic [class*="-panel"] at (0,6,1)+!important; need (0,7,1) to beat it */
html:not(.dark) .sp-preview-panel.sp-preview-panel.sp-preview-panel.sp-preview-panel.sp-preview-panel { background: transparent !important; border: none !important; }

html:not(.dark) .sp-stepper {
  background: #f0f0f0;
  border-color: rgba(0, 0, 0, 0.18);
}

html:not(.dark) .sp-step-input { color: var(--kt-accent); }

html:not(.dark) .sp-color-row {
  background: #f0f0f0;
  border-color: rgba(0, 0, 0, 0.18);
}
html:not(.dark) .sp-color-row:focus-within { border-color: rgba(var(--kt-accent-rgb), 0.50); }

html:not(.dark) .sp-color-hex { color: rgba(0, 0, 0, 0.75); }

html:not(.dark) .sp-text-input {
  background: #f0f0f0;
  border-color: rgba(0, 0, 0, 0.18);
  color: rgba(0, 0, 0, 0.80);
}
html:not(.dark) .sp-text-input::placeholder { color: rgba(0, 0, 0, 0.28); }
html:not(.dark) .sp-text-input:focus { border-color: rgba(var(--kt-accent-rgb), 0.50); }

html:not(.dark) .sp-preview-frame {
  background: rgba(0, 0, 0, 0.06);
  border-color: rgba(var(--kt-accent-rgb), 0.20);
}
</style>
