<script setup lang="ts">
import { useStorage } from '@vueuse/core';
import yaml from 'yaml';
import TextareaCopyable from '@/components/TextareaCopyable.vue';
import { useValidation } from '@/composable/validation';
import { withDefaultOnError } from '@/utils/defaults';
import { formatYaml, maxIndentSize, minIndentSize, toIndentSize } from './yaml-models';

const { t } = useI18n();

const inputElement = ref<HTMLElement>();

const rawYaml = useStorage('yaml-prettify:raw-yaml', '');
const indentSize = useStorage('yaml-prettify:indent-size', 2);
indentSize.value = toIndentSize(indentSize.value);
const sortKeys = useStorage('yaml-prettify:sort-keys', false);

const cleanYaml = computed(() => withDefaultOnError(() => formatYaml({ rawYaml, indentSize, sortKeys }), ''));

const rawYamlValidation = useValidation({
  source: rawYaml,
  rules: [
    {
      validator: (v: string) => v === '' || yaml.parse(v),
      message: t('tools.yaml-viewer.ui.invalidYaml'),
    },
  ],
});
</script>

<template>
  <!-- single element root: multi-root pages break the route <transition> -->
  <div style="display: contents">
    <div class="yv-controls">
      <button type="button" class="kt-pill" :class="{ 'kt-pill-active': sortKeys }" @click="sortKeys = !sortKeys">
        {{ t('tools.yaml-viewer.ui.sortKeys') }}
      </button>
      <div class="yv-control">
        <span class="yv-control-label">{{ t('tools.yaml-viewer.ui.indentSize') }}</span>
        <div class="yv-stepper">
          <button class="yv-step-btn" :disabled="indentSize <= minIndentSize" @click="indentSize = toIndentSize(indentSize - 1)">
            −
          </button>
          <span class="yv-step-val">{{ indentSize }}</span>
          <button class="yv-step-btn" :disabled="indentSize >= maxIndentSize" @click="indentSize = toIndentSize(indentSize + 1)">
            +
          </button>
        </div>
      </div>
    </div>

    <div style="flex: 1 1 300px; min-width: 0;">
      <div class="kt-section-label">
        {{ t('tools.yaml-viewer.ui.rawLabel') }}
      </div>
      <c-input-text
        ref="inputElement"
        v-model:value="rawYaml"
        :validation="rawYamlValidation"
        :placeholder="t('tools.yaml-viewer.ui.rawPlaceholder')"
        rows="20"
        multiline
        autofocus
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        monospace
      />
    </div>
    <div style="flex: 1 1 300px; min-width: 0;">
      <div class="kt-section-label">
        {{ t('tools.yaml-viewer.ui.prettifiedLabel') }}
      </div>
      <TextareaCopyable :value="cleanYaml" language="yaml" :follow-height-of="inputElement" />
    </div>
  </div>
</template>

<style scoped>
.yv-controls {
  flex: 0 0 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

/* Standalone pill: restore border-radius overridden by the global connected-row rule */
.kt-pill {
  border-radius: 6px !important;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.3) !important;
}

.yv-control {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.yv-control-label {
  font-size: 0.72rem;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  color: rgba(255, 255, 255, 0.5);
  white-space: nowrap;
}

.yv-stepper {
  display: inline-flex; align-items: center;
  background: #121212; border: 1px solid rgba(var(--kt-accent-rgb), 0.2); border-radius: 5px; overflow: hidden;
}
.yv-step-btn {
  width: 28px; height: 28px; background: transparent; border: none;
  border-right: 1px solid rgba(var(--kt-accent-rgb), 0.12); color: var(--kt-accent); font-size: 1rem;
  cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.12s;
}
.yv-step-btn:last-child { border-right: none; border-left: 1px solid rgba(var(--kt-accent-rgb), 0.12); }
.yv-step-btn:hover:not(:disabled) { background: rgba(var(--kt-accent-rgb), 0.1); }
.yv-step-btn:disabled { opacity: 0.3; cursor: default; }
.yv-step-val {
  min-width: 28px; text-align: center;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace; font-size: 0.82rem; color: var(--kt-accent);
}

/* ── Light mode ── */
html:not(.dark) .yv-control-label { color: rgba(0, 0, 0, 0.55); }

html:not(.dark) .yv-stepper { background: #f0f0f0; border-color: rgba(0, 0, 0, 0.18); }
html:not(.dark) .yv-step-btn { color: var(--kt-accent); border-color: rgba(0, 0, 0, 0.10); }
html:not(.dark) .yv-step-btn:last-child { border-color: rgba(0, 0, 0, 0.10); }
html:not(.dark) .yv-step-btn:hover:not(:disabled) { background: rgba(var(--kt-accent-rgb), 0.08); }
html:not(.dark) .yv-step-val { color: var(--kt-accent); }
</style>
