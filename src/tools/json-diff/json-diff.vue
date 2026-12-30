<script setup lang="ts">
import JSON5 from 'json5';
import { useStyleStore } from '@/stores/style.store';
import { isNotThrowing } from '@/utils/boolean';
import { withDefaultOnError } from '@/utils/defaults';
import { parseJson } from '@/utils/exactJson';
import DiffsViewer from './diff-viewer/diff-viewer.vue';

const { t } = useI18n();
const styleStore = useStyleStore();
const isLight = computed(() => !styleStore.isDarkTheme);

const rawLeftJson = ref('');
const rawRightJson = ref('');

const leftJson = computed(() => withDefaultOnError(() => parseJson(rawLeftJson.value), undefined));
const rightJson = computed(() => withDefaultOnError(() => parseJson(rawRightJson.value), undefined));

const leftIsValid = computed(() => rawLeftJson.value === '' || isNotThrowing(() => JSON5.parse(rawLeftJson.value)));
const rightIsValid = computed(() => rawRightJson.value === '' || isNotThrowing(() => JSON5.parse(rawRightJson.value)));
</script>

<template>
  <div class="jd-wrap">
    <div class="jd-panels">
      <!-- Left input -->
      <div class="jd-field-block">
        <div class="jd-field-wrap kt-terminal">
          <div class="kt-terminal-bar">
            <span class="kt-terminal-bar-title">{{ t('tools.json-diff.ui.firstJsonTitle') }}</span>
          </div>
          <textarea
            v-model="rawLeftJson"
            class="jd-textarea kt-field"
            :aria-invalid="!!rawLeftJson && !leftIsValid"
            :placeholder="t('tools.json-diff.ui.firstJsonPlaceholder')"
            rows="18"
            spellcheck="false"
            :style="isLight ? 'color: rgba(0,0,0,0.85) !important' : 'color: rgba(255,255,255,0.85) !important'"
          />
        </div>
        <ErrorText v-if="rawLeftJson && !leftIsValid">
          {{ t('tools.json-diff.ui.invalidJson') }}
        </ErrorText>
      </div>

      <!-- Right input -->
      <div class="jd-field-block">
        <div class="jd-field-wrap kt-terminal">
          <div class="kt-terminal-bar">
            <span class="kt-terminal-bar-title">{{ t('tools.json-diff.ui.secondJsonTitle') }}</span>
          </div>
          <textarea
            v-model="rawRightJson"
            class="jd-textarea kt-field"
            :aria-invalid="!!rawRightJson && !rightIsValid"
            :placeholder="t('tools.json-diff.ui.secondJsonPlaceholder')"
            rows="18"
            spellcheck="false"
            :style="isLight ? 'color: rgba(0,0,0,0.85) !important' : 'color: rgba(255,255,255,0.85) !important'"
          />
        </div>
        <ErrorText v-if="rawRightJson && !rightIsValid">
          {{ t('tools.json-diff.ui.invalidJson') }}
        </ErrorText>
      </div>
    </div>

    <DiffsViewer :left-json="leftJson" :right-json="rightJson" />
  </div>
</template>

<style scoped>
.jd-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

/* Side-by-side inputs at full width */
.jd-panels {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  width: 100%;
}

.jd-field-block {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

@media (max-width: 765px) {
  .jd-panels {
    flex-direction: column;
    align-items: stretch;
  }
}

.jd-field-wrap {
  display: flex;
  flex-direction: column;
}

.jd-textarea {
  width: 100%;
  padding: 7px 9px;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.85);
  resize: vertical;
  line-height: 1.6;
  box-sizing: border-box;
  display: block;
}

.jd-textarea::placeholder {
  color: rgba(255, 255, 255, 0.45);
}

/* Light mode */
html:not(.dark) .jd-textarea::placeholder { color: rgba(0, 0, 0, 0.25); }
</style>
