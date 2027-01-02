<script setup lang="ts">
import type { KillerModule } from './killer-modules.data';
import { titleColors } from '@/utils/title-colors';
import { modules } from './killer-modules.data';

const { t, te } = useI18n();

function modText(mod: KillerModule, field: 'description' | 'requirements') {
  const key = `tools.killer-modules.ui.modules.${mod.name}.${field}`;
  return te(key) ? t(key) : mod[field];
}

const copied = ref<string | null>(null);

async function copyInstall(mod: KillerModule) {
  await navigator.clipboard.writeText(mod.install);
  copied.value = mod.name;
  setTimeout(() => {
    if (copied.value === mod.name) {
      copied.value = null;
    }
  }, 2000);
}

function openRepo(mod: KillerModule) {
  window.open(mod.repo, '_blank', 'noopener');
}
</script>

<template>
  <div style="flex: 1 1 900px; max-width: none; margin-top: 0;">
    <div
      class="grid gap-8px"
      style="grid-template-columns: repeat(auto-fill, minmax(min(100%, 480px), 1fr));"
    >
      <div
        v-for="mod in modules"
        :key="mod.name"
        class="kt-terminal km-card"
      >
        <div class="kt-terminal-bar km-bar">
          <div class="km-heading">
            <h2 class="km-title kt-heading" :style="titleColors(mod.name)">
              {{ mod.name }}
            </h2>
            <span v-if="mod.expansion" class="km-expansion">{{ mod.expansion }}</span>
          </div>
          <div class="km-actions">
            <button
              class="km-btn-copy kt-cut kt-cut-main"
              :class="{ 'is-copied': copied === mod.name }"
              @click.stop="copyInstall(mod)"
            >
              <span class="km-lbl km-lbl-idle"><kt-icon name="copy" />{{ t('tools.killer-modules.ui.copyInstall') }}</span>
              <span class="km-lbl km-lbl-done"><kt-icon name="check" />{{ t('tools.killer-modules.ui.copied') }}</span>
            </button>
            <button
              class="km-btn-repo kt-cut kt-cut-gray"
              @click.stop="openRepo(mod)"
            >
              {{ t('tools.killer-modules.ui.repo') }}
            </button>
          </div>
        </div>

        <div class="km-body">
          <div class="km-desc">
            {{ modText(mod, 'description') }}
          </div>

          <div class="km-fns">
            <span class="km-over">{{ t('tools.killer-modules.ui.commands') }}</span>
            <div class="km-fns-list">
              <code v-for="fn in mod.functions" :key="fn.cmd" class="km-fn kt-cut-tag">
                {{ fn.cmd }}<template v-if="fn.alias"><span class="km-fn-alias">({{ fn.alias }})</span></template>
              </code>
            </div>
          </div>

          <div class="km-req">
            <span class="km-over">{{ t('tools.killer-modules.ui.requires') }}</span>
            <span class="km-req-text">{{ modText(mod, 'requirements') }}</span>
          </div>
        </div>

        <div class="km-install">
          <code class="km-cmd kt-out">{{ mod.install }}</code>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.km-card {
  display: flex;
  flex-direction: column;
}

.km-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 16px 16px 0 !important;
}

/* The name, with room for its stroke at both sides */
.km-title {
  width: fit-content;
  margin: 0 14px 0 4px;
  line-height: 1.1;
  font-size: 1.5rem;
  font-weight: normal;
  letter-spacing: 0.5px;
  font-family: var(--kt-font-card-title);
}

.km-heading {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

/* What the module's name stands for */
.km-expansion {
  font-size: 0.8rem;
  letter-spacing: 0.04em;
  color: var(--kt-accent);
  font-family: var(--kt-font-killer);
}

.km-body {
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.km-desc {
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.75);
  line-height: 1.55;
}

html:not(.dark) .km-desc { color: rgba(0, 0, 0, 0.68); }

.km-over {
  display: block;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-weight: 700;
  color: var(--kt-accent);
  margin-bottom: 6px;
}

.km-fns-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.km-fn {
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  padding: 3px 8px;
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.82);
  white-space: nowrap;
}

.km-fn-alias {
  margin-left: 5px;
  color: rgba(var(--kt-accent-rgb), 0.95);
  font-weight: 600;
}

html:not(.dark) .km-fn {
  background: rgba(0, 0, 0, 0.09);
  color: rgba(0, 0, 0, 0.75);
}

.km-req-text {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.75);
  line-height: 1.5;
}

html:not(.dark) .km-req-text { color: rgba(0, 0, 0, 0.68); }

.km-install {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  padding: 12px 16px 16px;
}

.km-cmd {
  width: 100%;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 0.8rem;
  line-height: 1.5;
  padding: 8px 10px;
  color: rgba(255, 255, 255, 0.85);
}

html:not(.dark) .km-cmd {
  color: rgba(0, 0, 0, 0.8);
}

.km-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.km-btn-copy,
.km-btn-repo {
  display: inline-grid;
  place-items: center;
  height: 34px;
  padding: 0 12px;
  font-size: 0.95rem;
  font-family: var(--kt-font-menu);
}

/* Large enough for a finger, and in a row of their own where the name needs the room */
@media (max-width: 765px) {
  .km-bar { flex-wrap: wrap; row-gap: 14px; }
  .km-btn-copy, .km-btn-repo { height: 42px; }
}

/* Both labels share one grid cell, so the button is always as wide as the
   widest label and never resizes when it swaps to "Copied!" */
.km-btn-copy .km-lbl { grid-area: 1 / 1; display: flex; align-items: center; gap: 7px; }
.km-btn-copy .km-lbl-done { visibility: hidden; }
.km-btn-copy.is-copied .km-lbl-idle { visibility: hidden; }
.km-btn-copy.is-copied .km-lbl-done { visibility: visible; }
</style>
