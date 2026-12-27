<script setup lang="ts">
import { useCopy } from '@/composable/copy';

// Commands to copy. The label stands above a command, and the name is what the message says was copied.
defineProps<{ rows: { name: string, command: string, label?: string }[] }>();
const { t } = useI18n();
const { copy } = useCopy();

// Each line of a command in parts. A narrow screen breaks it only between them, after a space or a slash, never inside a switch or a file name.
function linesOf(command: string) {
  return command.split('\n').map(line => line.split(/(?<= )|(?<=[^./]\/)(?!\/)/));
}

function copyCommand(command: string, label: string) {
  copy(command, { notificationMessage: t('pages.mcp.copy.copied', { label }) });
}
</script>

<template>
  <div class="command-rows">
    <div v-for="row in rows" :key="row.command" class="command-row">
      <span v-if="row.label" class="command-label">{{ row.label }}</span>
      <code dir="ltr"><span v-for="line in linesOf(row.command)" :key="line.join('')"><template v-for="(part, at) in line" :key="at"><b>{{ part }}</b><wbr></template></span></code>
      <button type="button" class="command-copy" @click="copyCommand(row.command, row.name)">
        {{ t('pages.mcp.actions.copyCommand') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.command-rows { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; margin-bottom: 12px; }
.command-row { display: flex; flex-wrap: wrap; align-items: stretch; gap: 4px 10px; }
.command-label { flex: 1 0 100%; color: var(--kt-rail-text, #9a9a9a); font-size: 12px; }
/* The font joins two dashes or slashes into one sign. Here each is shown as it has to be typed. */
code { flex: 1; min-width: 0; padding: 12px 14px; color: var(--kt-accent); overflow-x: auto; border: 1px solid var(--kt-chrome-border, #1f1f1f); border-radius: 4px; background: var(--kt-bg, transparent); font: inherit; font-size: 13px; font-variant-ligatures: no-contextual; line-height: 1.6; }
/* What wraps is set in, so the start of the next command can be seen. */
code span { display: block; padding-inline-start: 2ch; text-indent: -2ch; }
code b { font-weight: inherit; white-space: nowrap; }
@media (max-width: 359px) {
  code { padding: 10px 8px; font-size: 11px; }
}
:global(html[data-kt-theme='black'] .command-row code) { background: #000; }
.command-copy { align-self: flex-start; min-height: 43px; padding: 9px 16px; border: 1px solid var(--kt-accent); border-radius: 4px; background: transparent; color: var(--kt-accent); font: inherit; font-size: 13px; cursor: pointer; }
.command-copy:hover, .command-copy:focus-visible { background: var(--kt-accent); color: var(--kt-modal, #0a0a0a); }
.command-copy:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: 3px; }
@media (max-width: 720px) {
  .command-row { flex-flow: column nowrap; }
  .command-label { flex: none; }
  .command-copy { align-self: stretch; }
}
</style>
