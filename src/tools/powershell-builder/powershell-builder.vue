<script setup lang="ts">
import type { PSCmdlet, PSParameter } from './powershell-builder.data';
import { useDataI18n } from '@/composable/dataI18n';
import { categories, cmdlets } from './powershell-builder.data';

const { t } = useI18n();
const tr = useDataI18n(import.meta.glob('./locales/*.json'));

// Pill labels are translated by a camelCase key; the filter value stays English.
function categoryKey(cat: string) {
  const words = cat.split(/[^A-Z0-9]+/i).filter(Boolean);
  return words.map((w, i) => i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)).join('');
}

const selectedCmdletName = ref<string | null>(null);
const selectedCmdlet = ref<PSCmdlet | null>(null);
const cmdletSearch = ref('');
const categoryFilter = ref('All');

const filteredCmdlets = computed(() => {
  let list = cmdlets;
  if (categoryFilter.value !== 'All') {
    list = list.filter(c => c.category === categoryFilter.value);
  }
  const q = cmdletSearch.value.toLowerCase().trim();
  if (q) {
    list = list.filter(
      c =>
        c.cmdlet.toLowerCase().includes(q)
        || c.description.toLowerCase().includes(q)
        || c.module.toLowerCase().includes(q),
    );
  }
  return list;
});
const textValues = ref<Record<string, string>>({});
const switchValues = ref<Record<string, boolean>>({});
const showAllParams = ref(false);
const copied = ref(false);
const showCheatsheet = ref(false);
const snippetCopied = ref<string | null>(null);

function selectCmdlet(cmdlet: PSCmdlet) {
  selectedCmdlet.value = cmdlet;
  showAllParams.value = false;
  textValues.value = {};
  switchValues.value = {};
  for (const p of cmdlet.parameters) {
    if (p.type === 'switch') {
      switchValues.value[p.name] = false;
    }
    else {
      textValues.value[p.name] = '';
    }
  }
}

const visibleParams = computed(() => {
  if (!selectedCmdlet.value) {
    return [];
  }
  return showAllParams.value
    ? selectedCmdlet.value.parameters
    : selectedCmdlet.value.parameters.filter((p: PSParameter) => p.common);
});

const hiddenParamCount = computed(() => {
  if (!selectedCmdlet.value) {
    return 0;
  }
  return selectedCmdlet.value.parameters.filter((p: PSParameter) => !p.common).length;
});

function quoteIfNeeded(val: string): string {
  if (!val.startsWith('$') && !val.startsWith('{') && /[\s&()[\]{};,`]/.test(val)) {
    return `"${val}"`;
  }
  return val;
}

const assembledCommand = computed(() => {
  if (!selectedCmdlet.value) {
    return '';
  }
  const parts: string[] = [selectedCmdlet.value.cmdlet];
  for (const p of selectedCmdlet.value.parameters) {
    if (p.type === 'switch') {
      if (switchValues.value[p.name]) {
        parts.push(`-${p.name}`);
      }
    }
    else {
      const val = (textValues.value[p.name] ?? '').trim();
      if (!val) {
        continue;
      }
      if (p.type === 'string[]') {
        const items = val.split(',').map((s: string) => s.trim()).filter(Boolean);
        if (items.length) {
          parts.push(`-${p.name} ${items.map(quoteIfNeeded).join(',')}`);
        }
      }
      else if (p.type === 'scriptblock') {
        parts.push(`-${p.name} { ${val} }`);
      }
      else {
        parts.push(`-${p.name} ${quoteIfNeeded(val)}`);
      }
    }
  }
  return parts.join(' ');
});

async function copyCommand() {
  if (!assembledCommand.value) {
    return;
  }
  await navigator.clipboard.writeText(assembledCommand.value);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}

// Apply a preset value to a parameter field.
// For string[] params, presets toggle on/off (append/remove from the comma list).
// For all other types, presets toggle on/off (set or clear the field).
function applyPreset(paramName: string, value: string, type: string) {
  if (type === 'string[]') {
    const current = (textValues.value[paramName] ?? '').trim();
    const parts = current ? current.split(',').map((s: string) => s.trim()).filter(Boolean) : [];
    const idx = parts.indexOf(value);
    if (idx === -1) {
      parts.push(value);
    }
    else {
      parts.splice(idx, 1);
    }
    textValues.value[paramName] = parts.join(', ');
  }
  else {
    const current = (textValues.value[paramName] ?? '').trim();
    textValues.value[paramName] = current === value ? '' : value;
  }
}

function isPresetActive(paramName: string, value: string, type: string): boolean {
  const current = (textValues.value[paramName] ?? '').trim();
  if (type === 'string[]') {
    return current.split(',').map((s: string) => s.trim()).includes(value);
  }
  return current === value;
}

// Substitute any user-entered parameter values into a snippet command string.
// e.g. if the user typed "sriley" for -Identity, every snippet that contains
// "-Identity <something>" will show "-Identity sriley" instead.
function enrichSnippet(command: string): string {
  if (!selectedCmdlet.value) {
    return command;
  }
  let result = command;
  for (const param of selectedCmdlet.value.parameters) {
    if (param.type === 'switch') {
      continue;
    }
    const userVal = (textValues.value[param.name] ?? '').trim();
    if (!userVal) {
      continue;
    }
    const quoted = quoteIfNeeded(userVal);
    // Match -ParamName followed by a braced block, quoted string, or bare word
    const re = new RegExp(
      `(-${param.name}\\s+)(\\{[^}]+\\}|"[^"]*"|'[^']*'|\\S+)`,
      'gi',
    );
    result = result.replace(re, (_m, flag) => `${flag}${quoted}`);
  }
  return result;
}

async function copySnippet(enriched: string, originalKey: string) {
  await navigator.clipboard.writeText(enriched);
  snippetCopied.value = originalKey;
  setTimeout(() => (snippetCopied.value = null), 2000);
}

const cheatsheet = computed(() => [
  {
    title: t('tools.powershellBuilder.ui.cheatsheetComparisonOperators'),
    rows: [
      { expr: '-eq', desc: t('tools.powershellBuilder.ui.cheatsheetEqualTo') },
      { expr: '-ne', desc: t('tools.powershellBuilder.ui.cheatsheetNotEqualTo') },
      { expr: '-gt / -lt', desc: t('tools.powershellBuilder.ui.cheatsheetGreaterLessThan') },
      { expr: '-ge / -le', desc: t('tools.powershellBuilder.ui.cheatsheetGreaterLessEqual') },
    ],
  },
  {
    title: t('tools.powershellBuilder.ui.cheatsheetStringOperators'),
    rows: [
      { expr: '-like', desc: t('tools.powershellBuilder.ui.cheatsheetWildcardMatch') },
      { expr: '-notlike', desc: t('tools.powershellBuilder.ui.cheatsheetWildcardNonMatch') },
      { expr: '-match', desc: t('tools.powershellBuilder.ui.cheatsheetRegexMatch') },
      { expr: '-notmatch', desc: t('tools.powershellBuilder.ui.cheatsheetRegexNonMatch') },
      { expr: '-contains', desc: t('tools.powershellBuilder.ui.cheatsheetCollectionContains') },
      { expr: '-in', desc: t('tools.powershellBuilder.ui.cheatsheetValueInCollection') },
    ],
  },
  {
    title: t('tools.powershellBuilder.ui.cheatsheetLogicalOperators'),
    rows: [
      { expr: '-and', desc: t('tools.powershellBuilder.ui.cheatsheetBothTrue') },
      { expr: '-or', desc: t('tools.powershellBuilder.ui.cheatsheetEitherTrue') },
      { expr: '-not  or  !', desc: t('tools.powershellBuilder.ui.cheatsheetNegateCondition') },
    ],
  },
  {
    title: t('tools.powershellBuilder.ui.cheatsheetAutomaticVariables'),
    rows: [
      { expr: '$_', desc: t('tools.powershellBuilder.ui.cheatsheetCurrentPipelineObject') },
      { expr: '$null', desc: t('tools.powershellBuilder.ui.cheatsheetNullEmptyValue') },
      { expr: '$true / $false', desc: t('tools.powershellBuilder.ui.cheatsheetBooleanTrueFalse') },
      { expr: '$env:COMPUTERNAME', desc: t('tools.powershellBuilder.ui.cheatsheetLocalComputerName') },
      { expr: '$env:USERNAME', desc: t('tools.powershellBuilder.ui.cheatsheetCurrentUser') },
      { expr: '$PSVersionTable', desc: t('tools.powershellBuilder.ui.cheatsheetPsVersionInfo') },
    ],
  },
  {
    title: t('tools.powershellBuilder.ui.cheatsheetDateHelpers'),
    rows: [
      { expr: '(Get-Date)', desc: t('tools.powershellBuilder.ui.cheatsheetCurrentDateTime') },
      { expr: '(Get-Date).AddDays(-30)', desc: t('tools.powershellBuilder.ui.cheatsheetThirtyDaysAgo') },
      { expr: '(Get-Date).AddMonths(-3)', desc: t('tools.powershellBuilder.ui.cheatsheetThreeMonthsAgo') },
      { expr: '[datetime]"2025-01-01"', desc: t('tools.powershellBuilder.ui.cheatsheetParseDateString') },
    ],
  },
  {
    title: t('tools.powershellBuilder.ui.cheatsheetPipelineTricks'),
    rows: [
      { expr: '| Select-Object -First 10', desc: t('tools.powershellBuilder.ui.cheatsheetLimitFirst10') },
      { expr: '| Measure-Object', desc: t('tools.powershellBuilder.ui.cheatsheetCountSumMinMax') },
      { expr: '| Out-GridView', desc: t('tools.powershellBuilder.ui.cheatsheetInteractiveGuiViewer') },
      { expr: '| ConvertTo-Json', desc: t('tools.powershellBuilder.ui.cheatsheetConvertToJson') },
      { expr: '| Tee-Object -FilePath f.txt', desc: t('tools.powershellBuilder.ui.cheatsheetOutputScreenAndFile') },
      { expr: '-ErrorAction SilentlyContinue', desc: t('tools.powershellBuilder.ui.cheatsheetSuppressErrors') },
    ],
  },
  {
    title: t('tools.powershellBuilder.ui.cheatsheetRemoteExecution'),
    rows: [
      { expr: '-ComputerName SERVER01', desc: t('tools.powershellBuilder.ui.cheatsheetCmdletsSupportDirectly') },
      { expr: 'Invoke-Command -ScriptBlock {}', desc: t('tools.powershellBuilder.ui.cheatsheetRunViaRemoting') },
      { expr: 'Enter-PSSession SERVER01', desc: t('tools.powershellBuilder.ui.cheatsheetInteractiveRemoteSession') },
    ],
  },
]);
</script>

<template>
  <div class="ps-layout">
    <!-- ── Main 2-column area ── -->
    <div class="ps-main">
      <!-- ── Left: Cmdlet Browser ── -->
      <div class="ps-left">
        <div class="kt-terminal ps-panel">
          <div class="kt-terminal-bar ps-panel-bar">
            <span class="kt-terminal-bar-title ps-panel-title">{{ t('tools.powershellBuilder.ui.cmdletBrowser') }}</span>
            <span v-if="selectedCmdlet" class="ps-panel-bar-right">
              <span class="badge" :class="selectedCmdlet.ps51 ? 'ps-yes' : 'ps-no'">PS 5.1</span>
              <span class="badge" :class="selectedCmdlet.ps7 ? 'ps-yes' : 'ps-no'">PS 7</span>
              <span v-if="selectedCmdlet.requiresAdmin" class="badge admin">⚠ {{ t('tools.powershellBuilder.ui.adminBadge') }}</span>
            </span>
          </div>
          <div class="ps-panel-body">
            <!-- Search -->
            <c-input-text
              v-model:value="cmdletSearch"
              :placeholder="t('tools.powershellBuilder.ui.cmdletSearchPlaceholder')"
              clearable
              style="margin-bottom: 8px;"
            />
            <!-- Category filter pills -->
            <div class="cat-pills">
              <button
                v-for="cat in categories"
                :key="cat"
                type="button"
                class="cat-pill"
                :class="{ 'cat-pill-active': categoryFilter === cat }"
                @click="categoryFilter = cat; cmdletSearch = ''"
              >
                {{ t(`tools.powershellBuilder.ui.categories.${categoryKey(cat)}`, cat) }}
              </button>
            </div>
            <!-- Scrollable cmdlet list -->
            <div class="cmdlet-list">
              <div
                v-for="c in filteredCmdlets"
                :key="c.cmdlet"
                class="cmdlet-row"
                :class="{ 'cmdlet-row-selected': selectedCmdlet?.cmdlet === c.cmdlet }"
                @click="selectCmdlet(c); selectedCmdletName = c.cmdlet"
              >
                <div class="cmdlet-row-top">
                  <code class="cmdlet-row-name">{{ c.cmdlet }}</code>
                  <span class="cmdlet-row-badge">{{ c.module }}</span>
                </div>
                <div class="cmdlet-row-desc">
                  {{ tr(c.description) }}
                </div>
              </div>
              <div v-if="filteredCmdlets.length === 0" class="cmdlet-empty">
                {{ t('tools.powershellBuilder.ui.noCmdletsMatch', { query: cmdletSearch }) }}
              </div>
            </div>
            <!-- Selected cmdlet name footer -->
            <div v-if="selectedCmdlet" style="margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(var(--kt-accent-rgb), 0.12);">
              <code style="font-size: 0.72rem; color: var(--kt-accent);">{{ selectedCmdlet.cmdlet }}</code>
            </div>
          </div>
        </div>
      </div><!-- /ps-left -->

      <!-- ── Right: Generated Command + Parameters ── -->
      <div class="ps-right">
        <!-- Generated Command -->
        <div class="kt-terminal ps-panel" style="margin-bottom: 12px;">
          <div class="kt-terminal-bar ps-panel-bar">
            <span class="kt-terminal-bar-title ps-panel-title">{{ t('tools.powershellBuilder.ui.generatedCommand') }}</span>
            <span v-if="selectedCmdlet" class="ps-panel-bar-right">
              <span class="ps-panel-bar-cmd">{{ selectedCmdlet.cmdlet }}</span>
            </span>
          </div>
          <div class="ps-panel-body">
            <template v-if="selectedCmdlet">
              <div class="command-block">
                <pre class="ps-command-text" style="margin: 0; white-space: pre-wrap; word-break: break-all; font-size: 0.83rem; color: var(--kt-accent); line-height: 1.65; font-family: 'Cascadia Code', 'Fira Code', monospace;">{{ assembledCommand }}</pre>
              </div>
              <div style="margin-top: 10px;">
                <button type="button" class="kt-pill kt-pill-active" @click="copyCommand">
                  {{ copied ? t('tools.powershellBuilder.ui.copiedCheck') : t('tools.powershellBuilder.ui.copyCommand') }}
                </button>
              </div>
              <template v-if="selectedCmdlet.snippets?.length">
                <div class="kt-divider" style="margin: 16px 0 10px;" />
                <div class="ps-section-label" style="font-size: 0.72rem; font-weight: 700; opacity: 0.45; text-transform: uppercase; letter-spacing: 0.07em; margin-bottom: 10px;">
                  {{ t('tools.powershellBuilder.ui.commonExamples') }}
                </div>
                <div
                  v-for="snippet in selectedCmdlet.snippets"
                  :key="snippet.command"
                  class="snippet-row"
                  @click="copySnippet(enrichSnippet(snippet.command), snippet.command)"
                >
                  <div class="ps-muted" style="font-size: 0.74rem; opacity: 0.6; margin-bottom: 3px;">
                    {{ tr(snippet.description) }}
                  </div>
                  <code style="font-size: 0.74rem; color: var(--kt-accent); word-break: break-all; font-family: monospace;">{{ enrichSnippet(snippet.command) }}</code>
                  <div
                    v-if="snippetCopied === snippet.command"
                    style="font-size: 0.7rem; color: var(--kt-accent); margin-top: 3px; opacity: 0.8;"
                  >
                    {{ t('tools.powershellBuilder.ui.copiedCheck') }}
                  </div>
                </div>
              </template>
            </template>
            <div v-else class="ps-muted" style="font-size: 0.85rem; opacity: 0.35; font-style: italic; padding: 4px 0;">
              {{ t('tools.powershellBuilder.ui.selectCmdletPrompt') }}
            </div>
          </div>
        </div>

        <!-- Parameters -->
        <div v-if="selectedCmdlet" class="kt-terminal ps-panel">
          <div class="kt-terminal-bar ps-panel-bar">
            <span class="kt-terminal-bar-title ps-panel-title">{{ t('tools.powershellBuilder.ui.parameters') }}</span>
          </div>
          <div class="ps-panel-body">
            <div v-if="selectedCmdlet.notes" class="notes-strip">
              {{ tr(selectedCmdlet.notes) }}
            </div>
            <div v-if="selectedCmdlet.parameters.length === 0" class="ps-muted" style="font-size: 0.82rem; opacity: 0.55; font-style: italic;">
              {{ t('tools.powershellBuilder.ui.noParametersNeeded') }}
            </div>
            <div v-if="visibleParams.length > 0" class="kt-divider" style="margin: 10px 0 14px;" />

            <!-- Parameter form -->
            <div v-for="param in visibleParams" :key="param.name" style="margin-bottom: 14px;">
              <!-- Switch param -->
              <div v-if="param.type === 'switch'" style="display: flex; align-items: flex-start; gap: 8px; padding: 6px 0;">
                <n-checkbox v-model:checked="switchValues[param.name]">
                  <code class="param-code">-{{ param.name }}</code>
                </n-checkbox>
                <span class="ps-muted" style="font-size: 0.77rem; opacity: 0.6; padding-top: 2px;">
                  {{ tr(param.description) }}
                  <span v-if="param.required" style="color: #e87040; margin-left: 4px;">{{ t('tools.powershellBuilder.ui.required') }}</span>
                </span>
              </div>

              <!-- Text / scriptblock / string[] / int param -->
              <template v-else>
                <c-input-text
                  v-model:value="textValues[param.name]"
                  :label="`-${param.name}${param.required ? ' *' : ''}`"
                  :placeholder="param.placeholder ?? tr(param.description)"
                  :multiline="param.type === 'scriptblock'"
                  :rows="param.type === 'scriptblock' ? 2 : undefined"
                />
                <!-- Quick-select preset chips -->
                <div v-if="param.presets?.length" class="preset-chips">
                  <button
                    v-for="preset in param.presets"
                    :key="preset.value"
                    type="button"
                    class="preset-chip"
                    :class="{ 'preset-chip-active': isPresetActive(param.name, preset.value, param.type) }"
                    @click="applyPreset(param.name, preset.value, param.type)"
                  >
                    {{ tr(preset.label) }}
                  </button>
                </div>
                <div class="ps-muted" style="font-size: 0.71rem; opacity: 0.5; margin-top: 2px; padding-left: 2px;">
                  {{ tr(param.description) }}
                  <span v-if="param.type === 'string[]'">. {{ t('tools.powershellBuilder.ui.separateMultipleValues') }}</span>
                  <span v-if="param.type === 'scriptblock'">. {{ t('tools.powershellBuilder.ui.wrappedInScriptBlock') }}</span>
                </div>
              </template>
            </div>

            <!-- Show all/fewer toggle -->
            <div
              v-if="hiddenParamCount > 0 || showAllParams"
              class="toggle-link"
              @click="showAllParams = !showAllParams"
            >
              {{ showAllParams ? `▲ ${t('tools.powershellBuilder.ui.showFewerParameters')}` : `▼ ${t('tools.powershellBuilder.ui.showMoreParameters', { count: hiddenParamCount })}` }}
            </div>
          </div>
        </div>
      </div><!-- /ps-right -->
    </div><!-- /ps-main -->

    <!-- ── Right: Collapsible Quick Reference ── -->
    <div class="cs-wrap" :class="{ 'cs-open': showCheatsheet }">
      <button
        type="button"
        class="cs-toggle"
        :class="{ 'cs-toggle-open': showCheatsheet }"
        :title="showCheatsheet ? t('tools.powershellBuilder.ui.collapseQuickReference') : t('tools.powershellBuilder.ui.openQuickReference')"
        @click="showCheatsheet = !showCheatsheet"
      >
        <template v-if="showCheatsheet">
          <span class="cs-toggle-chev">›</span>
        </template>
        <template v-else>
          <span class="cs-toggle-chev">‹</span>
          <span class="cs-toggle-label">{{ t('tools.powershellBuilder.ui.quickReference') }}</span>
        </template>
      </button>
      <div v-show="showCheatsheet" class="cheatsheet-panel">
        <div class="kt-terminal ps-panel">
          <div class="kt-terminal-bar ps-panel-bar">
            <span class="kt-terminal-bar-title ps-panel-title">{{ t('tools.powershellBuilder.ui.quickReference') }}</span>
          </div>
          <div class="ps-panel-body">
            <div
              v-for="section in cheatsheet"
              :key="section.title"
              style="margin-bottom: 16px;"
            >
              <div style="font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; opacity: 0.5; margin-bottom: 6px;">
                {{ section.title }}
              </div>
              <table style="width: 100%; border-collapse: collapse;">
                <tr
                  v-for="row in section.rows"
                  :key="row.expr"
                  style="border-bottom: 1px solid rgba(255,255,255,0.05);"
                >
                  <td style="padding: 3px 8px 3px 0; white-space: nowrap; width: 1%;">
                    <code style="font-size: 0.72rem; color: var(--kt-accent); background: rgba(var(--kt-accent-rgb), 0.1); padding: 1px 4px; border-radius: 3px;">{{ row.expr }}</code>
                  </td>
                  <td style="padding: 3px 0; font-size: 0.72rem; opacity: 0.7;">
                    {{ row.desc }}
                  </td>
                </tr>
              </table>
            </div>
          </div>
        </div>
      </div><!-- /cheatsheet-panel -->
    </div><!-- /cs-wrap -->
  </div><!-- /ps-layout -->
</template>

<style scoped>
/* ── Root layout ── */
.ps-layout {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1 1 900px;
  max-width: 1600px;
  margin-top: 0;
  container-type: inline-size;
}

/* ── Main 2-column area ── */
.ps-main {
  display: flex;
  flex: 1 1 0;
  min-width: 0;
  gap: 12px;
  align-items: flex-start;
}

.ps-left {
  flex: 0 0 420px;
  min-width: 0;
  position: sticky;
  top: 16px;
  max-height: calc(100vh / var(--ui-scale) - 80px);
  overflow-y: auto;
  /* Headroom so the hover lift (translateY(-3px)) isn't clipped by this
     scroll container's top edge */
  padding-top: 4px;
  scrollbar-width: thin;
  scrollbar-color: rgba(var(--kt-accent-rgb), 0.2) transparent;
}

.ps-left::-webkit-scrollbar { width: 4px; }
.ps-left::-webkit-scrollbar-track { background: transparent; }
.ps-left::-webkit-scrollbar-thumb { background: rgba(var(--kt-accent-rgb), 0.27); border-radius: 4px; }

.ps-right {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ── Collapsible cheatsheet sidebar ── */
.cs-wrap {
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  flex-shrink: 0;
  position: sticky;
  top: 16px;
  max-height: calc(100vh / var(--ui-scale) - 80px);
  gap: 8px;
}

.cs-toggle {
  flex-shrink: 0;
  width: 24px;
  min-height: 120px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 6px;
  cursor: pointer;
  color: rgba(255,255,255,0.55);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 6px 0;
  gap: 8px;
  transition: background 0.15s, color 0.15s, border-color 0.15s, width 0.15s;
  align-self: stretch;
}

/* Closed state: bigger, themed, more obvious */
.cs-toggle:not(.cs-toggle-open) {
  width: 44px;
  min-height: 180px;
  background: rgba(0,0,0,0.35);
  border-color: rgba(var(--kt-accent-rgb), 0.35);
  color: var(--kt-accent);
  padding: 6px 0 18px;
}

.cs-toggle:hover {
  background: rgba(0,0,0,0.50);
  color: var(--kt-accent);
  border-color: rgba(var(--kt-accent-rgb), 0.6);
}

.cs-toggle-chev {
  font-size: 1.3rem;
  line-height: 1;
  font-weight: 700;
}

.cs-toggle-label {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  white-space: nowrap;
  line-height: 1;
}

.cheatsheet-panel {
  flex-shrink: 0;
  width: 500px;
  overflow-y: auto;
  max-height: calc(100vh / var(--ui-scale) - 80px);
  /* Headroom so the hover lift isn't clipped by this scroll container */
  padding-top: 4px;
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

/* Cheatsheet scrollbars */
.cheatsheet-panel::-webkit-scrollbar { width: 4px; }
.cheatsheet-panel::-webkit-scrollbar-track { background: transparent; }
.cheatsheet-panel::-webkit-scrollbar-thumb { background: rgba(var(--kt-accent-rgb), 0.33); border-radius: 4px; }
.cheatsheet-panel::-webkit-scrollbar-thumb:hover { background: var(--kt-accent); }

/* ── Terminal-style panels ── */
.ps-panel {
  /* Shared card skin: grained panel, chrome border until hover */
  background: var(--kt-term-bg) var(--kt-grain-img, url('/grain-a12.png')) repeat;
  background-size: 256px 256px;
  border: 1px solid var(--kt-chrome-border, #1f1f1f);
  border-radius: 6px;
  transition: border-color 0.15s;
  overflow: hidden;
}
.ps-panel:hover { border-color: var(--kt-accent); }

.ps-panel-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--kt-term-bar-bg);
  border-bottom: 1px solid var(--kt-term-bar-border);
  padding: 5px 12px;
  min-height: 30px;
}

.ps-panel-bar-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}

.ps-panel-bar-cmd {
  font-size: 0.72rem;
  color: var(--kt-accent);
  font-family: 'Cascadia Code', 'Fira Code', monospace;
  opacity: 0.85;
}

.ps-panel-body {
  padding: 14px 16px;
  color: rgba(255, 255, 255, 0.85);
}

/* ── Param code label ── */
.param-code {
  font-size: 0.78rem;
  color: var(--kt-accent);
  background: rgba(var(--kt-accent-rgb), 0.1);
  padding: 1px 5px;
  border-radius: 3px;
}

/* ── Badges ── */
.badge { font-size: 0.68rem; padding: 2px 8px; border-radius: 10px; font-weight: 500; }
.badge.module { background: rgba(255,255,255,0.08); opacity: 0.65; font-family: monospace; font-size: 0.65rem; }
.badge.ps-yes { background: rgba(var(--kt-accent-rgb), 0.15); color: var(--kt-accent); }
.badge.ps-no { background: rgba(255,255,255,0.05); opacity: 0.35; text-decoration: line-through; }
.badge.admin { background: rgba(232,112,64,0.15); color: #e87040; }

/* ── Command output block ── */
.command-block {
  background: #121212;
  border: 1px solid rgba(var(--kt-accent-rgb), 0.2);
  border-radius: 6px;
  padding: 12px 14px;
  min-height: 50px;
}

/* ── Snippet rows ── */
.snippet-row {
  padding: 8px 10px; border-radius: 5px; cursor: pointer; margin-bottom: 6px;
  background: #121212; border: 1px solid rgba(var(--kt-accent-rgb), 0.12);
  transition: background 0.1s;
}
.snippet-row:hover { background: rgba(var(--kt-accent-rgb), 0.08); border-color: rgba(var(--kt-accent-rgb), 0.35); }

/* ── Category filter pills ── */
.cat-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 10px;
}

.cat-pill {
  font-size: 0.67rem;
  font-weight: 500;
  line-height: 1.5;
  padding: 2px 10px;
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.1);
  background: rgba(255,255,255,0.04);
  color: rgba(255,255,255,0.45);
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
  font-family: inherit;
}

.cat-pill:hover {
  background: rgba(var(--kt-accent-rgb), 0.1);
  border-color: rgba(var(--kt-accent-rgb), 0.35);
  color: var(--kt-accent);
}

.cat-pill-active {
  background: rgba(var(--kt-accent-rgb), 0.15) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.6) !important;
  color: var(--kt-accent) !important;
}

/* ── Cmdlet scrollable list ── */
.cmdlet-list {
  max-height: 480px;
  overflow-y: auto;
  overflow-x: hidden;
  margin: 0 -4px;
  padding: 0 4px;
  scrollbar-width: thin;
  scrollbar-color: rgba(var(--kt-accent-rgb), 0.27) transparent;
}

.cmdlet-list::-webkit-scrollbar { width: 4px; }
.cmdlet-list::-webkit-scrollbar-track { background: transparent; }
.cmdlet-list::-webkit-scrollbar-thumb { background: rgba(var(--kt-accent-rgb), 0.27); border-radius: 4px; }
.cmdlet-list::-webkit-scrollbar-thumb:hover { background: var(--kt-accent); }

.cmdlet-row {
  padding: 7px 9px;
  border-radius: 5px;
  cursor: pointer;
  margin-bottom: 3px;
  border: 1px solid transparent;
  transition: background 0.1s, border-color 0.1s;
  min-width: 0;
  overflow: hidden;
}

.cmdlet-row:hover {
  background: rgba(255,255,255,0.07);
  border-color: rgba(255,255,255,0.12);
}

.cmdlet-row-selected {
  background: rgba(var(--kt-accent-rgb), 0.1) !important;
  border-color: rgba(var(--kt-accent-rgb), 0.35) !important;
}

.cmdlet-row-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 2px;
  flex-wrap: wrap;
}

.cmdlet-row-name {
  font-size: 0.8rem;
  color: var(--kt-accent);
  font-family: 'Cascadia Code', 'Fira Code', monospace;
  word-break: break-all;
  flex: 1 1 auto;
  min-width: 0;
}

.cmdlet-row-badge {
  font-size: 0.6rem;
  padding: 1px 6px;
  border-radius: 8px;
  background: rgba(255,255,255,0.06);
  color: rgba(255,255,255,0.35);
  font-family: monospace;
  white-space: nowrap;
  flex-shrink: 0;
}

.cmdlet-row-selected .cmdlet-row-badge {
  background: rgba(var(--kt-accent-rgb), 0.15);
  color: rgba(var(--kt-accent-rgb), 0.7);
}

.cmdlet-row-desc {
  font-size: 0.71rem;
  opacity: 0.5;
  line-height: 1.35;
  word-wrap: break-word;
}

.cmdlet-row-selected .cmdlet-row-desc {
  opacity: 0.7;
}

.cmdlet-empty {
  text-align: center;
  padding: 24px 0;
  font-size: 0.8rem;
  opacity: 0.35;
  font-style: italic;
}

/* ── Preset quick-select chips ── */
.preset-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 5px 0 4px;
}

.preset-chip {
  font-size: 0.68rem;
  line-height: 1.5;
  padding: 1px 9px;
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.12);
  background: rgba(255,255,255,0.04);
  color: rgba(255,255,255,0.55);
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
  font-family: inherit;
}

.preset-chip:hover {
  background: rgba(var(--kt-accent-rgb), 0.1);
  border-color: rgba(var(--kt-accent-rgb), 0.4);
  color: var(--kt-accent);
}

.preset-chip-active {
  background: rgba(var(--kt-accent-rgb), 0.18) !important;
  border-color: var(--kt-accent) !important;
  color: var(--kt-accent) !important;
}

/* ── Show all toggle link ── */
.toggle-link {
  font-size: 0.78rem; color: var(--kt-accent); cursor: pointer;
  margin-top: 6px; opacity: 0.8; user-select: none;
}
.toggle-link:hover { opacity: 1; }

/* ── Mobile: stack everything, always show cheatsheet ── */
@media (max-width: 1020px) {
  .ps-layout {
    flex-direction: column;
  }

  .ps-main {
    flex-direction: column;
    width: 100%;
  }

  .ps-left {
    flex: none;
    width: 100%;
    position: static;
    max-height: none;
    overflow-y: visible;
  }

  .ps-right {
    width: 100%;
  }

  .cs-wrap {
    position: static;
    width: 100% !important;
    max-height: none;
    flex-direction: column;
  }

  .cs-toggle {
    display: none;
  }

  .cheatsheet-panel {
    display: block !important;
    position: static;
    width: 100%;
    max-height: none;
    box-shadow: none;
    border-radius: 0;
    overflow-x: auto;
  }

  .cheatsheet-panel table {
    width: max-content;
    min-width: 100%;
  }
}

/* ── Elevate c-input-text inside terminal panels so they're visible ── */
.ps-panel-body :deep(.c-input-text .input-wrapper) {
  background-color: #121212 !important;
  border-color: rgba(var(--kt-accent-rgb), 0.2) !important;
}

.ps-panel-body :deep(.c-input-text .input-wrapper:hover) {
  border-color: rgba(var(--kt-accent-rgb), 0.45) !important;
}

.ps-panel-body :deep(.c-input-text .input-wrapper:focus-within) {
  background-color: #121212 !important;
  border-color: rgba(var(--kt-accent-rgb), 0.65) !important;
}

/* ── Notes strip ── */
.notes-strip {
  border-left: 3px solid rgba(230, 160, 30, 0.7);
  padding: 4px 0 4px 10px;
  margin-bottom: 14px;
  font-size: 0.75rem;
  line-height: 1.6;
  color: rgba(230, 175, 60, 0.85);
  white-space: pre-line;
}
</style>
