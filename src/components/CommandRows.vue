<script setup lang="ts">
import { useCopy } from '@/composable/copy';

// A table of commands: the command, what it is for, and an icon that copies it.
// "name" is what the message says was copied, and a row without one has no icon. "copy" is the copied text when it differs from what is shown.
defineProps<{ rows: { command: string, text?: string, name?: string, copy?: string }[], copyLabel?: string }>();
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
  <div class="command-table">
    <div v-if="$slots.default" class="command-top">
      <slot />
    </div>
    <ul>
      <li v-for="row in rows" :key="row.command">
        <code dir="ltr"><span v-for="line in linesOf(row.command)" :key="line.join('')"><template v-for="(part, at) in line" :key="at"><b>{{ part }}</b><wbr></template></span></code>
        <span class="command-text">{{ row.text }}</span>
        <c-tooltip v-if="row.name" class="command-tip" :tooltip="copyLabel ?? t('pages.mcp.actions.copyCommand')">
          <button type="button" class="command-copy" :aria-label="`${copyLabel ?? t('pages.mcp.actions.copyCommand')}: ${row.command}`" @click="copyCommand(row.copy ?? row.command, row.name)">
            <icon-mdi-content-copy aria-hidden="true" />
          </button>
        </c-tooltip>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.command-table { width: fit-content; max-width: 100%; margin: 0 0 12px; border: 1px solid var(--kt-chrome-border, #1f1f1f); border-radius: 4px; background: var(--kt-bg, transparent); font-size: 13px; line-height: 1.5; }
.command-top { padding: 5px 12px; border-bottom: 1px solid var(--kt-chrome-border, #1f1f1f); }
ul { display: grid; grid-template-columns: minmax(0, max-content) minmax(0, max-content) auto; margin: 0; padding: 0; list-style: none; }
li { display: grid; grid-column: 1 / -1; grid-template-columns: subgrid; align-items: center; min-height: 30px; }
li + li { border-top: 1px solid var(--kt-chrome-border, #1f1f1f); }
/* The font joins two dashes or slashes into one sign. Here each is shown as it has to be typed. */
code { justify-self: start; padding: 4px 12px; color: var(--kt-accent); font: inherit; font-variant-ligatures: no-contextual; }
/* What wraps is set in, so the start of the next command can be seen. */
code span { display: block; padding-inline-start: 2ch; text-indent: -2ch; }
code b { font-weight: inherit; white-space: nowrap; }
.command-text { padding: 4px 12px; color: rgba(255, 255, 255, .85); font-variant-ligatures: no-contextual; }
html:not(.dark) .command-text { color: rgba(0, 0, 0, .82); }
.command-text:empty { padding: 0; }
.command-copy { display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: var(--kt-rail-text, #9a9a9a); font-size: 15px; cursor: pointer; }
.command-copy:hover, .command-copy:focus-visible { color: var(--kt-accent); }
.command-copy:focus-visible { outline: 2px solid var(--kt-accent); outline-offset: -2px; }
:global(html[data-kt-theme='black'] .command-table) { background: #000; }
/* On a phone, what a command is for stands under it. */
@media (max-width: 720px) {
  .command-table { width: 100%; }
  ul { grid-template-columns: minmax(0, 1fr) auto; }
  li { padding-block: 5px; }
  code { grid-column: 1; padding-block: 2px; }
  .command-text { grid-column: 1; grid-row: 2; padding-block: 0 2px; }
  .command-text:empty { display: none; }
  .command-tip { grid-column: 2; grid-row: 1 / span 2; align-self: center; }
  .command-copy { width: 40px; height: 40px; }
}
@media (max-width: 359px) {
  code { font-size: 11px; }
}
</style>
